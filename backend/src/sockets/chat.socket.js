const mongoose = require("mongoose");
const Message = require("../models/Message");
const Member = require("../models/Member");
const Trip = require("../models/Trip");
const User = require("../models/User");

const ALLOWED_MESSAGE_TYPES = new Set(["text", "image", "file"]);
const MAX_MESSAGE_LENGTH = 2000;
// Map<tripId, Map<userId, Set<socketId>>>
const tripPresence = new Map();

function getPrivateRoom(tripId, userA, userB) {
  const sorted = [userA.toString(), userB.toString()].sort();
  return `dm:${tripId.toString()}:${sorted[0]}:${sorted[1]}`;
}

async function canUseTripRoom(tripId, userId) {
  if (!mongoose.Types.ObjectId.isValid(tripId) || !mongoose.Types.ObjectId.isValid(userId)) {
    return { allowed: false, reason: "Invalid trip or user id" };
  }

  const trip = await Trip.findById(tripId);

  if (!trip) {
    return { allowed: false, reason: "Trip not found" };
  }

  if (trip.admin.toString() === userId) {
    return { allowed: true, trip };
  }

  const member = await Member.findOne({
    tripId,
    userId,
    status: "accepted",
  });

  if (member) {
    return { allowed: true, trip };
  }

  return { allowed: false, reason: "Access denied" };
}

async function emitTripPresence(io, tripId) {
  const userMap = tripPresence.get(tripId);
  const userIds = userMap ? Array.from(userMap.keys()) : [];

  const trip = await Trip.findById(tripId).populate("admin", "name email");

  if (!trip) {
    return;
  }

  const members = await Member.find({
    tripId,
    userId: { $in: userIds },
    status: "accepted",
  }).populate("userId", "name email");

  const onlineMembers = members
    .filter((member) => member.userId && member.userId._id)
    .map((member) => ({
      _id: member.userId._id,
      name: member.userId.name,
      email: member.userId.email,
    }));

  if (trip.admin && trip.admin._id) {
    const adminId = trip.admin._id.toString();
    const adminIsOnline = userIds.includes(adminId);
    const adminAlreadyListed = onlineMembers.some(
      (member) => member._id.toString() === adminId
    );

    if (adminIsOnline && !adminAlreadyListed) {
      onlineMembers.push({
        _id: trip.admin._id,
        name: trip.admin.name,
        email: trip.admin.email,
      });
    }
  }

  io.to(tripId).emit("trip-presence", onlineMembers);
}

function rememberTripPresence(socket, tripId, userId) {
  if (!tripPresence.has(tripId)) {
    tripPresence.set(tripId, new Map());
  }

  const userMap = tripPresence.get(tripId);
  if (!userMap.has(userId)) {
    userMap.set(userId, new Set());
  }

  userMap.get(userId).add(socket.id);
  socket.currentTripId = tripId;
}

function removeTripPresence(socket, io) {
  const tripId = socket.currentTripId;
  if (!tripId) {
    return;
  }

  socket.currentTripId = null;
  socket.to(tripId).emit("user-stop-typing", {
    tripId,
    userId: socket.userId,
  });

  const userMap = tripPresence.get(tripId);
  if (!userMap) {
    return;
  }

  const socketIds = userMap.get(socket.userId);
  if (socketIds) {
    socketIds.delete(socket.id);
    if (socketIds.size === 0) {
      userMap.delete(socket.userId);
    }
  }

  if (userMap.size === 0) {
    tripPresence.delete(tripId);
    return;
  }

  emitTripPresence(io, tripId).catch(() => {});
}

