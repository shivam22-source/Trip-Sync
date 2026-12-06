const Joi = require("joi");

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(60).required(),
  email: Joi.string().trim().email().lowercase().required(),
  password: Joi.string().min(6).max(72).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().email().lowercase().required(),
  password: Joi.string().min(6).max(72).required(),
});

const createTripSchema = Joi.object({
  title: Joi.string().trim().min(2).max(100).required(),
  destination: Joi.string().trim().min(2).max(80).required(),
  description: Joi.string().trim().allow("").max(1000),
  startDate: Joi.date().required(),
  endDate: Joi.date().min(Joi.ref("startDate")).required(),
  category: Joi.string()
    .valid("adventure", "party", "trek", "luxury", "peaceful")
    .default("peaceful"),
  budget: Joi.string().valid("low", "medium", "high").default("medium"),
  budgetPerDay: Joi.alternatives().try(Joi.string(), Joi.object()).optional(),
  maxMembers: Joi.number().integer().min(2).max(50).required(),
  filters: Joi.alternatives().try(Joi.string(), Joi.object()).optional(),
});

const createExpenseSchema = Joi.object({
  amount: Joi.number().positive().empty("").optional(),
  description: Joi.string().trim().allow("").max(200).optional(),
  category: Joi.string().valid("Flights", "Food", "Hotel", "Misc").default("Misc"),
  paidBy: Joi.string().hex().length(24).optional(),
  splitType: Joi.string().valid("equal", "exact", "percentage").default("equal"),
  splitWith: Joi.alternatives()
    .try(
      Joi.string().trim().allow(""),
      Joi.array().items(Joi.string().hex().length(24))
    )
    .optional(),
  splitEqually: Joi.boolean().optional(),
  receiptName: Joi.string().trim().allow("").max(200),
  receiptImage: Joi.string().trim().allow(""),
});

const settlePaymentSchema = Joi.object({
  from: Joi.string().hex().length(24).required(),
  to: Joi.string().hex().length(24).required(),
  amount: Joi.number().positive().required(),
});

const aiTripPlanSchema = Joi.object({
  tripId: Joi.string().hex().length(24).required(),
  destination: Joi.string().trim().min(2).max(80).required(),
  days: Joi.number().integer().min(1).max(14).required(),
  budget: Joi.number().positive().required(),
  style: Joi.string().trim().max(40).default("peaceful"),
});

module.exports = {
  registerSchema,
  loginSchema,
  createTripSchema,
  createExpenseSchema,
  settlePaymentSchema,
  aiTripPlanSchema,
};
