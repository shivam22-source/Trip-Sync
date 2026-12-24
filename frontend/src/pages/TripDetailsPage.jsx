import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Lock,
  MapPin,
  MessageSquare,
  Pencil,
  ReceiptIndianRupee,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import CreateTripDrawer from "../components/CreateTripDrawer";
import ExpenseDashboard from "../components/expenses/ExpenseDashboard";
import TripAiPlanner from "../components/TripAiPlanner";
import TripChat from "../components/TripChat";
import { api, getStoredUser, getToken } from "../services/api";
import {
  formatDateRange,
  formatTripBudget,
  formatTripTotalEstimate,
  getMonogramTone,
} from "../utils/format";

function AiCompatibilityCard({ compatibility }) {
  if (!compatibility) return null;

  const score = Math.max(0, Math.min(100, Number(compatibility.score) || 0));
  const barTone =
    score >= 75 ? "bg-sage" : score >= 50 ? "bg-ochre" : "bg-terracotta";
  const textTone =
    score >= 75
      ? "text-sage"
      : score >= 50
        ? "text-ochre"
        : "text-terracotta";

  return (
    <div className="mt-4 rounded-xl border border-line bg-surface p-3.5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-muted">
          Compatibility match
        </p>
        <span className={`money text-sm font-semibold ${textTone}`}>
          {score}% · {compatibility.label || "medium"}
        </span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-paper-sunk">
        <div
          className={`h-full rounded-full transition-all ${barTone}`}
          style={{ width: `${score}%` }}
        />
      </div>
      {compatibility.reason && (
        <p className="mt-2 max-w-[60ch] text-xs leading-5 text-muted">
          {compatibility.reason}
        </p>
      )}
    </div>
  );
}

function getPersonTags(person) {
  const tags = [];
  if (person.occupation) tags.push(person.occupation);
  if (person.languages) tags.push(person.languages);
  if (person.preferences?.vibe) tags.push(person.preferences.vibe);
  if (person.travelProfile?.travelStyle) tags.push(person.travelProfile.travelStyle);
  if (person.travelProfile?.groupRole) tags.push(person.travelProfile.groupRole);
  if (person.preferences?.budget) tags.push(`${person.preferences.budget} budget`);
  return tags;
}

function ProfileSummary({ person }) {
  if (!person) return null;

  const locationDetails = [person.age, person.gender, person.city]
    .filter(Boolean)
    .join(" · ");
  const tags = getPersonTags(person);
  const travelProfile = person.travelProfile || {};

  return (
    <div className="min-w-0">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-alpine-soft text-sm font-semibold text-alpine">
          {person.profilePhoto ? (
            <img
              src={person.profilePhoto}
              alt={person.name || "Traveler"}
              className="h-full w-full object-cover"
            />
          ) : (
            (person.name || "T").charAt(0).toUpperCase()
          )}
        </span>
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-medium text-ink">
            {person.name || "Traveler"}
          </p>
          <p className="truncate text-xs text-muted">
            {locationDetails || person.email}
          </p>
        </div>
      </div>

      {person.bio && (
        <p className="mt-3 max-w-[60ch] text-sm leading-6 text-ink-secondary">
          {person.bio}
        </p>
      )}

      {tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tags.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="rounded-full bg-paper-sunk px-2.5 py-1 text-xs font-medium capitalize text-ink-secondary"
            >
              {item}
            </span>
          ))}
        </div>
      )}

      {(travelProfile.whyTravel || travelProfile.boundaries) && (
        <div className="mt-3 space-y-1 text-xs leading-5 text-muted">
          {travelProfile.whyTravel && (
            <p>
              <span className="font-semibold text-ink-secondary">Why travel: </span>
              {travelProfile.whyTravel}
            </p>
          )}
          {travelProfile.boundaries && (
            <p>
              <span className="font-semibold text-ink-secondary">Comfort notes: </span>
              {travelProfile.boundaries}
            </p>
          )}
        </div>
      )}

      <AiCompatibilityCard compatibility={person.aiCompatibility} />
    </div>
  );
}

function LockedPanel({ title, description }) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-6 py-12 text-center">
      <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-paper-sunk text-alpine">
        <Lock size={18} />
      </div>
      <h2 className="mt-4 font-display text-2xl font-medium text-ink">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
        {description}
      </p>
    </div>
  );
}

