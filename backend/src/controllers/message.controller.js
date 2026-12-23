const mongoose = require("mongoose");
const Message = require("../models/Message");
const Member = require("../models/Member");
const Trip = require("../models/Trip");

async function canAccessTripChat(tripId, userId) {
  if (!mongoose.Types.ObjectId.isValid(tripId) || !mongoose.Types.ObjectId.isValid(userId)) {
    return { allowed: false, reason: "Invalid trip id" };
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

  return member
    ? { allowed: true, trip }
    : { allowed: false, reason: "Access denied" };
}

function getAccessErrorStatus(reason) {
  if (reason === "Invalid trip id") return 400;
  return reason === "Trip not found" ? 404 : 403;
}

const getTripMessages = async (req, res) => {
  try {
    const { tripId } = req.params;
    const userId = req.user.id;

    const access = await canAccessTripChat(tripId, userId);

    if (!access.allowed) {
      return res.status(getAccessErrorStatus(access.reason)).json({
        message: access.reason,
      });
    }

    const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
    const limit = 20;
    const skip = (page - 1) * limit;

    const messages = await Message.find({ tripId, recipient: null })
      .populate("sender", "name email profilePhoto")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      page,
      count: messages.length,
      messages: messages.reverse(),
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

const markMessagesAsRead = async (req, res) => {
  try {
    const { tripId } = req.params;
    const userId = req.user.id;

    const access = await canAccessTripChat(tripId, userId);

    if (!access.allowed) {
      return res.status(getAccessErrorStatus(access.reason)).json({
        message: access.reason,
      });
    }

    await Message.updateMany(
      {
        tripId,
        recipient: null,
        sender: { $ne: userId },
        readBy: { $ne: userId },
      },
      {
        $addToSet: { readBy: userId },
        $set: { isRead: true },
      }
    );

    res.status(200).json({
      message: "Messages marked as read",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

const getChatMembers = async (req, res) => {
  try {
    const { tripId } = req.params;
    const userId = req.user.id;

    const access = await canAccessTripChat(tripId, userId);
    if (!access.allowed) {
      return res.status(getAccessErrorStatus(access.reason)).json({
        message: access.reason,
      });
    }

    const trip = await Trip.findById(tripId).populate("admin", "name email profilePhoto");
    const accepted = await Member.find({ tripId, status: "accepted" }).populate(
      "userId",
      "name email profilePhoto"
    );

    const byId = new Map();
    if (trip?.admin?._id && trip.admin._id.toString() !== userId) {
      byId.set(trip.admin._id.toString(), {
        _id: trip.admin._id,
        name: trip.admin.name,
        email: trip.admin.email,
        profilePhoto: trip.admin.profilePhoto || "",
        isAdmin: true,
      });
    }

    accepted.forEach((member) => {
      const u = member.userId;
      if (!u?._id || u._id.toString() === userId) return;
      if (!byId.has(u._id.toString())) {
        byId.set(u._id.toString(), {
          _id: u._id,
          name: u.name,
          email: u.email,
          profilePhoto: u.profilePhoto || "",
          isAdmin: false,
        });
      }
    });

    const unreadCounts = await Message.aggregate([
      {
        $match: {
          tripId: new mongoose.Types.ObjectId(tripId),
          recipient: new mongoose.Types.ObjectId(userId),
          readBy: { $ne: new mongoose.Types.ObjectId(userId) },
        },
      },
      {
        $group: {
          _id: "$sender",
          count: { $sum: 1 },
        },
      },
    ]);

    const unreadMap = new Map(unreadCounts.map((row) => [row._id.toString(), row.count]));

    const members = [...byId.values()].map((m) => ({
      ...m,
      unreadCount: unreadMap.get(m._id.toString()) || 0,
    }));

    return res.status(200).json({ members });
  } catch {
    return res.status(500).json({ message: "Failed to load chat members" });
  }
};

const getDirectMessages = async (req, res) => {
  try {
    const { tripId, targetUserId } = req.params;
    const userId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(targetUserId) || targetUserId === userId) {
      return res.status(400).json({ message: "Invalid recipient id" });
    }

    const [senderAccess, targetAccess] = await Promise.all([
      canAccessTripChat(tripId, userId),
      canAccessTripChat(tripId, targetUserId),
    ]);

    if (!senderAccess.allowed) {
      return res.status(getAccessErrorStatus(senderAccess.reason)).json({
        message: senderAccess.reason,
      });
    }
    if (!targetAccess.allowed) {
      return res.status(403).json({ message: "Recipient is not an accepted member of this trip" });
    }

    const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
    const limit = 30;
    const skip = (page - 1) * limit;

    const messages = await Message.find({
      tripId,
      $or: [
        { sender: userId, recipient: targetUserId },
        { sender: targetUserId, recipient: userId },
      ],
    })
      .populate("sender", "name email profilePhoto")
      .populate("recipient", "name email profilePhoto")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      page,
      count: messages.length,
      messages: messages.reverse(),
    });
  } catch {
    return res.status(500).json({ message: "Failed to fetch direct messages" });
  }
};

const markDirectMessagesRead = async (req, res) => {
  try {
    const { tripId, targetUserId } = req.params;
    const userId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({ message: "Invalid recipient id" });
    }

    const access = await canAccessTripChat(tripId, userId);
    if (!access.allowed) {
      return res.status(getAccessErrorStatus(access.reason)).json({
        message: access.reason,
      });
    }

    await Message.updateMany(
      {
        tripId,
        sender: targetUserId,
        recipient: userId,
        readBy: { $ne: userId },
      },
      {
        $addToSet: { readBy: userId },
        $set: { isRead: true },
      }
    );

    return res.status(200).json({ message: "Direct messages marked as read" });
  } catch {
    return res.status(500).json({ message: "Failed to mark direct messages read" });
  }
};

module.exports = {
  getTripMessages,
  markMessagesAsRead,
  getChatMembers,
  getDirectMessages,
  markDirectMessagesRead,
};
