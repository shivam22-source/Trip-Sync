const Redis = require("ioredis");

const bullmqRedis = new Redis(
  process.env.REDIS_URL || "redis://localhost:6379",
  {
    maxRetriesPerRequest: null,
    connectTimeout: 3000,
    lazyConnect: true,
    retryStrategy: (times) => Math.min(times * 1000, 30000),
  }
);

bullmqRedis.on("connect", () => {
  console.log("BullMQ Redis connected");
});

bullmqRedis.on("error", (err) => {
  console.error("BullMQ Redis error:", err?.message || err?.code || "connection failed");
});

module.exports = bullmqRedis;
