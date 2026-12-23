const reminderQueue = require("../queues/reminder.queue");

const REMINDER_OFFSETS = [
  { kind: "30d", offsetMs: 30 * 24 * 60 * 60 * 1000, label: "1 month" },
  { kind: "24h", offsetMs: 24 * 60 * 60 * 1000, label: "1 day" },
];

function withRedisTimeout(operation, label, timeoutMs = 2500) {
  let timer;
  const wrapped = Promise.resolve(operation);
  wrapped.catch(() => {});

  return Promise.race([
    wrapped,
    new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(new Error(`${label} timed out. Is Redis running?`)),
        timeoutMs
      );
    }),
  ]).finally(() => {
    clearTimeout(timer);
  });
}

function getReminderJobId(tripId, kind = "24h") {
  return `trip-reminder-${tripId.toString()}-${kind}`;
}

async function scheduleTripReminder(tripId, delay, kind = "24h") {
  const normalizedTripId = tripId.toString();
  const jobId = getReminderJobId(normalizedTripId, kind);

  const job = await withRedisTimeout(
    reminderQueue.add(
      "trip-start-reminder",
      {
        tripId: normalizedTripId,
        reminderKind: kind,
      },
      {
        jobId,
        delay,
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 1000,
        },
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 100 },
      }
    ),
    `Reminder scheduling (${kind})`
  );

  console.log(`Reminder job scheduled: ${job.id}`);
  return job;
}

async function scheduleAllTripReminders(tripId, startDate) {
  const tripStartTime = new Date(startDate).getTime();
  if (Number.isNaN(tripStartTime)) {
    throw new Error("Invalid trip start date");
  }

  const now = Date.now();
  const scheduled = [];

  for (const reminder of REMINDER_OFFSETS) {
    const delay = tripStartTime - reminder.offsetMs - now;
    if (delay > 0) {
      const job = await scheduleTripReminder(tripId, delay, reminder.kind);
      scheduled.push(job);
    }
  }

  return scheduled;
}

async function cancelTripReminder(tripId, kind = "24h") {
  const normalizedTripId = tripId.toString();
  const jobId = getReminderJobId(normalizedTripId, kind);

  const job = await withRedisTimeout(
    reminderQueue.getJob(jobId),
    `Reminder lookup (${kind})`
  );

  if (!job) {
    return false;
  }

  await withRedisTimeout(job.remove(), `Reminder removal (${kind})`);
  console.log(`Reminder job removed: ${jobId}`);
  return true;
}

async function cancelAllTripReminders(tripId) {
  const results = [];
  for (const reminder of REMINDER_OFFSETS) {
    results.push(await cancelTripReminder(tripId, reminder.kind));
  }
  return results;
}

async function rescheduleTripReminder(tripId, newDelay, kind = "24h") {
  await cancelTripReminder(tripId, kind);
  return scheduleTripReminder(tripId, newDelay, kind);
}

module.exports = {
  REMINDER_OFFSETS,
  getReminderJobId,
  scheduleTripReminder,
  scheduleAllTripReminders,
  cancelTripReminder,
  cancelAllTripReminders,
  rescheduleTripReminder,
};
