const Expense = require("../models/Expense");
const Member = require("../models/Member");
const Notification = require("../models/Notification");
const Settlement = require("../models/Settlement");
const Trip = require("../models/Trip");
const User = require("../models/User");
const mongoose = require("mongoose");

const cloudinary = require("../config/cloudinary");
const streamifier = require("streamifier");
const { extractReceiptDataFromUrl } = require("./ai.controller");

const {
  roundMoney,
  generateEqualSplits,
  calculateRawBalances,
  applySettlementsToBalances,
  calculateBalance,
  calculateSettlementPlan,
} = require("../utils/settlement");

async function canAccessTripExpenses(tripId, userId) {
  if (!mongoose.Types.ObjectId.isValid(tripId)) {
    return { allowed: false, reason: "Invalid trip id" };
  }

  const trip = await Trip.findById(tripId);

  if (!trip) {
    return { allowed: false, reason: "Trip not found" };
  }

  if (trip.admin.toString() === userId) {
    return { allowed: true, trip, isAdmin: true };
  }

  const member = await Member.findOne({
    tripId,
    userId,
    status: "accepted",
  });

  return member
    ? { allowed: true, trip, isAdmin: false }
    : { allowed: false, reason: "Access denied" };
}

function emitNotification(req, receiverId) {
  req.app.get("io")?.to(receiverId.toString()).emit("notification:new");
}

function normalizeExpenseCategory(category) {
  return ["Flights", "Food", "Hotel", "Misc"].includes(category)
    ? category
    : "Misc";
}

function getStatusCode(reason) {
  if (reason === "Invalid trip id") return 400;
  return reason === "Trip not found" ? 404 : 403;
}

function getMemberIds(trip) {
  return trip.currentMembers.map((memberId) => memberId.toString());
}

async function getTripMembers(trip) {
  return User.find({ _id: { $in: trip.currentMembers } }).select("name email");
}

