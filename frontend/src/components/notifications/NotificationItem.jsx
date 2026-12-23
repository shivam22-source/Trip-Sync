function getInitial(name = "T") {
  return name.trim().charAt(0).toUpperCase() || "T";
}

function getRelativeTime(date) {
  const diffMs = Date.now() - new Date(date).getTime();
  const diffMinutes = Math.max(Math.floor(diffMs / 60000), 0);

  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  return `${Math.floor(diffHours / 24)}d ago`;
}

function NotificationItem({ notification, actionId, onRespond }) {
  const senderName = notification.sender?.name || "Traveler";
  const tripTitle = notification.tripId?.title || "Trip";
  const isJoinRequest = notification.type === "join-request";
  const canRespond = isJoinRequest && notification.requestStatus === "pending";
  const isWorking = actionId === notification._id;
  const isUnread = !notification.isRead;

  return (
    <article
      className={`p-4 transition hover:bg-surface-hover ${
        isUnread ? "bg-alpine-soft/35" : "bg-surface"
      }`}
    >
      <div className="flex gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-alpine-soft text-sm font-semibold text-alpine">
          {notification.sender?.profilePhoto ? (
            <img
              src={notification.sender.profilePhoto}
              alt={senderName}
              className="h-full w-full object-cover"
            />
          ) : (
            getInitial(senderName)
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-ink">
                {isUnread && (
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-terracotta"
                    aria-hidden="true"
                  />
                )}
                <span className="truncate">{senderName}</span>
              </p>
              <p className="truncate text-xs text-muted">{tripTitle}</p>
            </div>
            <span className="shrink-0 text-[11px] font-medium text-faint">
              {getRelativeTime(notification.createdAt)}
            </span>
          </div>

          <p className="mt-1.5 text-sm leading-5 text-ink-secondary">
            {notification.message}
          </p>

          {canRespond ? (
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => onRespond(notification, "accept")}
                disabled={isWorking}
                className="rounded-lg bg-sage px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-alpine-hover disabled:opacity-60"
              >
                Accept
              </button>
              <button
                type="button"
                onClick={() => onRespond(notification, "reject")}
                disabled={isWorking}
                className="rounded-lg border border-line-strong bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink-secondary transition hover:bg-surface-hover disabled:opacity-60"
              >
                Decline
              </button>
            </div>
          ) : isJoinRequest && notification.requestStatus ? (
            <span className="mt-2.5 inline-flex rounded-full bg-paper-sunk px-2.5 py-1 text-[11px] font-semibold capitalize text-muted">
              {notification.requestStatus === "missing"
                ? "Request handled"
                : notification.requestStatus}
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default NotificationItem;
