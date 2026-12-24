const express = require("express");
const rateLimit = require("express-rate-limit");

const upload = require("../middleware/upload.middleware");
const validate = require("../middleware/validate.middleware");
const {
  createExpenseSchema,
  settlePaymentSchema,
} = require("../validations/request.schemas");

const {
  createTripExpense,
  getTripExpenses,
  updateTripExpense,
  deleteTripExpense,
  settleTripPayment,
} = require("../controllers/expense.controller");
const { extractReceiptExpense } = require("../controllers/ai.controller");
const protect = require("../middleware/auth.middleware");

const router = express.Router();

const ocrLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many receipt scan requests. Please try again shortly.",
  },
});

router.get("/:tripId", protect, getTripExpenses);
router.post(
  "/:tripId",
  protect,
  upload.single("receipt"),
  validate(createExpenseSchema),
  createTripExpense
);
router.post(
  "/:tripId/settle",
  protect,
  validate(settlePaymentSchema),
  settleTripPayment
);
router.patch("/:tripId/:expenseId", protect, updateTripExpense);
router.delete("/:tripId/:expenseId", protect, deleteTripExpense);

router.post(
  "/:tripId/extract-receipt",
  protect,
  ocrLimiter,
  extractReceiptExpense
);

module.exports = router;
