import { useEffect } from "react";
import { CircleDollarSign, Hotel, ImageUp, Plane, Utensils, X } from "lucide-react";
import { formatINR } from "../../utils/format";

const categories = [
  { id: "Food", Icon: Utensils },
  { id: "Hotel", Icon: Hotel },
  { id: "Flights", Icon: Plane },
  { id: "Misc", Icon: CircleDollarSign },
];

function ExpenseModal({
  isOpen,
  onClose,
  form,
  members = [],
  onFormChange,
  onSubmit,
  isSaving,
  error,
  mode = "create",
}) {
  const isEdit = mode === "edit";
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const selectedCount = form.splitWith.length;
  const amount = Number(form.amount);
  const share = selectedCount && amount > 0 ? amount / selectedCount : 0;

  function toggleParticipant(memberId) {
    const next = form.splitWith.includes(memberId)
      ? form.splitWith.filter((id) => id !== memberId)
      : [...form.splitWith, memberId];
    onFormChange("splitWith", next);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#16241E]/45 sm:items-center sm:p-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Add Expense"
        className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-line bg-surface shadow-[var(--shadow-sheet)] sm:rounded-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-sage">
              Expense ledger
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-medium text-ink">
              {isEdit ? "Edit expense" : "Add expense"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full bg-paper-sunk text-ink-secondary transition hover:text-ink"
            aria-label="Close add expense modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            {error && (
              <p className="rounded-xl border border-terracotta-line bg-terracotta-soft px-3.5 py-2.5 text-sm font-medium text-terracotta">
                {error}
              </p>
            )}

            {/* Hero Amount Input */}
            <label className="block rounded-xl border border-line bg-paper p-4">
              <span className="text-xs font-semibold text-muted">
                Amount (optional with receipt)
              </span>
              <div className="mt-1 flex items-center gap-2">
                <span className="font-display text-2xl text-muted">₹</span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  value={form.amount}
                  onChange={(event) => onFormChange("amount", event.target.value)}
                  className="money w-full bg-transparent font-display text-3xl font-medium text-ink outline-none placeholder:text-faint"
                />
              </div>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-ink-secondary">
                Description <span className="font-normal text-faint">(optional with receipt)</span>
              </span>
              <input
                type="text"
                placeholder="Dinner, cab, villa deposit..."
                value={form.description}
                onChange={(event) => onFormChange("description", event.target.value)}
                className="mt-1.5 h-11 w-full rounded-[10px] border border-line bg-paper px-3.5 text-base font-medium text-ink outline-none transition placeholder:text-faint focus:border-alpine focus:bg-surface sm:text-sm"
              />
            </label>

            {/* Category Chip Strip */}
            <div>
              <span className="text-xs font-semibold text-ink-secondary">Category</span>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {categories.map(({ id, Icon }) => {
                  const active = form.category === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onFormChange("category", id)}
                      className={`flex flex-col items-center gap-1 rounded-[10px] border py-2.5 text-xs font-semibold transition ${
                        active
                          ? "border-alpine bg-alpine text-white"
                          : "border-line bg-paper text-ink-secondary hover:bg-paper-sunk"
                      }`}
                    >
                      <Icon size={16} />
                      {id}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block">
              <span className="text-xs font-semibold text-ink-secondary">Who paid?</span>
              <select
                value={form.paidBy}
                onChange={(event) => onFormChange("paidBy", event.target.value)}
                className="mt-1.5 h-11 w-full rounded-[10px] border border-line bg-paper px-3.5 text-base font-medium text-ink outline-none focus:border-alpine sm:text-sm"
              >
                <option value="" disabled>
                  Select payer
                </option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="rounded-xl border border-line bg-paper p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                  Split equally with
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onFormChange(
                      "splitWith",
                      members.map((member) => member.id)
                    )
                  }
                  className="text-xs font-semibold text-alpine hover:underline"
                >
                  Select all
                </button>
              </div>

              <div className="mt-3 divide-y divide-line-subtle overflow-hidden rounded-xl border border-line bg-surface">
                {members.length ? (
                  members.map((member) => (
                    <label
                      key={member.id}
                      className="flex cursor-pointer items-center justify-between px-3.5 py-2.5 transition hover:bg-surface-hover"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-7 w-7 place-items-center rounded-full bg-alpine-soft text-xs font-semibold text-alpine">
                          {member.name.charAt(0).toUpperCase()}
                        </span>
                        <span className="text-sm font-medium text-ink">
                          {member.name}
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={form.splitWith.includes(member.id)}
                        onChange={() => toggleParticipant(member.id)}
                        className="h-4 w-4 accent-alpine"
                      />
                    </label>
                  ))
                ) : (
                  <p className="px-3.5 py-3 text-xs text-muted">
                    Members are loading…
                  </p>
                )}
              </div>
            </div>

            {!isEdit && (
            <label className="block cursor-pointer rounded-xl border border-dashed border-line-strong bg-paper p-4">
              <span className="flex items-center gap-2 text-xs font-semibold text-ink">
                <ImageUp size={16} className="text-alpine" />
                Receipt screenshot (AI auto-reads amount)
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(event) =>
                  onFormChange("receipt", event.target.files?.[0] || null)
                }
                className="mt-2.5 block w-full text-xs text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-alpine file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
              />
              {form.receipt && (
                <p className="mt-2 truncate text-xs font-medium text-sage">
                  Selected: {form.receipt.name}
                </p>
              )}
            </label>
            )}
          </div>

          {/* Sticky Footer with Live Split Readout */}
          <div className="flex shrink-0 flex-col gap-3 border-t border-line bg-surface px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="money text-xs font-medium text-muted">
              {selectedCount > 0 && amount > 0
                ? `${formatINR(share, { decimals: 2 })} each across ${selectedCount} ${
                    selectedCount === 1 ? "person" : "people"
                  }`
                : "Select payer and participants"}
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="h-10 flex-1 rounded-[10px] border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-hover sm:flex-none"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="h-10 flex-1 rounded-[10px] bg-alpine px-5 text-sm font-semibold text-white transition hover:bg-alpine-hover disabled:opacity-60 sm:flex-none"
              >
                {isSaving
                  ? "Saving…"
                  : isEdit
                    ? "Save changes"
                    : "Save expense"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ExpenseModal;