const getTripExpenses = async (req, res) => {
  try {
    const { tripId } = req.params;
    const userId = req.user.id;
    const access = await canAccessTripExpenses(tripId, userId);

    if (!access.allowed) {
      return res.status(getStatusCode(access.reason)).json({
        message: access.reason,
      });
    }

    const tripMembers = await getTripMembers(access.trip);
    const expenses = await Expense.find({ tripId })
      .populate("paidBy", "name email")
      .populate("splits.userId", "name email")
      .sort({ createdAt: -1 });

    const visibleExpenses = access.isAdmin
      ? expenses
      : expenses.filter((expense) => {
          const isPayer = expense.paidBy?._id?.toString() === userId;
          const isParticipant = expense.splits.some(
            (split) => split.userId?._id?.toString() === userId
          );
          return isPayer || isParticipant;
        });

    const paidSettlements = await Settlement.find({ tripId });
    const balance = calculateBalance(
      expenses,
      tripMembers,
      paidSettlements,
      userId
    );
    const settlements = calculateSettlementPlan(
      expenses,
      tripMembers,
      paidSettlements
    ).filter(
      (settlement) =>
        settlement.from.userId.toString() === userId ||
        settlement.to.userId.toString() === userId
    );

    res.status(200).json({
      balance: {
        owe: balance.owe,
        owed: balance.owed,
      },
      settlements,
      expenses: visibleExpenses,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createTripExpense = async (req, res) => {
  try {
    const { tripId } = req.params;
    const userId = req.user.id;
    let {
      amount,
      description,
      category = "Misc",
      paidBy = userId,
      splitType = "equal",
    } = req.body;
    let splitWith = req.body.splitWith;
    let receiptName = req.body.receiptName || "";
    let receiptImage = req.body.receiptImage || "";

    const access = await canAccessTripExpenses(tripId, userId);

    if (!access.allowed) {
      return res.status(getStatusCode(access.reason)).json({
        message: access.reason,
      });
    }

    if (!req.file && (!amount || Number(amount) <= 0 || !description?.trim())) {
      return res.status(400).json({
        message: "Amount and description are required when no receipt is uploaded",
      });
    }

    if (req.file) {
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "tripsync/expense-receipts",
            resource_type: "image",
          },
          (error, result) => {
            if (error) {
              reject(error);
              return;
            }
            resolve(result);
          }
        );

        streamifier.createReadStream(req.file.buffer).pipe(stream);
      });

      receiptImage = result.secure_url;
      receiptName = req.file.originalname;

      if (!amount || !description?.trim()) {
        const extractedExpense = await extractReceiptDataFromUrl(receiptImage);
        amount = amount || extractedExpense.amount;
        description = description?.trim() || extractedExpense.description;
        category = normalizeExpenseCategory(extractedExpense.category || category);
      }
    }

    if (!amount || Number(amount) <= 0 || !description?.trim()) {
      return res.status(400).json({
        message: "Could not read amount and description from receipt",
      });
    }

    if (splitType !== "equal") {
      return res.status(400).json({
        message: "Only equal splits are supported right now",
      });
    }

    const memberIds = getMemberIds(access.trip);
    if (!memberIds.includes(paidBy.toString())) {
      return res.status(400).json({ message: "Payer must be a trip member" });
    }

    if (typeof splitWith === "string") {
      try {
        splitWith = JSON.parse(splitWith);
      } catch {
        splitWith = splitWith.split(",").map((id) => id.trim()).filter(Boolean);
      }
    }

    if (!Array.isArray(splitWith)) {
      splitWith = access.trip.currentMembers.map((memberId) => memberId.toString());
    }

    const uniqueParticipants = [...new Set(splitWith.map((id) => id.toString()))];

    if (!uniqueParticipants.length) {
      return res.status(400).json({ message: "Select at least one participant" });
    }

    const hasInvalidParticipant = uniqueParticipants.some(
      (participantId) => !memberIds.includes(participantId)
    );

    if (hasInvalidParticipant) {
      return res.status(400).json({
        message: "All expense participants must be trip members",
      });
    }

    const splits = generateEqualSplits(Number(amount), uniqueParticipants);

    const expense = await Expense.create({
      tripId,
      paidBy,
      amount: Number(amount),
      description: description.trim(),
      category: normalizeExpenseCategory(category),
      splitType,
      splits,
      receiptName,
      receiptImage,
    });

    const populatedExpense = await expense.populate([
      { path: "paidBy", select: "name email" },
      { path: "splits.userId", select: "name email" },
    ]);

    const sender = await User.findById(userId).select("name");
    const involvedMembers = new Set([
      paidBy.toString(),
      ...uniqueParticipants,
    ]);
    involvedMembers.delete(userId.toString());

    const receivers = [...involvedMembers];
    if (receivers.length) {
      await Notification.insertMany(
        receivers.map((receiver) => ({
          receiver,
          sender: userId,
          tripId,
          type: "expense-added",
          message: `${sender?.name || "A traveler"} added Rs ${Number(amount)} expense`,
        }))
      );
      receivers.forEach((receiver) => emitNotification(req, receiver));
    }

    res.status(201).json({
      message: "Expense added",
      expense: populatedExpense,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const settleTripPayment = async (req, res) => {
  try {
    const { tripId } = req.params;
    const userId = req.user.id;
    const { from, to, amount } = req.body;
    const access = await canAccessTripExpenses(tripId, userId);

    if (!access.allowed) {
      return res.status(getStatusCode(access.reason)).json({
        message: access.reason,
      });
    }

    if (!from || !to || !amount || Number(amount) <= 0) {
      return res.status(400).json({ message: "Settlement details are required" });
    }

    const fromId = from.toString();
    const toId = to.toString();
    const roundedAmount = roundMoney(Number(amount));

    if (!Number.isFinite(roundedAmount) || roundedAmount < 0.01) {
      return res.status(400).json({ message: "Settlement amount must be at least Rs 0.01" });
    }

    if (fromId === toId) {
      return res.status(400).json({ message: "Cannot settle a payment with yourself" });
    }

    if (fromId !== userId && toId !== userId) {
      return res.status(403).json({
        message: "You can only settle payments involving you",
      });
    }

    const memberIds = getMemberIds(access.trip);
    if (!memberIds.includes(fromId) || !memberIds.includes(toId)) {
      return res.status(400).json({
        message: "Settlement users must be trip members",
      });
    }

    const tripMembers = await getTripMembers(access.trip);
    const expenses = await Expense.find({ tripId })
      .populate("paidBy", "name email")
      .populate("splits.userId", "name email");
    const paidSettlements = await Settlement.find({ tripId });
    const plan = calculateSettlementPlan(expenses, tripMembers, paidSettlements);
    const pendingTransfer = plan.find(
      (entry) =>
        entry.from.userId.toString() === fromId &&
        entry.to.userId.toString() === toId
    );

    if (!pendingTransfer) {
      return res.status(400).json({
        message: "No pending balance found between these members",
      });
    }

    if (roundedAmount > pendingTransfer.amount) {
      return res.status(400).json({
        message: `Settlement amount exceeds the pending balance of Rs ${pendingTransfer.amount}`,
      });
    }

    await Settlement.create({
      tripId,
      from: fromId,
      to: toId,
      amount: roundedAmount,
      markedPaidBy: userId,
    });

    const sender = await User.findById(userId).select("name");
    const receiver = fromId === userId ? toId : fromId;

    try {
      await Notification.create({
        receiver,
        sender: userId,
        tripId,
        type: "payment-settled",
        message: `${sender?.name || "A traveler"} settled Rs ${roundedAmount}`,
      });
      emitNotification(req, receiver);
    } catch (notifError) {
      console.error("Settlement notification error:", notifError.message);
    }

    res.status(200).json({ message: "Payment marked as paid" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateTripExpense = async (req, res) => {
  try {
    const { tripId, expenseId } = req.params;
    const userId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(expenseId)) {
      return res.status(400).json({ message: "Invalid expense id" });
    }

    const access = await canAccessTripExpenses(tripId, userId);
    if (!access.allowed) {
      return res.status(getStatusCode(access.reason)).json({
        message: access.reason,
      });
    }

    const expense = await Expense.findOne({ _id: expenseId, tripId });
    if (!expense) {
      return res.status(404).json({ message: "Expense not found" });
    }

    const isPayer = expense.paidBy.toString() === userId;
    if (!access.isAdmin && !isPayer) {
      return res.status(403).json({
        message: "Only the payer or trip host can edit this expense",
      });
    }

    const { amount, description, category, paidBy, splitWith } = req.body;
    const nextAmount = amount !== undefined ? Number(amount) : expense.amount;
    if (!Number.isFinite(nextAmount) || nextAmount < 0.01) {
      return res.status(400).json({ message: "Amount must be at least Rs 0.01" });
    }

    const nextDescription =
      description !== undefined ? description.trim() : expense.description;
    if (!nextDescription) {
      return res.status(400).json({ message: "Description is required" });
    }

    const memberIds = getMemberIds(access.trip);
    const nextPaidBy = paidBy ? paidBy.toString() : expense.paidBy.toString();
    if (!memberIds.includes(nextPaidBy)) {
      return res.status(400).json({ message: "Payer must be a trip member" });
    }

    let nextParticipants = splitWith;
    if (typeof nextParticipants === "string") {
      try {
        nextParticipants = JSON.parse(nextParticipants);
      } catch {
        nextParticipants = nextParticipants.split(",").map((s) => s.trim()).filter(Boolean);
      }
    }
    if (!Array.isArray(nextParticipants) || !nextParticipants.length) {
      nextParticipants = expense.splits.map((s) => s.userId.toString());
    }
    const uniqueParticipants = [...new Set(nextParticipants.map((pid) => pid.toString()))];
    if (uniqueParticipants.some((pid) => !memberIds.includes(pid))) {
      return res.status(400).json({
        message: "All expense participants must be trip members",
      });
    }

    expense.amount = roundMoney(nextAmount);
    expense.description = nextDescription;
    if (category) expense.category = normalizeExpenseCategory(category);
    expense.paidBy = nextPaidBy;
    expense.splits = generateEqualSplits(expense.amount, uniqueParticipants);
    await expense.save();

    const populatedExpense = await expense.populate([
      { path: "paidBy", select: "name email" },
      { path: "splits.userId", select: "name email" },
    ]);

    return res.status(200).json({
      message: "Expense updated",
      expense: populatedExpense,
    });
  } catch (error) {
    console.error("Update expense error:", error?.message || error);
    return res.status(500).json({ message: "Failed to update expense" });
  }
};

const deleteTripExpense = async (req, res) => {
  try {
    const { tripId, expenseId } = req.params;
    const userId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(expenseId)) {
      return res.status(400).json({ message: "Invalid expense id" });
    }

    const access = await canAccessTripExpenses(tripId, userId);
    if (!access.allowed) {
      return res.status(getStatusCode(access.reason)).json({
        message: access.reason,
      });
    }

    const expense = await Expense.findOne({ _id: expenseId, tripId });
    if (!expense) {
      return res.status(404).json({ message: "Expense not found" });
    }

    const isPayer = expense.paidBy.toString() === userId;
    if (!access.isAdmin && !isPayer) {
      return res.status(403).json({
        message: "Only the payer or trip host can delete this expense",
      });
    }

    await expense.deleteOne();
    return res.status(200).json({ message: "Expense deleted" });
  } catch (error) {
    console.error("Delete expense error:", error?.message || error);
    return res.status(500).json({ message: "Failed to delete expense" });
  }
};

module.exports = {
  createTripExpense,
  getTripExpenses,
  updateTripExpense,
  deleteTripExpense,
  settleTripPayment,
  calculateRawBalances,
  applySettlementsToBalances,
  calculateBalance,
  calculateSettlementPlan,
  canAccessTripExpenses,
};
