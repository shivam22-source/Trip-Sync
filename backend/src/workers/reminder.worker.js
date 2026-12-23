require("dotenv").config();

const mongoose = require("mongoose");
const { Worker } = require("bullmq");

const { sendMail } = require("../services/mail.service");
const bullmqRedis = require("../config/bullmq.redis");
const connectMongoDB = require("../config/mongodb");

require("../models/User");
const Trip = require("../models/Trip");
const Notification = require("../models/Notification");

const {
  publishNotificationEvent,
} = require("../services/realtime.service");

function getReminderCopy(tripTitle, reminderKind) {
  if (reminderKind === "30d") {
    return {
      subject: `Trip in 1 month: ${tripTitle}`,
      message: `Your trip "${tripTitle}" starts in 1 month. Time to finalize your plans!`,
    };
  }
  return {
    subject: `Trip reminder: ${tripTitle}`,
    message: `Your trip "${tripTitle}" starts tomorrow. Get ready!`,
  };
}

async function processReminderJob(job) {
  const { tripId, reminderKind = "24h" } = job.data;
  console.log(`Processing ${reminderKind} reminder for trip ${tripId}`);

  const trip = await Trip.findById(tripId).populate(
    "currentMembers",
    "name email"
  );

  if (!trip) {
    console.warn(`Trip not found for reminder job: ${tripId}`);
    return;
  }

  const validMembers = (trip.currentMembers || []).filter((member) => member && member._id);
  if (!validMembers.length) {
    console.log(`No members in trip ${tripId}`);
    return;
  }

  const memberIds = validMembers.map((member) => member._id);
  const existingNotifications = await Notification.find({
    tripId: trip._id,
    type: "trip-start-reminder",
    reminderKind,
    receiver: { $in: memberIds },
  }).select("receiver emailSent");

  const notificationMap = new Map(
    existingNotifications.map((notification) => [
      notification.receiver.toString(),
      notification,
    ])
  );

  const { subject, message } = getReminderCopy(trip.title, reminderKind);
  const errors = [];

  for (const member of validMembers) {
    const memberId = member._id.toString();
    let existingNotification = notificationMap.get(memberId);

    try {
      if (!existingNotification) {
        existingNotification = await Notification.create({
          receiver: member._id,
          tripId: trip._id,
          type: "trip-start-reminder",
          reminderKind,
          message,
          emailSent: false,
        });

        await publishNotificationEvent(member._id);
      }

      if (!existingNotification.emailSent) {
        if (!member.email) {
          console.warn(`Skipping email for member ${memberId}: missing email`);
          continue;
        }

        await sendMail({
          to: member.email,
          subject,
          text: message,
        });

        await Notification.findByIdAndUpdate(existingNotification._id, {
          emailSent: true,
        });

        console.log(`Reminder (${reminderKind}) and email sent to ${member.email}`);
      } else {
        console.log(`Reminder (${reminderKind}) already completed for ${member.email}`);
      }
    } catch (memberError) {
      console.error(
        `Reminder (${reminderKind}) failed for member ${member.email || memberId}:`,
        memberError?.message || memberError
      );
      errors.push(memberError);
    }
  }

  if (errors.length) {
    throw new Error(
      `Reminder (${reminderKind}) failed for ${errors.length}/${validMembers.length} member(s)`
    );
  }

  console.log(`Reminder (${reminderKind}) processing completed for trip ${tripId}`);
}

async function startWorker({ skipDbConnect = false } = {}) {
  if (!skipDbConnect && mongoose.connection.readyState !== 1) {
    await connectMongoDB();
  }

  const workerConnection = bullmqRedis.duplicate();
  workerConnection.on("error", (err) => {
    console.error("Worker Redis error:", err?.message || err?.code || "connection failed");
  });

  const worker = new Worker("trip-reminders", processReminderJob, {
    connection: workerConnection,
  });

  worker.on("completed", (job) => {
    console.log(`Job ${job.id} completed`);
  });

  worker.on("failed", (job, error) => {
    console.error(`Job ${job?.id} failed:`, error?.message || error);
  });

  worker.on("error", (error) => {
    console.error("Reminder worker error:", error?.message || error?.code || "worker error");
  });

  const shutdown = async () => {
    await worker.close();
    await workerConnection.quit().catch(() => {});
  };

  if (require.main === module) {
    process.on("SIGINT", async () => {
      await shutdown();
      await mongoose.disconnect().catch(() => {});
      process.exit(0);
    });
    process.on("SIGTERM", async () => {
      await shutdown();
      await mongoose.disconnect().catch(() => {});
      process.exit(0);
    });
  }

  return worker;
}

module.exports = { startWorker, processReminderJob };

if (require.main === module) {
  startWorker();
}