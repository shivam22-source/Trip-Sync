import { Plus, ReceiptText } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import BalanceHero from "./BalanceHero";
import ExpenseCard from "./ExpenseCard";
import ExpenseModal from "./ExpenseModal";
import SettlementSummary from "./SettlementSummary";
import { api, getStoredUser } from "../../services/api";

const initialForm = {
  amount: "",
  description: "",
  category: "Food",
  receipt: null,
  paidBy: "",
  splitWith: [],
};

function formatExpenseDate(date) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function normalizeExpense(expense, userId) {
  const ownSplit = (expense.splits || []).find((split) => {
    const splitUserId = split.userId?._id?.toString() || split.userId?.toString();
    return splitUserId === userId;
  });
  return {
    id: expense._id,
    category: expense.category,
    description: expense.description,
    amount: expense.amount,
    paidBy: expense.paidBy?.name || "Traveler",
    paidById: expense.paidBy?._id?.toString() || expense.paidBy?.toString() || "",
    splitWithIds: (expense.splits || [])
      .map((split) => split.userId?._id?.toString() || split.userId?.toString())
      .filter(Boolean),
    date: formatExpenseDate(expense.createdAt),
    receiptName: expense.receiptName,
    receiptImage: expense.receiptImage,
    myShare: ownSplit ? ownSplit.amount : null,
  };
}

