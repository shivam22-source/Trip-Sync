import { useCallback, useEffect, useMemo, useState } from "react";
import { Compass, Plus, Search, X } from "lucide-react";
import CreateTripDrawer from "../components/CreateTripDrawer";
import TripCard from "../components/TripCard";
import { api } from "../services/api";

const initialTripForm = {
  title: "",
  destination: "",
  description: "",
  startDate: "",
  endDate: "",
  category: "peaceful",
  budget: "medium",
  maxMembers: 6,
  smokingAllowed: false,
  drinkingAllowed: false,
  genderPreference: "any",
  coverImage: null,
};

const initialFilters = {
  q: "",
  category: "all",
  budget: "all",
  genderPreference: "all",
  smokingAllowed: false,
  drinkingAllowed: false,
};

const vibeOptions = ["all", "peaceful", "adventure", "trek", "party", "luxury"];

function getBudgetRange(budget) {
  if (budget === "low") return { min: 100, max: 800 };
  if (budget === "high") return { min: 3000, max: 10000 };
  return { min: 800, max: 3000 };
}

function TripsPage() {
  const [trips, setTrips] = useState([]);
  const [filters, setFilters] = useState(initialFilters);
  const [form, setForm] = useState(initialTripForm);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerError, setDrawerError] = useState("");
  const [status, setStatus] = useState({
    loading: true,
    saving: false,
    error: "",
    success: "",
  });

  const loadTrips = useCallback(
    async (signal) => {
      setStatus((current) => ({ ...current, loading: true, error: "" }));

      try {
        const data = await api.getTrips({
          ...filters,
          smokingAllowed: filters.smokingAllowed ? "true" : "",
          drinkingAllowed: filters.drinkingAllowed ? "true" : "",
        });
        if (signal?.cancelled) return;
        setTrips(Array.isArray(data) ? data : []);
        setStatus((current) => ({ ...current, loading: false }));
      } catch (error) {
        if (signal?.cancelled) return;
        setStatus((current) => ({
          ...current,
          loading: false,
          error: error.message,
        }));
      }
    },
    [filters]
  );

  useEffect(() => {
    const signal = { cancelled: false };
    const timer = window.setTimeout(() => {
      loadTrips(signal);
    }, filters.q ? 300 : 0);

    return () => {
      signal.cancelled = true;
      window.clearTimeout(timer);
    };
  }, [loadTrips, filters.q]);

  const summary = useMemo(() => {
    const openCount = trips.filter(
      (trip) =>
        trip.status !== "full" &&
        (trip.currentMembers?.length || 0) < (trip.maxMembers || 0)
    ).length;
    const destinations = new Set(
      trips.map((trip) => trip.destination?.toLowerCase().trim()).filter(Boolean)
    ).size;
    return { total: trips.length, openCount, destinations };
  }, [trips]);

  const hasActiveFilters =
    Boolean(filters.q) ||
    filters.category !== "all" ||
    filters.budget !== "all" ||
    filters.genderPreference !== "all" ||
    filters.smokingAllowed ||
    filters.drinkingAllowed;

  function updateForm(event) {
    const { files, name, type, value, checked } = event.target;
    setDrawerError("");
    if (type === "file") {
      setForm((current) => ({ ...current, [name]: files?.[0] || null }));
    } else if (type === "checkbox") {
      setForm((current) => ({ ...current, [name]: checked }));
    } else {
      setForm((current) => ({ ...current, [name]: value }));
    }
  }

  async function handleCreateTrip(event) {
    event.preventDefault();
    if (
      form.startDate &&
      form.endDate &&
      new Date(form.endDate) < new Date(form.startDate)
    ) {
      setDrawerError("End date must be on or after the start date.");
      return;
    }

    setDrawerError("");
    setStatus((current) => ({ ...current, saving: true, error: "", success: "" }));

    try {
      const payload = new FormData();
      payload.append("title", form.title);
      payload.append("destination", form.destination);
      payload.append("description", form.description);
      payload.append("startDate", form.startDate);
      payload.append("endDate", form.endDate);
      payload.append("category", form.category);
      payload.append("budget", form.budget);
      payload.append("budgetPerDay", JSON.stringify(getBudgetRange(form.budget)));
      payload.append("maxMembers", String(form.maxMembers));
      payload.append(
        "filters",
        JSON.stringify({
          smokingAllowed: form.smokingAllowed,
          drinkingAllowed: form.drinkingAllowed,
          genderPreference: form.genderPreference,
        })
      );
      if (form.coverImage) payload.append("coverImage", form.coverImage);

      await api.createTrip(payload);
      setForm(initialTripForm);
      setDrawerOpen(false);
      setStatus((current) => ({
        ...current,
        saving: false,
        success: "Trip published successfully.",
      }));
      loadTrips();
    } catch (error) {
      setDrawerError(error.message);
      setStatus((current) => ({ ...current, saving: false }));
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Compact Editorial Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-sage">
            Explore
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium tracking-[-0.02em] text-ink sm:text-[2.5rem]">
            Where to next?
          </h1>
          <p className="money mt-2 text-sm text-muted">
            {status.loading
              ? "Loading open trips…"
              : `${summary.total} matching · ${summary.openCount} open to join · ${summary.destinations} destinations`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setDrawerError("");
            setDrawerOpen(true);
          }}
          className="inline-flex h-11 w-fit shrink-0 items-center gap-2 whitespace-nowrap rounded-[10px] bg-alpine px-5 text-sm font-semibold text-white transition hover:bg-alpine-hover"
        >
          <Plus size={17} />
          Create trip
        </button>
      </div>

      {/* Unified Sticky Filter Toolbar */}
      <section className="mt-6 rounded-2xl border border-line bg-surface p-3 sm:p-4">
        <div className="grid gap-3 md:grid-cols-[1.4fr_repeat(2,minmax(0,1fr))_auto]">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint"
            />
            <input
              value={filters.q}
              onChange={(e) => setFilters((c) => ({ ...c, q: e.target.value }))}
              placeholder="Search destination or trip…"
              aria-label="Search trips"
              className="h-10 w-full rounded-[10px] border border-line bg-paper pl-10 pr-3 text-sm font-medium text-ink outline-none transition placeholder:text-faint focus:border-alpine focus:bg-surface"
            />
          </div>

          <select
            value={filters.budget}
            onChange={(e) => setFilters((c) => ({ ...c, budget: e.target.value }))}
            aria-label="Budget filter"
            className="h-10 rounded-[10px] border border-line bg-paper px-3 text-sm font-medium text-ink outline-none focus:border-alpine"
          >
            <option value="all">Any budget</option>
            <option value="low">Low (₹100–800/day)</option>
            <option value="medium">Medium (₹800–3,000/day)</option>
            <option value="high">High (₹3,000+/day)</option>
          </select>

          <select
            value={filters.genderPreference}
            onChange={(e) =>
              setFilters((c) => ({ ...c, genderPreference: e.target.value }))
            }
            aria-label="Group preference filter"
            className="h-10 rounded-[10px] border border-line bg-paper px-3 text-sm font-medium text-ink outline-none focus:border-alpine"
          >
            <option value="all">Any group</option>
            <option value="any">Mixed open</option>
            <option value="male">Male only</option>
            <option value="female">Female only</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => setFilters(initialFilters)}
              className="inline-flex h-10 items-center justify-center gap-1 rounded-[10px] border border-line bg-paper px-3 text-xs font-semibold text-ink-secondary transition hover:bg-paper-sunk"
            >
              <X size={14} />
              Clear
            </button>
          )}
        </div>

        {/* Vibe Pills + Rule Toggles */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-3">
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {vibeOptions.map((vibe) => {
              const active = filters.category === vibe;
              return (
                <button
                  key={vibe}
                  type="button"
                  onClick={() => setFilters((c) => ({ ...c, category: vibe }))}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition ${
                    active
                      ? "bg-alpine text-white"
                      : "bg-paper-sunk text-ink-secondary hover:bg-alpine-soft hover:text-alpine"
                  }`}
                >
                  {vibe === "all" ? "All vibes" : vibe}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-ink-secondary">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1.5">
              <input
                type="checkbox"
                checked={filters.smokingAllowed}
                onChange={(e) =>
                  setFilters((c) => ({ ...c, smokingAllowed: e.target.checked }))
                }
                className="h-3.5 w-3.5 accent-alpine"
              />
              Smoking ok
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1.5">
              <input
                type="checkbox"
                checked={filters.drinkingAllowed}
                onChange={(e) =>
                  setFilters((c) => ({ ...c, drinkingAllowed: e.target.checked }))
                }
                className="h-3.5 w-3.5 accent-alpine"
              />
              Drinking ok
            </label>
          </div>
        </div>
      </section>

      {status.success && (
        <p className="mt-5 rounded-xl border border-sage-line bg-sage-soft px-4 py-3 text-sm font-medium text-sage">
          {status.success}
        </p>
      )}
      {status.error && (
        <p className="mt-5 rounded-xl border border-terracotta-line bg-terracotta-soft px-4 py-3 text-sm font-medium text-terracotta">
          {status.error}
        </p>
      )}

      {/* Full-Width Trip Card Grid */}
      <section className="mt-6">
        {status.loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="overflow-hidden rounded-2xl border border-line bg-surface"
              >
                <div className="aspect-[4/3] animate-pulse bg-paper-sunk" />
                <div className="space-y-3 p-5">
                  <div className="h-5 w-2/3 animate-pulse rounded bg-paper-sunk" />
                  <div className="h-4 w-1/3 animate-pulse rounded bg-paper-sunk" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-paper-sunk" />
                </div>
              </div>
            ))}
          </div>
        ) : trips.length ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {trips.map((trip) => (
              <TripCard key={trip._id} trip={trip} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-16 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-paper-sunk text-alpine">
              <Compass size={22} />
            </div>
            <h2 className="mt-4 font-display text-2xl font-medium text-ink">
              No matching trips yet
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
              Try loosening your filters, or start the first trip for your destination.
            </p>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-[10px] bg-alpine px-5 text-sm font-semibold text-white transition hover:bg-alpine-hover"
            >
              <Plus size={16} />
              Create trip
            </button>
          </div>
        )}
      </section>

      <CreateTripDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        form={form}
        onChange={updateForm}
        onSubmit={handleCreateTrip}
        saving={status.saving}
        error={drawerError}
      />
    </main>
  );
}

export default TripsPage;
