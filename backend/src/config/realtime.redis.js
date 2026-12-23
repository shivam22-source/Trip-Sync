const Redis = require("ioredis");

function retryStrategy(times) {
  return Math.min(times * 1000, 30000);
}

const baseOptions = {
  maxRetriesPerRequest: null,
  connectTimeout: 2000,
  lazyConnect: true,
  retryStrategy,
};

const publisher = new Redis(
  process.env.REDIS_URL || "redis://localhost:6379",
  {
    ...baseOptions,
    enableOfflineQueue: false,
  }
);

const subscriber = new Redis(
  process.env.REDIS_URL || "redis://localhost:6379",
  baseOptions
);

publisher.on("connect", () => {
  console.log("Realtime Redis publisher connected");
});

subscriber.on("connect", () => {
  console.log("Realtime Redis subscriber connected");
});

publisher.on("error", (error) => {
  console.error("Realtime Redis publisher error:", error?.message || error?.code || "connection failed");
});

subscriber.on("error", (error) => {
  console.error("Realtime Redis subscriber error:", error?.message || error?.code || "connection failed");
});

module.exports = {
  publisher,
  subscriber,
};
