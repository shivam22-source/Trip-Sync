import { motion } from "framer-motion";
import { MapPin, Users } from "lucide-react";
import { Link } from "react-router-dom";
import {
  formatDateRange,
  formatTripBudget,
  formatTripTotalEstimate,
  getMonogramTone,
} from "../utils/format";

function TripCard({ trip }) {
  const membersCount = trip.currentMembers?.length || 0;
  const maxMembers = trip.maxMembers || 0;
  const isOpen = trip.status !== "full" && membersCount < maxMembers;
  const adminName = trip.admin?.name || "Travel host";
  const initial = (trip.destination || trip.title || "T").trim().charAt(0).toUpperCase();
  const monoTone = getMonogramTone(trip.destination || trip.title || "");

  return (
    <motion.div
      whileHover={{ y: -4, rotateX: 1.5, rotateY: -1.5 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformPerspective: 900 }}
      className="h-full"
    >
    <Link
      to={`/trips/${trip._id}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-[border-color,box-shadow] duration-200 ease-out hover:border-line-strong hover:shadow-[var(--shadow-lift)]"
    >
      {/* Cover Image — fixed 4:3 ratio, zero loud gradient fallback */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-paper-sunk">
        {trip.coverImage ? (
          <img
            src={trip.coverImage}
            alt={trip.title}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className={`grid h-full w-full place-items-center ${monoTone}`}>
            <span className="font-display text-6xl font-medium opacity-75">
              {initial}
            </span>
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full border border-line bg-paper px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink">
          {trip.category || "Trip"}
        </span>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 font-display text-xl font-medium leading-[1.2] tracking-[-0.01em] text-ink">
            {trip.title}
          </h3>
          <span
            className={`mt-1 inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold ${
              isOpen ? "text-sage" : "text-muted"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isOpen ? "bg-online" : "bg-faint"
              }`}
            />
            {isOpen ? "Open" : "Full"}
          </span>
        </div>

        <p className="mt-1.5 flex items-center gap-1.5 truncate text-sm text-muted">
          <MapPin size={14} className="shrink-0" />
          <span className="truncate">{trip.destination}</span>
        </p>

        {/* Clean tabular metadata row (no double-nested grey boxes) */}
        <div className="mt-4 space-y-1 text-xs font-medium text-ink-secondary">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="money">{formatDateRange(trip.startDate, trip.endDate)}</span>
            <span className="text-line-strong">·</span>
            <span className="money font-semibold text-alpine">
              {formatTripBudget(trip.budgetPerDay)}
            </span>
          </div>
          {formatTripTotalEstimate(trip.budgetPerDay, trip.startDate, trip.endDate) && (
            <p className="money text-[11px] text-muted">
              {formatTripTotalEstimate(trip.budgetPerDay, trip.startDate, trip.endDate)} · excl. flights/trains
            </p>
          )}
        </div>

        {/* Footer anchored on one horizontal datum across row */}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line-subtle pt-3.5 mt-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="grid h-6 w-6 shrink-0 place-items-center overflow-hidden rounded-full bg-alpine-soft text-[11px] font-semibold text-alpine">
              {trip.admin?.profilePhoto ? (
                <img
                  src={trip.admin.profilePhoto}
                  alt={adminName}
                  className="h-full w-full object-cover"
                />
              ) : (
                adminName.charAt(0).toUpperCase()
              )}
            </span>
            <span className="truncate text-xs font-medium text-muted">
              {adminName}
            </span>
          </div>
          <span className="money inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-ink-secondary">
            <Users size={13} />
            {membersCount}/{maxMembers}
          </span>
        </div>
      </div>
    </Link>
    </motion.div>
  );
}

export default TripCard;
