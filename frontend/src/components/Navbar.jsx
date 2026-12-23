import { useEffect, useRef, useState } from "react";
import { Compass, Home, LogOut, User } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import NotificationBell from "./notifications/NotificationBell";
import { clearSession, getStoredUser, getToken } from "../services/api";
import { disconnectSharedSocket } from "../services/socket";

function BrandMark() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-alpine"
    >
      <circle cx="14" cy="14" r="11.5" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M18.2 9.8L15.4 15.4L9.8 18.2L12.6 12.6L18.2 9.8Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        fill="#E2EDE6"
      />
      <circle cx="14" cy="14" r="1.2" fill="currentColor" />
    </svg>
  );
}

function Navbar() {
  const navigate = useNavigate();
  const menuRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [authSnapshot, setAuthSnapshot] = useState(() => ({
    isLoggedIn: Boolean(getToken()),
    user: getStoredUser(),
  }));

  useEffect(() => {
    const syncAuth = () => {
      setAuthSnapshot({
        isLoggedIn: Boolean(getToken()),
        user: getStoredUser(),
      });
    };

    window.addEventListener("tripsync:auth-change", syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener("tripsync:auth-change", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [menuOpen]);

  const { isLoggedIn, user } = authSnapshot;

  function handleLogout() {
    setMenuOpen(false);
    disconnectSharedSocket();
    clearSession();
    navigate("/login");
  }

  const desktopLink = ({ isActive }) =>
    `relative flex h-16 items-center px-1 text-sm font-semibold transition-colors ${
      isActive ? "text-ink" : "text-muted hover:text-ink"
    } ${
      isActive
        ? "after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-alpine"
        : ""
    }`;

  const mobileLink = ({ isActive }) =>
    `flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold transition-colors ${
      isActive ? "text-alpine" : "text-muted"
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 h-16 border-b border-line bg-paper">
        <nav className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 text-ink">
            <BrandMark />
            <span className="font-display text-xl font-medium tracking-[-0.02em]">
              TripSync
            </span>
          </Link>

          <div className="hidden items-center gap-8 md:flex">
            <NavLink to="/" end className={desktopLink}>
              Home
            </NavLink>
            <NavLink to="/trips" className={desktopLink}>
              Trips
            </NavLink>
            {isLoggedIn && (
              <NavLink to="/profile" className={desktopLink}>
                Profile
              </NavLink>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {isLoggedIn ? (
              <>
                <NotificationBell />
                <div ref={menuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setMenuOpen((v) => !v)}
                    aria-label="Account menu"
                    aria-expanded={menuOpen}
                    className="flex h-10 items-center gap-2 rounded-full border border-line bg-surface p-1 pr-3 text-sm font-semibold text-ink transition hover:border-line-strong"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-alpine-soft text-xs font-semibold text-alpine">
                      {user?.profilePhoto ? (
                        <img
                          src={user.profilePhoto}
                          alt={user?.name || "Profile"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        user?.name?.charAt(0)?.toUpperCase() || "T"
                      )}
                    </span>
                    <span className="hidden max-w-[110px] truncate sm:inline">
                      {user?.name?.split(" ")[0] || "Account"}
                    </span>
                  </button>

                  {menuOpen && (
                    <div className="animate-rise absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-2xl bg-surface shadow-[var(--shadow-popover)]">
                      <div className="border-b border-line-subtle px-4 py-3">
                        <p className="truncate text-sm font-semibold text-ink">
                          {user?.name || "Traveler"}
                        </p>
                        {user?.email && (
                          <p className="truncate text-xs text-muted">{user.email}</p>
                        )}
                      </div>
                      <div className="p-1.5">
                        <Link
                          to="/profile"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-secondary transition hover:bg-surface-hover hover:text-ink"
                        >
                          <User size={16} />
                          Travel profile
                        </Link>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-terracotta transition hover:bg-terracotta-soft"
                        >
                          <LogOut size={16} />
                          Log out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <Link
                to="/login"
                className="inline-flex h-10 items-center rounded-[10px] bg-alpine px-4 text-sm font-semibold text-white transition hover:bg-alpine-hover"
              >
                Sign in
              </Link>
            )}
          </div>
        </nav>
      </header>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-stretch border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <NavLink to="/" end className={mobileLink}>
          <Home size={20} strokeWidth={1.8} />
          Home
        </NavLink>
        <NavLink to="/trips" className={mobileLink}>
          <Compass size={20} strokeWidth={1.8} />
          Trips
        </NavLink>
        <NavLink to={isLoggedIn ? "/profile" : "/login"} className={mobileLink}>
          <User size={20} strokeWidth={1.8} />
          {isLoggedIn ? "Profile" : "Sign in"}
        </NavLink>
      </nav>
    </>
  );
}

export default Navbar;
