const express = require("express");
const rateLimit = require("express-rate-limit");
const protect = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const {
  generateTripPlan,
  regenerateItineraryDay,
  updateItineraryDay,
} = require("../controllers/ai.controller");
const {
  aiTripPlanSchema,
  aiDayRegenerateSchema,
  updateItineraryDaySchema,
} = require("../validations/request.schemas");

const router = express.Router();

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many AI requests. Please try again in a few minutes.",
  },
});

router.post("/plan-trip", protect, aiLimiter, validate(aiTripPlanSchema), generateTripPlan);
router.post("/plan-day", protect, aiLimiter, validate(aiDayRegenerateSchema), regenerateItineraryDay);
router.patch("/itinerary/:tripId", protect, validate(updateItineraryDaySchema), updateItineraryDay);

module.exports = router;
