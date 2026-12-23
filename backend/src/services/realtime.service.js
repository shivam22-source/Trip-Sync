const { publisher } = require("../config/realtime.redis");

const NOTIFICATION_CHANNEL = "tripsync:notifications";

async function ensurePublisherConnected() {
  if (publisher.status === "ready") return true;
  if (publisher.status === "wait") {
    try {
      await publisher.connect();
      return publisher.status === "ready";
    } catch {
      return false;
    }
  }
  return false;
}

async function publishNotificationEvent(receiverId) {
  let timer;
  try {
    const ready = await Promise.race([
      ensurePublisherConnected(),
      new Promise((resolve) => {
        timer = setTimeout(() => resolve(false), 1500);
      }),
    ]);
    clearTimeout(timer);

    if (!ready) {
      return false;
    }

    await Promise.race([
      publisher.publish(
        NOTIFICATION_CHANNEL,
        JSON.stringify({
          receiverId: receiverId.toString(),
        })
      ),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Redis publish timed out")), 1500);
      }),
    ]);
    return true;
  } catch (error) {
    console.warn("Realtime notification publish skipped:", error?.message || "unknown error");
    return false;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = {
  NOTIFICATION_CHANNEL,
  publishNotificationEvent,
};
