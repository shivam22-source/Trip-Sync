import { useEffect, useMemo } from "react";
import { ImageUp, X } from "lucide-react";

import { formatTripTotalEstimate, getBudgetRangeForTier } from "../utils/format";

function CreateTripDrawer({
  isOpen,
  onClose,
  form,
  onChange,
  onSubmit,
  saving,
  error,
  mode = "create",
}) {
  const isEdit = mode === "edit";
  const previewUrl = useMemo(
    () => (form.coverImage ? URL.createObjectURL(form.coverImage) : ""),
    [form.coverImage]
  );

  useEffect(() => {
    if (!isOpen) return undefined;
    const onEsc = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!previewUrl) return undefined;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  if (!isOpen) return null;

  const inputClass =
    "mt-1.5 h-11 w-full rounded-[10px] border border-line bg-paper px-3.5 text-base font-medium text-ink outline-none transition placeholder:text-faint focus:border-alpine focus:bg-surface sm:text-sm";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-[#16241E]/45 sm:items-stretch"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? "Edit trip" : "Create a trip"}
        className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-surface shadow-[var(--shadow-sheet)] sm:h-full sm:max-h-full sm:max-w-lg sm:rounded-none sm:border-l sm:border-line"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.09em] text-sage">
              {isEdit ? "Edit trip" : "New trip"}
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-medium text-ink">
              {isEdit ? "Update trip details" : "Publish an open trip"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create trip drawer"
            className="grid h-10 w-10 place-items-center rounded-full bg-paper-sunk text-ink-secondary transition hover:text-ink"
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

            <div className="space-y-4">
              <label className="block">
                <span className="text-xs font-semibold text-ink-secondary">Trip title</span>
                <input
                  required
                  name="title"
                  value={form.title}
                  onChange={onChange}
                  placeholder="South Goa Slow Escape"
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-ink-secondary">Destination</span>
                <input
                  required
                  name="destination"
                  value={form.destination}
                  onChange={onChange}
                  placeholder="Goa, Manali, Rishikesh..."
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-ink-secondary">Description</span>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={onChange}
                  rows={3}
                  placeholder="Share the vibe, route highlights, and who would enjoy this trip."
                  className="mt-1.5 w-full rounded-[10px] border border-line bg-paper px-3.5 py-2.5 text-base font-medium text-ink outline-none transition placeholder:text-faint focus:border-alpine focus:bg-surface sm:text-sm"
                />
              </label>
            </div>

            <div className="border-t border-line-subtle pt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.09em] text-muted">
                Schedule & seats
              </p>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-ink-secondary">Start</span>
                  <input
                    required
                    type="datetime-local"
                    name="startDate"
                    value={form.startDate}
                    onChange={onChange}
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-ink-secondary">End</span>
                  <input
                    required
                    type="datetime-local"
                    name="endDate"
                    value={form.endDate}
                    onChange={onChange}
                    className={inputClass}
                  />
                </label>
              </div>
            </div>

            <div className="border-t border-line-subtle pt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.09em] text-muted">
                Vibe, budget & capacity
              </p>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-semibold text-ink-secondary">Vibe</span>
                  <select
                    name="category"
                    value={form.category}
                    onChange={onChange}
                    className={inputClass}
                  >
                    <option value="peaceful">Peaceful</option>
                    <option value="adventure">Adventure</option>
                    <option value="trek">Trek</option>
                    <option value="party">Party</option>
                    <option value="luxury">Luxury</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-ink-secondary">Style & budget</span>
                  <select
                    name="budget"
                    value={form.budget}
                    onChange={onChange}
                    className={inputClass}
                  >
                    <option value="low">Budget (₹500–1,200/day)</option>
                    <option value="medium">Comfort (₹1,200–3,000/day)</option>
                    <option value="high">Premium (₹3,000+/day)</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-ink-secondary">Max seats</span>
                  <input
                    required
                    type="number"
                    min="2"
                    max="50"
                    name="maxMembers"
                    value={form.maxMembers}
                    onChange={onChange}
                    className={`${inputClass} money`}
                  />
                </label>
              </div>
              {formatTripTotalEstimate(getBudgetRangeForTier(form.budget), form.startDate, form.endDate) && (
                <p className="money mt-3 rounded-lg bg-alpine-soft px-3 py-2 text-xs font-medium text-alpine">
                  Estimated {formatTripTotalEstimate(getBudgetRangeForTier(form.budget), form.startDate, form.endDate)} per person (excl. flights/trains).
                </p>
              )}
            </div>

            {!isEdit && (
              <>
            <div className="border-t border-line-subtle pt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.09em] text-muted">
                Group rules
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="flex h-11 cursor-pointer items-center justify-between rounded-[10px] border border-line bg-paper px-3.5 text-sm font-medium text-ink-secondary">
                  <span>Smoking</span>
                  <input
                    type="checkbox"
                    name="smokingAllowed"
                    checked={form.smokingAllowed}
                    onChange={onChange}
                    className="h-4 w-4 accent-alpine"
                  />
                </label>
                <label className="flex h-11 cursor-pointer items-center justify-between rounded-[10px] border border-line bg-paper px-3.5 text-sm font-medium text-ink-secondary">
                  <span>Drinking</span>
                  <input
                    type="checkbox"
                    name="drinkingAllowed"
                    checked={form.drinkingAllowed}
                    onChange={onChange}
                    className="h-4 w-4 accent-alpine"
                  />
                </label>
                <select
                  name="genderPreference"
                  value={form.genderPreference}
                  onChange={onChange}
                  className="h-11 rounded-[10px] border border-line bg-paper px-3 text-sm font-medium text-ink outline-none focus:border-alpine"
                >
                  <option value="any">Any group</option>
                  <option value="male">Male only</option>
                  <option value="female">Female only</option>
                </select>
              </div>
            </div>

            <div className="border-t border-line-subtle pt-4">
              <label className="block cursor-pointer rounded-xl border border-dashed border-line-strong bg-paper p-4 transition hover:bg-paper-sunk">
                <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <ImageUp size={17} className="text-alpine" />
                  Cover photo
                </span>
                <p className="mt-1 text-xs text-muted">
                  Optional — JPG or PNG up to 5MB.
                </p>
                <input
                  type="file"
                  name="coverImage"
                  accept="image/*"
                  onChange={onChange}
                  className="mt-3 block w-full text-xs text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-alpine file:px-3.5 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Cover preview"
                    className="mt-3 aspect-[16/9] w-full rounded-xl border border-line object-cover"
                  />
                )}
              </label>
            </div>
              </>
            )}
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-line bg-surface px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-[10px] border border-line-strong bg-surface px-5 text-sm font-semibold text-ink transition hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-11 rounded-[10px] bg-alpine px-6 text-sm font-semibold text-white transition hover:bg-alpine-hover disabled:opacity-60"
            >
              {saving
                ? isEdit
                  ? "Saving…"
                  : "Publishing…"
                : isEdit
                  ? "Save changes"
                  : "Publish trip"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateTripDrawer;
