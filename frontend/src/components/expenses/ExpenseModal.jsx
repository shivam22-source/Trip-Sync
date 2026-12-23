import { useEffect } from "react";
import { ImageUp, X } from "lucide-react";

const categories = ["Flights", "Food", "Hotel", "Misc"];

function ExpenseModal({
  isOpen,
  onClose,
  form,
  members = [],
  onFormChange,
  onSubmit,
  isSaving,
  error,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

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
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Add Expense"
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-100 p-5 sm:px-6">
          <div>
            <h2 className="text-2xl font-black text-slate-950">Add Expense</h2>
            <p className="mt-1 text-sm font-semibold text-slate-500">
              Choose who paid and who should share this expense.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
            aria-label="Close add expense modal"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:px-6">
            {error && (
              <p className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">
                {error}
              </p>
            )}

            <label className="block">
              <span className="text-sm font-black text-slate-700">Amount</span>
              <span className="ml-2 text-xs font-bold text-slate-400">optional with receipt</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Amount (₹)"
                value={form.amount}
                onChange={(event) => onFormChange("amount", event.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 font-bold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white"
              />
            </label>

            <label className="block">
              <span className="text-sm font-black text-slate-700">Description</span>
              <span className="ml-2 text-xs font-bold text-slate-400">optional with receipt</span>
              <input
                type="text"
                placeholder="Dinner, cab, hotel booking..."
                value={form.description}
                onChange={(event) => onFormChange("description", event.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 font-bold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-black text-slate-700">Category</span>
                <select
                  value={form.category}
                  onChange={(event) => onFormChange("category", event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 font-bold text-slate-950 outline-none transition focus:border-slate-400 focus:bg-white"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-sm font-black text-slate-700">Who paid?</span>
                <select
                  value={form.paidBy}
                  onChange={(event) => onFormChange("paidBy", event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 font-bold text-slate-950 outline-none transition focus:border-slate-400 focus:bg-white"
                >
                  <option value="" disabled>Select payer</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>{member.name}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-black text-slate-800">Split with</p>
                  <p className="text-xs font-semibold text-slate-500">
                    Select only the people who shared this expense.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onFormChange("splitWith", members.map((member) => member.id))}
                  className="text-xs font-black text-slate-700 underline"
                >
                  Select all
                </button>
              </div>

              <div className="mt-3 space-y-2">
                {members.length ? (
                  members.map((member) => (
                    <label
                      key={member.id}
                      className="flex cursor-pointer items-center justify-between rounded-xl bg-white px-3 py-2.5"
                    >
                      <span className="text-sm font-bold text-slate-800">{member.name}</span>
                      <input
                        type="checkbox"
                        checked={form.splitWith.includes(member.id)}
                        onChange={() => toggleParticipant(member.id)}
                        className="h-5 w-5 accent-slate-950"
                      />
                    </label>
                  ))
                ) : (
                  <p className="rounded-xl bg-white px-3 py-2.5 text-xs font-semibold text-slate-500">
                    Members are still loading...
                  </p>
                )}
              </div>

              {selectedCount > 0 && amount > 0 && (
                <p className="mt-3 rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-600">
                  Equal split: approximately ₹{share.toFixed(2)} per person. Any remainder is assigned consistently by the server.
                </p>
              )}
            </div>

            <label className="block rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
              <span className="flex items-center gap-2 text-sm font-black text-slate-700">
                <ImageUp size={18} />
                Receipt Screenshot
              </span>
              <p className="mt-1 text-xs font-semibold text-slate-500">
                Upload a receipt to let AI read amount and description.
              </p>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => onFormChange("receipt", event.target.files?.[0] || null)}
                className="mt-3 w-full text-sm font-semibold text-slate-600 file:mr-4 file:rounded-full file:border-0 file:bg-slate-950 file:px-4 file:py-2 file:text-sm file:font-black file:text-white"
              />
              {form.receipt && (
                <p className="mt-2 truncate text-xs font-bold text-slate-500">
                  Selected: {form.receipt.name}
                </p>
              )}
            </label>
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-slate-100 bg-white p-4 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-black text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-2xl bg-slate-950 px-5 py-3 text-sm font-black text-white transition hover:-translate-y-0.5 disabled:opacity-60"
            >
              {isSaving ? "Saving..." : "Save Expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ExpenseModal;