const registerChatHandlers = (io, socket) => {
  // Each user has a private room for notification refresh events.
  socket.join(socket.userId);

  socket.on("join-trip", async ({ tripId } = {}) => {
    try {
      const userId = socket.userId;
      const access = await canUseTripRoom(tripId, userId);

      if (!access.allowed) {
        return socket.emit("error-message", access.reason);
      }

      if (!socket.userName) {
        const userDoc = await User.findById(userId).select("name").lean();
        socket.userName = userDoc?.name || "A traveler";
      }

      if (socket.currentTripId && socket.currentTripId !== tripId) {
        const previousTripId = socket.currentTripId;
        socket.leave(previousTripId);
        removeTripPresence(socket, io);
      }

      socket.join(tripId);
      rememberTripPresence(socket, tripId, userId);
      await emitTripPresence(io, tripId);

      return socket.emit("joined-trip", "Joined successfully");
    } catch {
      return socket.emit("error-message", "Could not join trip chat");
    }
  });

  socket.on("leave-trip", ({ tripId } = {}) => {
    if (!tripId || socket.currentTripId !== tripId) {
      return;
    }
    socket.leave(tripId);
    removeTripPresence(socket, io);
  });

  socket.on("send-message", async ({ tripId, content, type } = {}, callback) => {
    try {
      const trimmed = typeof content === "string" ? content.trim() : "";
      if (!trimmed) {
        const errMsg = "Message cannot be empty";
        callback?.({ ok: false, error: errMsg });
        return socket.emit("error-message", errMsg);
      }

      if (trimmed.length > MAX_MESSAGE_LENGTH) {
        const errMsg = `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters`;
        callback?.({ ok: false, error: errMsg });
        return socket.emit("error-message", errMsg);
      }

      const access = await canUseTripRoom(tripId, socket.userId);

      if (!access.allowed) {
        callback?.({ ok: false, error: access.reason });
        return socket.emit("error-message", access.reason);
      }

      const messageType = ALLOWED_MESSAGE_TYPES.has(type) ? type : "text";

      const message = await Message.create({
        tripId,
        sender: socket.userId,
        content: trimmed,
        type: messageType,
      });

      await message.populate("sender", "name email profilePhoto");
      io.to(tripId).emit("receive-message", message);
      callback?.({ ok: true, message });
      return message;
    } catch {
      const errMsg = "Could not send message";
      callback?.({ ok: false, error: errMsg });
      return socket.emit("error-message", errMsg);
    }
  });

  socket.on("typing", ({ tripId } = {}) => {
    if (!tripId || socket.currentTripId !== tripId) {
      return;
    }

    socket.to(tripId).emit("user-typing", {
      tripId,
      userId: socket.userId,
      name: socket.userName || "Someone",
    });
  });

  socket.on("stop-typing", ({ tripId } = {}) => {
    if (!tripId || socket.currentTripId !== tripId) {
      return;
    }

    socket.to(tripId).emit("user-stop-typing", {
      tripId,
      userId: socket.userId,
    });
  });

  // =====================================
  // Private 1-on-1 DM Handlers (per trip)
  // =====================================
  socket.on("join-dm", async ({ tripId, targetUserId } = {}, callback) => {
    try {
      if (!tripId || !targetUserId || targetUserId === socket.userId) {
        callback?.({ ok: false, error: "Invalid direct chat target" });
        return socket.emit("error-message", "Invalid direct chat target");
      }

      const [selfAccess, targetAccess] = await Promise.all([
        canUseTripRoom(tripId, socket.userId),
        canUseTripRoom(tripId, targetUserId),
      ]);

      if (!selfAccess.allowed || !targetAccess.allowed) {
        const errMsg = !selfAccess.allowed ? selfAccess.reason : "Recipient is not in this trip";
        callback?.({ ok: false, error: errMsg });
        return socket.emit("error-message", errMsg);
      }

      if (!socket.userName) {
        const userDoc = await User.findById(socket.userId).select("name").lean();
        socket.userName = userDoc?.name || "A traveler";
      }

      const dmRoom = getPrivateRoom(tripId, socket.userId, targetUserId);
      if (socket.currentDmRoom && socket.currentDmRoom !== dmRoom) {
        socket.to(socket.currentDmRoom).emit("user-dm-stop-typing", {
          tripId: socket.currentDmTripId,
          userId: socket.userId,
        });
        socket.leave(socket.currentDmRoom);
      }

      socket.join(dmRoom);
      socket.currentDmRoom = dmRoom;
      socket.currentDmTripId = tripId.toString();
      callback?.({ ok: true, room: dmRoom });
      return socket.emit("joined-dm", { tripId, targetUserId });
    } catch {
      callback?.({ ok: false, error: "Could not join private chat" });
      return socket.emit("error-message", "Could not join private chat");
    }
  });

  socket.on("leave-dm", ({ tripId, targetUserId } = {}) => {
    if (!tripId || !targetUserId) return;
    const dmRoom = getPrivateRoom(tripId, socket.userId, targetUserId);
    socket.to(dmRoom).emit("user-dm-stop-typing", {
      tripId: tripId.toString(),
      userId: socket.userId,
    });
    socket.leave(dmRoom);
    if (socket.currentDmRoom === dmRoom) {
      socket.currentDmRoom = null;
      socket.currentDmTripId = null;
    }
  });

  socket.on("send-dm", async ({ tripId, targetUserId, content, type } = {}, callback) => {
    try {
      const trimmed = typeof content === "string" ? content.trim() : "";
      if (!trimmed) {
        const errMsg = "Message cannot be empty";
        callback?.({ ok: false, error: errMsg });
        return socket.emit("error-message", errMsg);
      }
      if (trimmed.length > MAX_MESSAGE_LENGTH) {
        const errMsg = `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters`;
        callback?.({ ok: false, error: errMsg });
        return socket.emit("error-message", errMsg);
      }
      if (!targetUserId || targetUserId === socket.userId) {
        const errMsg = "Invalid recipient";
        callback?.({ ok: false, error: errMsg });
        return socket.emit("error-message", errMsg);
      }

      const [selfAccess, targetAccess] = await Promise.all([
        canUseTripRoom(tripId, socket.userId),
        canUseTripRoom(tripId, targetUserId),
      ]);

      if (!selfAccess.allowed || !targetAccess.allowed) {
        const errMsg = !selfAccess.allowed ? selfAccess.reason : "Recipient is not in this trip";
        callback?.({ ok: false, error: errMsg });
        return socket.emit("error-message", errMsg);
      }

      const messageType = ALLOWED_MESSAGE_TYPES.has(type) ? type : "text";
      const message = await Message.create({
        tripId,
        sender: socket.userId,
        recipient: targetUserId,
        content: trimmed,
        type: messageType,
      });

      await message.populate([
        { path: "sender", select: "name email profilePhoto" },
        { path: "recipient", select: "name email profilePhoto" },
      ]);

      const dmRoom = getPrivateRoom(tripId, socket.userId, targetUserId);
      io.to(dmRoom).emit("receive-dm", message);
      io.to(targetUserId.toString()).emit("dm:notify", {
        tripId: tripId.toString(),
        fromUserId: socket.userId,
        fromName: message.sender?.name || "A traveler",
      });

      callback?.({ ok: true, message });
      return message;
    } catch {
      const errMsg = "Could not send private message";
      callback?.({ ok: false, error: errMsg });
      return socket.emit("error-message", errMsg);
    }
  });

  socket.on("dm-typing", ({ tripId, targetUserId } = {}) => {
    if (!tripId || !targetUserId) return;
    const dmRoom = getPrivateRoom(tripId, socket.userId, targetUserId);
    if (socket.currentDmRoom !== dmRoom) return;

    socket.to(dmRoom).emit("user-dm-typing", {
      tripId: tripId.toString(),
      userId: socket.userId,
      name: socket.userName || "Someone",
    });
  });

  socket.on("dm-stop-typing", ({ tripId, targetUserId } = {}) => {
    if (!tripId || !targetUserId) return;
    const dmRoom = getPrivateRoom(tripId, socket.userId, targetUserId);
    if (socket.currentDmRoom !== dmRoom) return;

    socket.to(dmRoom).emit("user-dm-stop-typing", {
      tripId: tripId.toString(),
      userId: socket.userId,
    });
  });

  socket.on("disconnect", () => {
    if (socket.currentDmRoom) {
      socket.to(socket.currentDmRoom).emit("user-dm-stop-typing", {
        tripId: socket.currentDmTripId,
        userId: socket.userId,
      });
      socket.currentDmRoom = null;
      socket.currentDmTripId = null;
    }
    removeTripPresence(socket, io);
  });
};

module.exports = registerChatHandlers;
