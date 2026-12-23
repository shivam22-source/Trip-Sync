import { Bell } from "lucide-react";
import NotificationItem from "./NotificationItem";

function NotificationSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {[1, 2, 3].map((item) => (
        <div key={item} className="flex gap-3">
          <div className="h-10 w-10 animate-pulse rounded-full bg-paper-sunk" />
          <div className="flex-1 space-y-2 py-1">
            <div className="h-3 w-1/3 animate-pulse rounded bg-paper-sunk" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-paper-sunk" />
          </div>
        </div>
      ))}
    </div>
  );
}

function NotificationDropdown({
  actionId,
  error,
  loading,
  notifications,
  onRespond,
}) {
  return (
    <div className="animate-rise fixed left-4 right-4 top-20 z-50 overflow-hidden rounded-2xl bg-surface shadow-[var(--shadow-popover)] sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-96">
      <div className="border-b border-line bg-surface px-5 py-4">
        <p className="font-display text-lg font-medium text-ink">Notifications</p>
        <p className="mt-0.5 text-xs text-muted">
          Trip requests, expenses, and settlements
        </p>
      </div>

      {error && (
        <p className="m-4 rounded-xl border border-terracotta-line bg-terracotta-soft p-3 text-xs font-semibold text-terracotta">
          {error}
        </p>
      )}

      {loading ? (
        <NotificationSkeleton />
      ) : notifications.length ? (
        <div className="max-h-[26rem] overflow-y-auto divide-y divide-line-subtle">
          {notifications.map((notification) => (
            <NotificationItem
              key={notification._id}
              notification={notification}
              actionId={actionId}
              onRespond={onRespond}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center px-6 py-10 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-paper-sunk text-muted">
            <Bell size={20} strokeWidth={1.7} />
          </div>
          <p className="mt-4 text-sm font-semibold text-ink">
            All caught up
          </p>
          <p className="mt-1 text-xs text-muted">
            New trip activity will show up here.
          </p>
        </div>
      )}
    </div>
  );
}

export default NotificationDropdown;
