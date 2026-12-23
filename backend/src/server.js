require("dotenv").config();
const redis = require("./config/redis");

const http = require("http");
const mongoose = require("mongoose");
const { Server } = require("socket.io");
const { createAdapter } = require("@socket.io/redis-adapter");

const app = require("./app");
const { allowedOrigins } = require("./config/cors");
const socketAuthMiddleware = require("./middleware/socket.middleware");
const registerChatHandlers = require("./sockets/chat.socket");
const { publisher, subscriber } = require("./config/realtime.redis");
const bullmqRedis = require("./config/bullmq.redis");
const { NOTIFICATION_CHANNEL } = require("./services/realtime.service");
const { startWorker } = require("./workers/reminder.worker");
const User = require("./models/User");
const { warmEmailBloomFilter } = require("./utils/bloomFilter");

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
});

app.set("io", io);

io.use(socketAuthMiddleware);
io.on("connection", (socket) => {
  registerChatHandlers(io, socket);
});

let adapterAttached = false;
let notificationSubscribed = false;
let reminderWorker = null;
let workerStarting = false;
let adapterPub = null;
let adapterSub = null;

async function setupRealtimeRedisBridges() {
  if (!notificationSubscribed) {
    try {
      if (subscriber.status === "wait") {
        await subscriber.connect();
      }
      await subscriber.subscribe(NOTIFICATION_CHANNEL);
      notificationSubscribed = true;
      subscriber.on("message", (channel, payload) => {
        if (channel !== NOTIFICATION_CHANNEL) return;
        try {
          const parsed = JSON.parse(payload);
          if (parsed?.receiverId) {
            io.to(parsed.receiverId.toString()).emit("notification:new");
          }
        } catch (err) {
          console.warn("Invalid notification event payload:", err?.message);
        }
      });
      console.log(`Subscribed to ${NOTIFICATION_CHANNEL}`);
    } catch (err) {
      console.warn("Notification Redis subscription skipped:", err?.message || err?.code);
    }
  }

  if (!adapterAttached) {
    try {
      adapterPub = publisher.duplicate({ enableOfflineQueue: false, lazyConnect: true });
      adapterSub = subscriber.duplicate({ lazyConnect: true });
      adapterPub.on("error", () => {});
      adapterSub.on("error", () => {});
      await Promise.all([adapterPub.connect(), adapterSub.connect()]);
      io.adapter(createAdapter(adapterPub, adapterSub));
      adapterAttached = true;
      console.log("Socket.IO Redis adapter enabled");
    } catch (err) {
      console.warn("Socket.IO using in-memory adapter (Redis unavailable):", err?.message || err?.code);
      adapterPub?.disconnect();
      adapterSub?.disconnect();
      adapterPub = null;
      adapterSub = null;
    }
  }
}

async function maybeStartEmbeddedWorker() {
  if (process.env.DISABLE_EMBEDDED_WORKER === "true" || reminderWorker || workerStarting) {
    return;
  }
  workerStarting = true;
  try {
    if (bullmqRedis.status === "wait") {
      await bullmqRedis.connect();
    }
    reminderWorker = await startWorker({ skipDbConnect: true });
    console.log("Embedded reminder worker started");
  } catch (err) {
    console.warn("Reminder worker not started (Redis unavailable):", err?.message || err?.code);
  } finally {
    workerStarting = false;
  }
}

redis.on("ready", () => {
  setupRealtimeRedisBridges().catch(() => {});
  maybeStartEmbeddedWorker().catch(() => {});
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    warmEmailBloomFilter(User).catch(() => {});
    server.listen(PORT, () => {
      console.log(`Server running on ${PORT}`);
    });
    if (redis.status === "ready") {
      setupRealtimeRedisBridges().catch(() => {});
      maybeStartEmbeddedWorker().catch(() => {});
    }
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });

async function shutdown(signal) {
  console.log(`${signal} received, shutting down gracefully...`);
  try {
    if (reminderWorker) await reminderWorker.close();
    io.close();
    server.close();
    await Promise.allSettled([
      mongoose.disconnect(),
      redis.quit(),
      publisher.quit(),
      subscriber.quit(),
      bullmqRedis.quit(),
      adapterPub?.quit(),
      adapterSub?.quit(),
    ]);
  } finally {
    process.exit(0);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
