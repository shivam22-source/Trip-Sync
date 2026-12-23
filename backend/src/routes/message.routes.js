const express = require("express");

const protect = require("../middleware/auth.middleware");

const {
  getTripMessages,
  markMessagesAsRead,
  getChatMembers,
  getDirectMessages,
  markDirectMessagesRead,
} = require("../controllers/message.controller");

const router = express.Router();

router.get("/:tripId/members", protect, getChatMembers);
router.get("/:tripId/dm/:targetUserId", protect, getDirectMessages);
router.patch("/:tripId/dm/:targetUserId/read", protect, markDirectMessagesRead);
router.patch("/read/:tripId", protect, markMessagesAsRead);
router.get("/:tripId", protect, getTripMessages);

module.exports = router;
