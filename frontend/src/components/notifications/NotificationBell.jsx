import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { Bell } from "lucide-react";
import useNotifications from "../../hooks/useNotifications";
import NotificationDropdown from "./NotificationDropdown";

function NotificationBell() {
  const containerRef = useRef(null);
  const { pathname } = useLocation();
  const {
    actionId,
    closeDropdown,
    error,
    handleJoinRequest,
    isOpen,
    loading,
    notifications,
    toggleDropdown,
    unreadCount,
  } = useNotifications();

  useEffect(() => {
    closeDropdown();
  }, [pathname, closeDropdown]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        closeDropdown();
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeDropdown();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeDropdown]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={toggleDropdown}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="relative grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-ink-secondary transition hover:border-line-strong hover:text-ink"
        aria-label="Open notifications"
      >
        <Bell size={18} strokeWidth={1.8} />
        {unreadCount > 0 && (
          <span className="money absolute -right-0.5 -top-0.5 grid min-h-[18px] min-w-[18px] place-items-center rounded-full bg-terracotta px-1 text-[10px] font-bold text-white ring-2 ring-paper">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <NotificationDropdown
          actionId={actionId}
          error={error}
          loading={loading}
          notifications={notifications}
          onRespond={handleJoinRequest}
        />
      )}
    </div>
  );
}

export default NotificationBell;