const TAB_ITEMS = [
  { id: "overview", label: "Overview", Icon: Calendar },
  { id: "itinerary", label: "Itinerary", Icon: Sparkles },
  { id: "chat", label: "Chat", Icon: MessageSquare },
  { id: "expenses", label: "Expenses", Icon: ReceiptIndianRupee },
  { id: "people", label: "People", Icon: Users },
];

function TripDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = TAB_ITEMS.some((t) => t.id === searchParams.get("tab"))
    ? searchParams.get("tab")
    : "overview";

  const user = getStoredUser();
  const isLoggedIn = Boolean(getToken());
  const [trip, setTrip] = useState(null);
  const [requests, setRequests] = useState([]);
  const [editOpen, setEditOpen] = useState(false);
  const [editError, setEditError] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [editForm, setEditForm] = useState({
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
  });
  const [status, setStatus] = useState({
    loading: true,
    action: "",
    error: "",
    success: "",
    requestsError: "",
  });

  const isAdmin = useMemo(() => {
    if (!trip || !user?._id) return false;
    const adminId = trip.admin?._id || trip.admin;
    return adminId ? user._id === adminId : false;
  }, [trip, user?._id]);

  const hasTripMemberAccess =
    isAdmin || trip?.viewerRequestStatus === "accepted";
  const canChat = hasTripMemberAccess;

  const loadTrip = useCallback(async () => {
    setStatus((current) => ({ ...current, loading: true, error: "" }));

    try {
      const data = await api.getTrip(id);
      setTrip(data);
      setStatus((current) => ({ ...current, loading: false }));
    } catch (error) {
      setStatus((current) => ({
        ...current,
        loading: false,
        error: error.message,
      }));
    }
  }, [id]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const data = await api.getPendingRequests(id);
      setRequests(data.requests || []);
    } catch (error) {
      setStatus((current) => ({ ...current, requestsError: error.message }));
    }
  }, [id, isAdmin]);

  useEffect(() => {
    loadTrip();
  }, [loadTrip]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  function setTab(tabId) {
    setSearchParams({ tab: tabId }, { replace: true });
  }

  async function runAction(action, successMessage, actionName = "working") {
    setStatus((current) => ({
      ...current,
      action: actionName,
      error: "",
      success: "",
    }));

    try {
      await action();
      await loadTrip();
      await loadAdminData();
      setStatus((current) => ({
        ...current,
        action: "",
        success: successMessage,
      }));
    } catch (error) {
      setStatus((current) => ({
        ...current,
        action: "",
        error: error.message,
      }));
    }
  }

  function toDatetimeLocal(value) {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    const offsetMs = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
  }

  function openEditTrip() {
    if (!trip) return;
    setEditForm({
      title: trip.title || "",
      destination: trip.destination || "",
      description: trip.description || "",
      startDate: toDatetimeLocal(trip.startDate),
      endDate: toDatetimeLocal(trip.endDate),
      category: trip.category || "peaceful",
      budget: trip.budget || "medium",
      maxMembers: trip.maxMembers || 6,
      smokingAllowed: Boolean(trip.filters?.smokingAllowed),
      drinkingAllowed: Boolean(trip.filters?.drinkingAllowed),
      genderPreference: trip.filters?.genderPreference || "any",
      coverImage: null,
    });
    setEditError("");
    setEditOpen(true);
  }

  function handleEditFormChange(event) {
    const { name, value, type, checked } = event.target;
    setEditError("");
    setEditForm((c) => ({ ...c, [name]: type === "checkbox" ? checked : value }));
  }

  async function handleSaveTripEdit(event) {
    event.preventDefault();
    if (
      editForm.startDate &&
      editForm.endDate &&
      new Date(editForm.endDate) < new Date(editForm.startDate)
    ) {
      setEditError("End date must be on or after the start date.");
      return;
    }

    setEditSaving(true);
    setEditError("");
    try {
      const data = await api.updateTrip(id, {
        title: editForm.title.trim(),
        destination: editForm.destination.trim(),
        description: editForm.description.trim(),
        startDate: editForm.startDate,
        endDate: editForm.endDate,
        category: editForm.category,
        budget: editForm.budget,
        maxMembers: Number(editForm.maxMembers),
      });
      setTrip((current) => ({ ...current, ...data.trip }));
      setEditOpen(false);
      setStatus((c) => ({ ...c, success: "Trip updated. Reminders rescheduled if dates changed." }));
    } catch (error) {
      setEditError(error.message);
    } finally {
      setEditSaving(false);
    }
  }

  async function handleDeleteTrip() {
    if (!window.confirm("Are you sure you want to permanently delete this trip?")) {
      return;
    }
    setStatus((current) => ({ ...current, action: "delete", error: "" }));

    try {
      await api.deleteTrip(id);
      navigate("/trips");
    } catch (error) {
      setStatus((current) => ({
        ...current,
        action: "",
        error: error.message,
      }));
    }
  }

  if (status.loading && !trip) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-[420px] animate-pulse rounded-2xl border border-line bg-paper-sunk" />
      </main>
    );
  }

  if (status.error && !trip) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-medium text-ink">
          Trip not available
        </h1>
        <p className="mt-2 text-sm text-muted">{status.error}</p>
        <Link
          to="/trips"
          className="mt-6 inline-flex h-11 items-center rounded-[10px] bg-alpine px-5 text-sm font-semibold text-white"
        >
          Back to trips
        </Link>
      </main>
    );
  }

  const initial = (trip.destination || trip.title || "T").charAt(0).toUpperCase();
  const monoTone = getMonogramTone(trip.destination || trip.title || "");
  const membersCount = trip.currentMembers?.length || 0;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <Link
        to="/trips"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-ink"
      >
        <ArrowLeft size={16} />
        All trips
      </Link>

      {/* Editorial Trip Cover Banner */}
      <section className="mt-4 overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="relative aspect-[16/9] max-h-[340px] w-full overflow-hidden lg:aspect-[21/9]">
          {trip.coverImage ? (
            <img
              src={trip.coverImage}
              alt={trip.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className={`grid h-full w-full place-items-center ${monoTone}`}>
              <span className="font-display text-7xl font-medium opacity-70">
                {initial}
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#16241E]/70 via-[#16241E]/15 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-5 text-white sm:flex-row sm:items-end sm:justify-between sm:p-7">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-paper/95 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink">
                  {trip.category || "Trip"}
                </span>
                <span className="rounded-full bg-alpine px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-white">
                  {trip.status}
                </span>
              </div>
              <h1 className="mt-2 font-display text-3xl font-medium leading-[1.1] tracking-[-0.02em] sm:text-4xl">
                {trip.title}
              </h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/90">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={14} />
                  {trip.destination}
                </span>
                <span>·</span>
                <span className="money">
                  {formatDateRange(trip.startDate, trip.endDate)}
                </span>
                <span>·</span>
                <span className="money">
                  {membersCount}/{trip.maxMembers} seats
                </span>
              </p>
            </div>

            <div className="flex shrink-0 gap-2">
              {!isLoggedIn ? (
                <Link
                  to="/login"
                  className="inline-flex h-10 items-center rounded-[10px] bg-surface px-4 text-sm font-semibold text-ink"
                >
                  Sign in to join
                </Link>
              ) : !isAdmin ? (
                trip.viewerRequestStatus === "pending" ? (
                  <span className="inline-flex h-10 items-center rounded-[10px] border border-ochre-line bg-ochre-soft px-4 text-sm font-semibold text-ochre">
                    Request pending
                  </span>
                ) : trip.viewerRequestStatus === "accepted" ? (
                  <span className="inline-flex h-10 items-center rounded-[10px] border border-sage-line bg-sage-soft px-4 text-sm font-semibold text-sage">
                    Joined crew
                  </span>
                ) : trip.viewerRequestStatus === "rejected" ? (
                  <span className="inline-flex h-10 items-center rounded-[10px] border border-terracotta-line bg-terracotta-soft px-4 text-sm font-semibold text-terracotta">
                    Request declined
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        () => api.joinTrip(id),
                        "Join request sent.",
                        "join"
                      )
                    }
                    disabled={Boolean(status.action)}
                    className="h-10 rounded-[10px] bg-surface px-5 text-sm font-semibold text-ink transition hover:bg-paper-sunk disabled:opacity-60"
                  >
                    {status.action === "join" ? "Sending…" : "Request to join"}
                  </button>
                )
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={openEditTrip}
                    disabled={Boolean(status.action)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-paper-sunk disabled:opacity-60"
                  >
                    <Pencil size={14} />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteTrip}
                    disabled={Boolean(status.action)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-white/30 bg-[#16241E]/60 px-4 text-sm font-semibold text-white transition hover:bg-terracotta"
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {status.error && (
        <p className="mt-4 rounded-xl border border-terracotta-line bg-terracotta-soft px-4 py-3 text-sm font-medium text-terracotta">
          {status.error}
        </p>
      )}
      {status.success && (
        <p className="mt-4 rounded-xl border border-sage-line bg-sage-soft px-4 py-3 text-sm font-medium text-sage">
          {status.success}
        </p>
      )}

      {/* Sticky Underline Workspace Tabs */}
      <nav
        aria-label="Trip sections"
        className="sticky top-16 z-30 mt-6 flex gap-1 overflow-x-auto border-b border-line bg-paper pt-1"
      >
        {TAB_ITEMS.map(({ id: tabId, label, Icon }) => {
          const isActive = activeTab === tabId;
          const badgeCount =
            tabId === "people" && isAdmin && requests.length > 0
              ? requests.length
              : 0;

          return (
            <button
              key={tabId}
              type="button"
              onClick={() => setTab(tabId)}
              className={`relative flex shrink-0 items-center gap-2 px-4 py-3 text-sm font-semibold transition-colors ${
                isActive ? "text-ink" : "text-muted hover:text-ink"
              } ${
                isActive
                  ? "after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-alpine"
                  : ""
              }`}
            >
              <Icon size={16} strokeWidth={1.8} />
              {label}
              {badgeCount > 0 && (
                <span className="money rounded-full bg-terracotta px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Tab Body */}
      <div key={activeTab} className="animate-rise mt-6">
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 lg:col-span-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-sage">
                About this trip
              </p>
              <h2 className="mt-1 font-display text-2xl font-medium text-ink">
                Trip overview
              </h2>
              <p className="mt-3 max-w-[65ch] text-sm leading-7 text-ink-secondary">
                {trip.description || "No description added yet."}
              </p>

              <div className="mt-6 grid grid-cols-1 divide-y divide-line border-y border-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                <div className="py-3.5 sm:pr-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Schedule
                  </p>
                  <p className="money mt-1 text-sm font-semibold text-ink">
                    {formatDateRange(trip.startDate, trip.endDate)}
                  </p>
                </div>
                <div className="py-3.5 sm:px-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Budget (excl. travel)
                  </p>
                  <p className="money mt-1 text-sm font-semibold text-alpine">
                    {formatTripBudget(trip.budgetPerDay)}
                  </p>
                  {formatTripTotalEstimate(trip.budgetPerDay, trip.startDate, trip.endDate) && (
                    <p className="money mt-0.5 text-[11px] text-muted">
                      {formatTripTotalEstimate(trip.budgetPerDay, trip.startDate, trip.endDate)}
                    </p>
                  )}
                </div>
                <div className="py-3.5 sm:pl-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Seats filled
                  </p>
                  <p className="money mt-1 text-sm font-semibold text-ink">
                    {membersCount} of {trip.maxMembers}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <span className="rounded-full bg-paper-sunk px-3 py-1 text-xs font-medium text-ink-secondary">
                  {trip.filters?.smokingAllowed ? "Smoking allowed" : "No smoking"}
                </span>
                <span className="rounded-full bg-paper-sunk px-3 py-1 text-xs font-medium text-ink-secondary">
                  {trip.filters?.drinkingAllowed ? "Drinking allowed" : "No drinking"}
                </span>
                <span className="rounded-full bg-paper-sunk px-3 py-1 text-xs font-medium capitalize text-ink-secondary">
                  {trip.filters?.genderPreference || "any"} group
                </span>
              </div>
            </section>

            <aside className="space-y-4 lg:col-span-4">
              <div className="rounded-2xl border border-line bg-surface p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-muted">
                  Trip host
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center overflow-hidden rounded-full bg-alpine-soft text-sm font-semibold text-alpine">
                    {trip.admin?.profilePhoto ? (
                      <img
                        src={trip.admin.profilePhoto}
                        alt={trip.admin?.name || "Host"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (trip.admin?.name || "T").charAt(0).toUpperCase()
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-medium text-ink">
                      {trip.admin?.name || "Trip admin"}
                    </p>
                    {trip.admin?.email && (
                      <p className="truncate text-xs text-muted">
                        {trip.admin.email}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {hasTripMemberAccess && (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTab("chat")}
                    className="rounded-2xl border border-line bg-surface p-4 text-left transition hover:border-line-strong"
                  >
                    <MessageSquare size={18} className="text-alpine" />
                    <p className="mt-2 text-sm font-semibold text-ink">Open chat</p>
                    <p className="text-xs text-muted">Group & DMs</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("expenses")}
                    className="rounded-2xl border border-line bg-surface p-4 text-left transition hover:border-line-strong"
                  >
                    <ReceiptIndianRupee size={18} className="text-alpine" />
                    <p className="mt-2 text-sm font-semibold text-ink">Split bills</p>
                    <p className="text-xs text-muted">₹ ledger</p>
                  </button>
                </div>
              )}
            </aside>
          </div>
        )}

        {activeTab === "itinerary" &&
          (hasTripMemberAccess ? (
            <TripAiPlanner
              key={trip._id}
              trip={trip}
              isAdmin={isAdmin}
              onPlanSaved={(aiItinerary) =>
                setTrip((current) => ({ ...current, aiItinerary }))
              }
            />
          ) : (
            <LockedPanel
              title="Itinerary unlocks after acceptance"
              description="Once the trip admin approves your request, you can view the full shared day-by-day plan."
            />
          ))}

        {activeTab === "chat" && (
          <TripChat tripId={id} canChat={canChat} />
        )}

        {activeTab === "expenses" &&
          (hasTripMemberAccess ? (
            <ExpenseDashboard
              tripId={id}
              initialMembers={trip.currentMembers}
              isAdmin={isAdmin}
            />
          ) : (
            <LockedPanel
              title="Expenses unlock after acceptance"
              description="Join the crew to log expenses, scan receipts, and see who owes whom."
            />
          ))}

        {activeTab === "people" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-medium text-ink">
                  Pending requests
                </h2>
                {isAdmin && requests.length > 0 && (
                  <span className="money rounded-full bg-ochre-soft px-2.5 py-0.5 text-xs font-semibold text-ochre">
                    {requests.length} pending
                  </span>
                )}
              </div>

              {!isAdmin ? (
                <p className="mt-3 text-sm text-muted">
                  Only the trip admin can review pending join requests.
                </p>
              ) : status.requestsError ? (
                <p className="mt-3 text-sm font-medium text-terracotta">
                  {status.requestsError}
                </p>
              ) : requests.length ? (
                <div className="mt-5 space-y-4">
                  {requests.map((request) => (
                    <div
                      key={request._id}
                      className="rounded-xl border border-line bg-paper p-4"
                    >
                      <ProfileSummary person={request.userId} />
                      <div className="mt-4 flex gap-2">
                        <button
                          type="button"
                          disabled={Boolean(status.action)}
                          onClick={() =>
                            runAction(
                              () => api.acceptRequest(id, request._id),
                              "Request accepted.",
                              "accept"
                            )
                          }
                          className="h-9 rounded-[10px] bg-sage px-4 text-xs font-semibold text-white transition hover:bg-alpine-hover disabled:opacity-60"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(status.action)}
                          onClick={() =>
                            runAction(
                              () => api.rejectRequest(id, request._id),
                              "Request declined.",
                              "reject"
                            )
                          }
                          className="h-9 rounded-[10px] border border-line-strong bg-surface px-4 text-xs font-semibold text-ink-secondary transition hover:bg-surface-hover disabled:opacity-60"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-muted">
                  No pending requests right now.
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
              <h2 className="font-display text-2xl font-medium text-ink">
                Crew members
              </h2>
              {!hasTripMemberAccess ? (
                <p className="mt-3 text-sm text-muted">
                  Member profiles unlock once the admin accepts your join request.
                </p>
              ) : trip.currentMembers?.length ? (
                <div className="mt-5 space-y-4">
                  {trip.currentMembers.map((member) => (
                    <div
                      key={member._id}
                      className="rounded-xl border border-line bg-paper p-4"
                    >
                      <ProfileSummary person={member} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-muted">No members yet.</p>
              )}
            </section>
          </div>
        )}
      </div>

      <CreateTripDrawer
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        form={editForm}
        onChange={handleEditFormChange}
        onSubmit={handleSaveTripEdit}
        saving={editSaving}
        error={editError}
        mode="edit"
      />
    </main>
  );
}

export default TripDetailsPage;
