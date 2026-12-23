import { Sparkles, Utensils } from "lucide-react";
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
  const [status, setStatus] = useState({ loading: false, error: "" });

  async function handleGeneratePlan() {
    setStatus({ loading: true, error: "" });

    try {
      const data = await api.generateTripPlan({
        tripId: trip._id,
        destination: trip.destination,
        days,
        budget: getTripBudget(trip, days),
        style,
      });

      setPlan(data.tripPlan);
      onPlanSaved?.(data.aiItinerary);
      setStatus({ loading: false, error: "" });
    } catch (error) {
      setStatus({ loading: false, error: error.message });
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-sage">
            Shared itinerary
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
              aria-label="Itinerary style"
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
                  ? "Regenerate"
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

      {plan ? (
        <div className="p-5 sm:p-6">
          {/* Vertical Day-by-Day Timeline */}
          <div className="relative space-y-6 before:absolute before:bottom-3 before:left-[18px] before:top-3 before:w-px before:bg-line">
            {(plan.days || []).map((day) => (
              <div key={day.day} className="relative flex gap-4 sm:gap-5">
                <span className="money relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-alpine-line bg-alpine-soft text-xs font-semibold text-alpine">
                  D{day.day}
                </span>

                <div className="min-w-0 flex-1 rounded-xl border border-line bg-paper p-4 sm:p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-xl font-medium text-ink">
                      {day.title}
                    </h3>
                    {day.estimatedDailyBudget && (
                      <span className="money rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-alpine border border-line">
                        {day.estimatedDailyBudget}
                      </span>
                    )}
                  </div>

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
                </div>
              </div>
            ))}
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
            ? "Pick a travel style and click Generate plan to create a day-by-day itinerary."
            : "The trip admin hasn’t generated an itinerary yet."}
        </div>
      )}
    </section>
  );
}

export default TripAiPlanner;