function ExpenseDashboard({ tripId, initialMembers, isAdmin = false }) {
  const { id: routeTripId } = useParams();
  const activeTripId = tripId && tripId !== "undefined" ? tripId : routeTripId;
  const currentUser = getStoredUser();
  const currentUserId = currentUser?._id;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [deletingExpenseId, setDeletingExpenseId] = useState("");
  const [modalError, setModalError] = useState("");
  const [form, setForm] = useState(initialForm);
  const [members, setMembers] = useState(initialMembers || []);
  const [expenses, setExpenses] = useState([]);
  const [balance, setBalance] = useState({ owe: 0, owed: 0 });
  const [settlements, setSettlements] = useState([]);
  const [status, setStatus] = useState({
    loading: true,
    saving: false,
    settlingId: "",
    error: "",
    success: "",
  });

  const applyExpenseData = useCallback(
    (data) => {
      setBalance(data.balance || { owe: 0, owed: 0 });
      setSettlements(data.settlements || []);
      setExpenses(
        (data.expenses || []).map((expense) =>
          normalizeExpense(expense, currentUserId)
        )
      );
    },
    [currentUserId]
  );

  useEffect(() => {
    let isActive = true;

    async function loadExpenses() {
      try {
        setStatus((current) => ({ ...current, loading: true, error: "" }));
        if (Array.isArray(initialMembers) && initialMembers.length) {
          const data = await api.getExpenses(activeTripId);
          if (!isActive) return;
          setMembers(initialMembers);
          applyExpenseData(data);
        } else {
          const [trip, data] = await Promise.all([
            api.getTrip(activeTripId),
            api.getExpenses(activeTripId),
          ]);
          if (!isActive) return;
          setMembers(trip.currentMembers || []);
          applyExpenseData(data);
        }
        setStatus((current) => ({ ...current, loading: false }));
      } catch (error) {
        if (!isActive) return;
        setStatus((current) => ({
          ...current,
          loading: false,
          error: error.message,
        }));
      }
    }

    if (activeTripId && activeTripId !== "undefined") {
      loadExpenses();
    } else {
      setStatus((current) => ({
        ...current,
        loading: false,
        error: "Trip id missing. Please refresh this trip page.",
      }));
    }

    return () => {
      isActive = false;
    };
  }, [activeTripId, applyExpenseData, initialMembers]);

  const memberOptions = members.map((member) => ({
    id: member._id,
    name: member.name || "Traveler",
  }));

  function openExpenseModal() {
    const defaultPayer =
      memberOptions.find((member) => member.id === currentUser?._id) ||
      memberOptions[0];
    setEditingExpenseId(null);
    setForm({
      ...initialForm,
      paidBy: defaultPayer?.id || "",
      splitWith: memberOptions.map((member) => member.id),
    });
    setModalError("");
    setStatus((current) => ({ ...current, error: "", success: "" }));
    setIsModalOpen(true);
  }

  function openEditExpenseModal(expense) {
    setEditingExpenseId(expense.id);
    setForm({
      amount: String(expense.amount),
      description: expense.description || "",
      category: expense.category || "Food",
      receipt: null,
      paidBy: expense.paidById || "",
      splitWith: expense.splitWithIds?.length
        ? expense.splitWithIds
        : memberOptions.map((m) => m.id),
    });
    setModalError("");
    setStatus((current) => ({ ...current, error: "", success: "" }));
    setIsModalOpen(true);
  }

  function closeExpenseModal() {
    setModalError("");
    setEditingExpenseId(null);
    setIsModalOpen(false);
  }

  function handleFormChange(field, value) {
    setModalError("");
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleAddExpense(event) {
    event.preventDefault();
    const hasAmountInput =
      form.amount !== "" && form.amount !== null && form.amount !== undefined;
    const amount = Number(form.amount);

    if (hasAmountInput && (!Number.isFinite(amount) || amount <= 0)) {
      setModalError("Amount must be greater than zero.");
      return;
    }
    if ((!hasAmountInput || !form.description.trim()) && !form.receipt) {
      setModalError(
        "Add amount and description, or upload a receipt for AI extraction."
      );
      return;
    }
    if (!form.paidBy || !form.splitWith.length) {
      setModalError("Choose who paid and at least one person to split with.");
      return;
    }

    try {
      setModalError("");
      setStatus((current) => ({
        ...current,
        saving: true,
        error: "",
        success: "",
      }));

      if (editingExpenseId) {
        await api.updateExpense(activeTripId, editingExpenseId, {
          amount,
          description: form.description.trim(),
          category: form.category,
          paidBy: form.paidBy,
          splitWith: form.splitWith,
        });
      } else {
        const expensePayload = new FormData();
        if (hasAmountInput && amount > 0) expensePayload.append("amount", amount);
        expensePayload.append("description", form.description.trim());
        expensePayload.append("category", form.category);
        expensePayload.append("paidBy", form.paidBy);
        expensePayload.append("splitType", "equal");
        expensePayload.append("splitWith", JSON.stringify(form.splitWith));
        if (form.receipt) expensePayload.append("receipt", form.receipt);
        await api.createExpense(activeTripId, expensePayload);
      }

      const data = await api.getExpenses(activeTripId);
      applyExpenseData(data);
      setForm(initialForm);
      setEditingExpenseId(null);
      setModalError("");
      setIsModalOpen(false);
      setStatus((current) => ({
        ...current,
        saving: false,
        success: editingExpenseId ? "Expense updated." : "Expense added.",
      }));
    } catch (error) {
      setModalError(error.message);
      setStatus((current) => ({ ...current, saving: false }));
    }
  }

  async function handleDeleteExpense(expense) {
    if (!window.confirm(`Delete "${expense.description}"? Balances will recalculate automatically.`)) {
      return;
    }
    try {
      setDeletingExpenseId(expense.id);
      setStatus((current) => ({ ...current, error: "", success: "" }));
      await api.deleteExpense(activeTripId, expense.id);
      const data = await api.getExpenses(activeTripId);
      applyExpenseData(data);
      setStatus((current) => ({ ...current, success: "Expense deleted." }));
    } catch (error) {
      setStatus((current) => ({ ...current, error: error.message }));
    } finally {
      setDeletingExpenseId("");
    }
  }

  async function handleSettlePayment(settlement) {
    try {
      setStatus((current) => ({
        ...current,
        settlingId: settlement.id,
        error: "",
        success: "",
      }));
      await api.settlePayment(activeTripId, {
        from: settlement.from.userId,
        to: settlement.to.userId,
        amount: settlement.amount,
      });
      const data = await api.getExpenses(activeTripId);
      applyExpenseData(data);
      setStatus((current) => ({
        ...current,
        settlingId: "",
        success: "Payment marked as paid.",
      }));
    } catch (error) {
      setStatus((current) => ({
        ...current,
        settlingId: "",
        error: error.message,
      }));
    }
  }

  return (
    <div className="space-y-6">
      <BalanceHero owe={balance.owe} owed={balance.owed} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Expenses Ledger */}
        <section className="overflow-hidden rounded-2xl border border-line bg-surface lg:col-span-7">
          <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-muted">
                Expense ledger
              </p>
              <h2 className="mt-0.5 font-display text-xl font-medium text-ink">
                Recent expenses
              </h2>
            </div>
            <button
              type="button"
              onClick={openExpenseModal}
              className="inline-flex h-10 w-fit items-center gap-1.5 rounded-[10px] bg-alpine px-4 text-xs font-semibold text-white transition hover:bg-alpine-hover"
            >
              <Plus size={15} />
              Add expense
            </button>
          </div>

          {status.error && (
            <p className="mx-5 mt-4 rounded-xl border border-terracotta-line bg-terracotta-soft px-3.5 py-2.5 text-sm font-medium text-terracotta">
              {status.error}
            </p>
          )}
          {status.success && (
            <p className="mx-5 mt-4 rounded-xl border border-sage-line bg-sage-soft px-3.5 py-2.5 text-sm font-medium text-sage">
              {status.success}
            </p>
          )}

          {status.loading ? (
            <div className="space-y-3 p-5">
              <div className="h-14 animate-pulse rounded-xl bg-paper-sunk" />
              <div className="h-14 animate-pulse rounded-xl bg-paper-sunk" />
            </div>
          ) : expenses.length ? (
            <div className="max-h-[460px] overflow-y-auto">
              {expenses.map((expense) => (
                <ExpenseCard
                  key={expense.id}
                  expense={expense}
                  canManage={isAdmin || expense.paidById === currentUserId}
                  onEdit={openEditExpenseModal}
                  onDelete={handleDeleteExpense}
                  isDeleting={deletingExpenseId === expense.id}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="grid h-12 w-12 place-items-center rounded-full bg-paper-sunk text-alpine">
                <ReceiptText size={20} />
              </div>
              <h3 className="mt-4 font-display text-lg font-medium text-ink">
                No expenses yet
              </h3>
              <p className="mt-1 max-w-xs text-xs text-muted">
                Add your first shared expense or scan a receipt to start tracking splits.
              </p>
            </div>
          )}
        </section>

        {/* Settlement Plan */}
        <div className="lg:col-span-5">
          <SettlementSummary
            settlements={settlements}
            currentUserId={currentUser?._id}
            onSettle={handleSettlePayment}
            settlingId={status.settlingId}
          />
        </div>
      </div>

      <ExpenseModal
        isOpen={isModalOpen}
        onClose={closeExpenseModal}
        form={form}
        members={memberOptions}
        onFormChange={handleFormChange}
        onSubmit={handleAddExpense}
        isSaving={status.saving}
        error={modalError}
        mode={editingExpenseId ? "edit" : "create"}
      />
    </div>
  );
}

export default ExpenseDashboard;
