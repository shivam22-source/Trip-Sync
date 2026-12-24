import { Check, Pencil, RefreshCw, Sparkles, Utensils, X } from "lucide-react";
import { useMemo, useState } from "react";
import { api } from "../services/api";
import { formatINR } from "../utils/format";

function getTripDays(startDate, endDate) {
  if (!startDate || !endDate) return 3;
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diff = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
  if (!Number.isFinite(diff) || diff <= 0) return 3;
  return Math.min(14, Math.max(1, diff));
}

function getTripBudget(trip, days) {
  const dailyBudget = trip?.budgetPerDay?.max || trip?.budgetPerDay?.min || 1500;
  return Math.round(dailyBudget * days);
}

function TripAiPlanner({ trip, isAdmin, onPlanSaved }) {
  const days = useMemo(
    () => getTripDays(trip?.startDate, trip?.endDate),
    [trip?.endDate, trip?.startDate]
  );
  const [style, setStyle] = useState(trip?.category || "peaceful");
  const [plan, setPlan] = useState(trip?.aiItinerary?.plan || null);
  const [status, setStatus] = useState({ loading: false, error: "", success: "" });

  // Day-level edit state (manual polish without spending AI quota)
  const [editingDay, setEditingDay] = useState(null);
  const [editDraft, setEditDraft] = useState({
    title: "",
    activitiesText: "",
    foodText: "",
    estimatedDailyBudget: "",
  });

  // Day-level regenerate state + 1-line feedback
  const [regenDay, setRegenDay] = useState(null);
  const [regenFeedback, setRegenFeedback] = useState("");
  const [busyDay, setBusyDay] = useState(null);

  async function handleGeneratePlan() {
    setStatus({ loading: true, error: "", success: "" });

    try {
      const data = await api.generateTripPlan({
        tripId: trip._id,
        destination: trip.destination,
        days,
        budget: getTripBudget(trip, days),
        style,
      });

      setPlan(data.tripPlan);
      setEditingDay(null);
      setRegenDay(null);
      onPlanSaved?.(data.aiItinerary);
      setStatus({ loading: false, error: "", success: "Plan tailored to your group." });
    } catch (error) {
      setStatus({ loading: false, error: error.message, success: "" });
    }
  }

  function startEditDay(day) {
    setRegenDay(null);
    setEditingDay(day.day);
    setEditDraft({
      title: day.title || "",
      activitiesText: (day.activities || []).join("\n"),
      foodText: (day.foodSuggestions || []).join("\n"),
      estimatedDailyBudget: day.estimatedDailyBudget || "",
    });
    setStatus((c) => ({ ...c, error: "", success: "" }));
  }

  async function handleSaveDayEdit(dayNumber) {
    const title = editDraft.title.trim();
    const activities = editDraft.activitiesText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const foodSuggestions = editDraft.foodText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    if (!title) {
      setStatus((c) => ({ ...c, error: "Day title cannot be empty." }));
      return;
    }

    setBusyDay(dayNumber);
    setStatus((c) => ({ ...c, error: "", success: "" }));
    try {
      const data = await api.updateItineraryDay(trip._id, {
        day: Number(dayNumber),
        title,
        activities,
        foodSuggestions,
        estimatedDailyBudget: editDraft.estimatedDailyBudget.trim(),
      });
      setPlan(data.aiItinerary.plan);
      onPlanSaved?.(data.aiItinerary);
      setEditingDay(null);
      setStatus({ loading: false, error: "", success: `Day ${dayNumber} saved.` });
    } catch (error) {
      setStatus((c) => ({ ...c, error: error.message }));
    } finally {
      setBusyDay(null);
    }
  }

  async function handleRegenerateDay(dayNumber) {
    setBusyDay(dayNumber);
    setStatus((c) => ({ ...c, error: "", success: "" }));
    try {
      const data = await api.regenerateItineraryDay({
        tripId: trip._id,
        day: Number(dayNumber),
        feedback: regenFeedback.trim(),
      });
      setPlan(data.aiItinerary.plan);
      onPlanSaved?.(data.aiItinerary);
      setRegenDay(null);
      setRegenFeedback("");
      setStatus({ loading: false, error: "", success: `Day ${dayNumber} updated.` });
    } catch (error) {
      setStatus((c) => ({ ...c, error: error.message }));
    } finally {
      setBusyDay(null);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-sage">
            Shared trip plan
          </p>
          <h2 className="mt-1 font-display text-2xl font-medium text-ink">
            {plan?.tripName || `${trip.destination} travel plan`}
          </h2>
          <p className="money mt-1.5 text-xs font-medium text-muted">
            {days} days · Est. {plan?.estimatedBudget || formatINR(getTripBudget(trip, days))}
            {plan?.bestTimeToVisit ? ` · Best time: ${plan.bestTimeToVisit}` : ""}
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={style}
              onChange={(event) => setStyle(event.target.value)}
              aria-label="Trip style"
              className="h-10 rounded-[10px] border border-line bg-paper px-3 text-sm font-medium capitalize text-ink outline-none focus:border-alpine"
            >
              <option value="peaceful">Peaceful</option>
              <option value="adventure">Adventure</option>
              <option value="trek">Trek</option>
              <option value="party">Party</option>
              <option value="luxury">Luxury</option>
              <option value="budget">Budget</option>
              <option value="family">Family</option>
            </select>
            <button
              type="button"
              onClick={handleGeneratePlan}
              disabled={status.loading}
              className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-alpine px-4 text-sm font-semibold text-white transition hover:bg-alpine-hover disabled:opacity-60"
            >
              <Sparkles size={15} />
              {status.loading
                ? "Generating…"
                : plan
                  ? "Regenerate all"
                  : "Generate plan"}
            </button>
          </div>
        )}
      </div>

      {status.error && (
        <p className="mx-5 mt-5 rounded-xl border border-terracotta-line bg-terracotta-soft px-3.5 py-2.5 text-sm font-medium text-terracotta sm:mx-6">
          {status.error}
        </p>
      )}
      {status.success && (
        <p className="mx-5 mt-5 rounded-xl border border-sage-line bg-sage-soft px-3.5 py-2.5 text-sm font-medium text-sage sm:mx-6">
          {status.success}
        </p>
      )}

      {plan ? (
        <div className="p-5 sm:p-6">
          <div className="relative space-y-6 before:absolute before:bottom-3 before:left-[18px] before:top-3 before:w-px before:bg-line">
            {(plan.days || []).map((day) => {
              const isEditing = editingDay === day.day;
              const isRegenerating = regenDay === day.day;
              const isBusy = busyDay === day.day;

              return (
                <div key={day.day} className="relative flex gap-4 sm:gap-5">
                  <span className="money relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-alpine-line bg-alpine-soft text-xs font-semibold text-alpine">
                    D{day.day}
                  </span>

                  <div className="min-w-0 flex-1 rounded-xl border border-line bg-paper p-4 sm:p-5">
                    {isEditing ? (
                      <div className="space-y-3">
                        <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
                          <label className="block">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                              Day title
                            </span>
                            <input
                              value={editDraft.title}
                              onChange={(e) =>
                                setEditDraft((d) => ({ ...d, title: e.target.value }))
                              }
                              className="mt-1 h-10 w-full rounded-[10px] border border-line bg-surface px-3 text-sm font-medium text-ink outline-none focus:border-alpine"
                            />
                          </label>
                          <label className="block">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                              Est. budget
                            </span>
                            <input
                              value={editDraft.estimatedDailyBudget}
                              onChange={(e) =>
                                setEditDraft((d) => ({
                                  ...d,
                                  estimatedDailyBudget: e.target.value,
                                }))
                              }
                              placeholder="₹1,500"
                              className="money mt-1 h-10 w-full rounded-[10px] border border-line bg-surface px-3 text-sm font-medium text-ink outline-none focus:border-alpine"
                            />
                          </label>
                        </div>

                        <div className="grid gap-3 md:grid-cols-2">
                          <label className="block">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                              Activities (one per line)
                            </span>
                            <textarea
                              rows={4}
                              value={editDraft.activitiesText}
                              onChange={(e) =>
                                setEditDraft((d) => ({
                                  ...d,
                                  activitiesText: e.target.value,
                                }))
                              }
                              className="mt-1 w-full rounded-[10px] border border-line bg-surface p-3 text-sm text-ink outline-none focus:border-alpine"
                            />
                          </label>
                          <label className="block">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                              Food suggestions (one per line)
                            </span>
                            <textarea
                              rows={4}
                              value={editDraft.foodText}
                              onChange={(e) =>
                                setEditDraft((d) => ({
                                  ...d,
                                  foodText: e.target.value,
                                }))
                              }
                              className="mt-1 w-full rounded-[10px] border border-line bg-surface p-3 text-sm text-ink outline-none focus:border-alpine"
                            />
                          </label>
                        </div>

                        <div className="flex justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setEditingDay(null)}
                            className="inline-flex h-9 items-center gap-1 rounded-[10px] border border-line-strong bg-surface px-3 text-xs font-semibold text-ink-secondary"
                          >
                            <X size={13} />
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSaveDayEdit(day.day)}
                            className="inline-flex h-9 items-center gap-1 rounded-[10px] bg-alpine px-4 text-xs font-semibold text-white disabled:opacity-60"
                          >
                            <Check size={13} />
                            {isBusy ? "Saving…" : "Save day"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <h3 className="font-display text-xl font-medium text-ink">
                              {day.title}
                            </h3>
                            {day.estimatedDailyBudget && (
                              <span className="money rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-semibold text-alpine">
                                {day.estimatedDailyBudget}
                              </span>
                            )}
                          </div>

                          {isAdmin && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => startEditDay(day)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-ink-secondary transition hover:border-line-strong hover:text-ink"
                              >
                                <Pencil size={12} />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingDay(null);
                                  setRegenDay(isRegenerating ? null : day.day);
                                  setRegenFeedback("");
                                }}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-alpine transition hover:bg-alpine-soft"
                              >
                                <RefreshCw size={12} />
                                Swap
                              </button>
                            </div>
                          )}
                        </div>

                        {isRegenerating && (
                          <div className="mt-3 flex flex-col gap-2 rounded-xl border border-alpine-line bg-alpine-soft/45 p-3 sm:flex-row">
                            <input
                              value={regenFeedback}
                              onChange={(e) => setRegenFeedback(e.target.value)}
                              maxLength={300}
                              placeholder="What should change? (e.g. cheaper, add cafes, skip trek)"
                              className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink outline-none focus:border-alpine"
                            />
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRegenerateDay(day.day)}
                              className="h-9 shrink-0 rounded-lg bg-alpine px-3.5 text-xs font-semibold text-white transition hover:bg-alpine-hover disabled:opacity-60"
                            >
                              {isBusy ? "Updating…" : `Update Day ${day.day}`}
                            </button>
                          </div>
                        )}

                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-muted">
                              Activities
                            </p>
                            <ul className="mt-2 space-y-1.5 text-sm leading-6 text-ink-secondary">
                              {(day.activities || []).map((activity, idx) => (
                                <li key={`${day.day}-act-${idx}`} className="flex gap-2">
                                  <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-sage" />
                                  <span>{activity}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div>
                            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-muted">
                              <Utensils size={12} />
                              Food suggestions
                            </p>
                            <ul className="mt-2 space-y-1.5 text-sm leading-6 text-ink-secondary">
                              {(day.foodSuggestions || []).map((food, idx) => (
                                <li key={`${day.day}-food-${idx}`} className="flex gap-2">
                                  <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-faint" />
                                  <span>{food}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {plan.tips?.length ? (
            <div className="mt-6 rounded-r-xl border-l-2 border-alpine bg-paper-sunk px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.09em] text-alpine">
                Local tips
              </p>
              <ul className="mt-2 space-y-1.5 text-sm text-ink-secondary">
                {plan.tips.map((tip, idx) => (
                  <li key={`tip-${idx}`}>• {tip}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="px-6 py-12 text-center text-sm text-muted">
          {isAdmin
            ? "Pick a style and click Generate plan — it adapts to everyone’s saved travel profiles."
            : "The trip host hasn’t generated a plan yet."}
        </div>
      )}
    </section>
  );
}

export default TripAiPlanner;
