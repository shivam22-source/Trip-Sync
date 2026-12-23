const express = require("express");
const rateLimit = require("express-rate-limit");
const protect = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const { generateTripPlan } = require("../controllers/ai.controller");
const { aiTripPlanSchema } = require("../validations/request.schemas");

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

module.exports = router;
