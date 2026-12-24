import { useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import manaliTripImage from "../assets/manali-trip.jpg";
import { API_ORIGIN, api, setSession } from "../services/api";
import TripSyncLogo from "../components/TripSyncLogo";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M21.35 12.23c0-.72-.06-1.41-.18-2.08H12v3.94h5.24a4.48 4.48 0 0 1-1.94 2.94v2.44h3.14c1.84-1.69 2.91-4.19 2.91-7.24Z"
      />
      <path
        fill="#34A853"
        d="M12 21.75c2.63 0 4.84-.87 6.45-2.36l-3.14-2.44c-.87.58-1.99.93-3.31.93-2.55 0-4.71-1.72-5.48-4.04H3.28v2.52A9.75 9.75 0 0 0 12 21.75Z"
      />
      <path
        fill="#FBBC05"
        d="M6.52 13.84a5.86 5.86 0 0 1 0-3.68V7.64H3.28a9.75 9.75 0 0 0 0 8.72l3.24-2.52Z"
      />
      <path
        fill="#EA4335"
        d="M12 6.12c1.43 0 2.71.49 3.72 1.46l2.79-2.79C16.83 3.22 14.63 2.25 12 2.25a9.75 9.75 0 0 0-8.72 5.39l3.24 2.52C7.29 7.84 9.45 6.12 12 6.12Z"
      />
    </svg>
  );
}

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const initialError =
    searchParams.get("error") === "google-auth-failed"
      ? "Google sign-in failed. Please try again."
      : "";

  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [status, setStatus] = useState({
    loading: false,
    error: initialError,
    success: "",
  });

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus({ loading: true, error: "", success: "" });

    try {
      if (mode === "forgot") {
        const data = await api.forgotPassword(form.email);
        setStatus({ loading: false, error: "", success: data.message });
        return;
      }

      const payload =
        mode === "register"
          ? form
          : { email: form.email, password: form.password };
      const data =
        mode === "register"
          ? await api.register(payload)
          : await api.login(payload);

      setSession({ token: data.token, user: data.user });

      if (mode === "register") {
        setStatus({
          loading: false,
          error: "",
          success: "Account created. Complete your travel profile for better trip matches.",
        });
        return;
      }

      const redirectPath = location.state?.from?.pathname || "/trips";
      navigate(redirectPath, { replace: true });
    } catch (error) {
      setStatus({ loading: false, error: error.message, success: "" });
    }
  }

  function handleGoogleClick() {
    window.location.href = `${API_ORIGIN}/api/auth/google`;
  }

  const inputClass =
    "mt-1.5 h-12 w-full rounded-[10px] border border-line bg-paper px-4 text-base font-medium text-ink outline-none transition placeholder:text-faint focus:border-alpine focus:bg-surface sm:text-sm";

  return (
    <main className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
      {status.success && mode === "register" && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#16241E]/45 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 text-center shadow-[var(--shadow-sheet)]">
            <p className="text-xs font-semibold uppercase tracking-[0.09em] text-sage">
              Welcome aboard
            </p>
            <h2 className="mt-2 font-display text-2xl font-medium text-ink">
              Account created
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Complete your travel profile to get stronger crew matches.
            </p>
            <button
              type="button"
              onClick={() => navigate("/profile")}
              className="mt-5 h-11 w-full rounded-[10px] bg-alpine text-sm font-semibold text-white transition hover:bg-alpine-hover"
            >
              Go to profile
            </button>
          </div>
        </div>
      )}

      {/* Left Editorial Photo Panel */}
      <section className="relative hidden overflow-hidden rounded-2xl border border-line lg:col-span-6 lg:block">
        <div className="relative aspect-[4/5] w-full max-h-[620px]">
          <img
            src={manaliTripImage}
            alt="Travelers exploring mountain roads"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[#16241E]/40" />
          <div className="absolute inset-x-0 bottom-0 p-8 text-white">
            <TripSyncLogo variant="light" size="sm" />
            <h1 className="mt-3 font-display text-4xl font-medium leading-[1.1] tracking-[-0.02em]">
              Travel with people who match your <em className="italic">rhythm</em>.
            </h1>
            <p className="mt-3 max-w-[38ch] text-sm leading-6 text-white/85">
              One calm home for trip discovery, shared itineraries, private &
              group chat, and clear ₹ expense splits.
            </p>
          </div>
        </div>
      </section>

      {/* Right Flat Auth Card */}
      <section className="mx-auto w-full max-w-md rounded-2xl border border-line bg-surface p-6 sm:p-8 lg:col-span-6">
        <p className="text-xs font-semibold uppercase tracking-[0.09em] text-sage">
          {mode === "login" ? "Welcome back" : "Get started"}
        </p>
        <h2 className="mt-1.5 font-display text-3xl font-medium text-ink">
          {mode === "login" ? "Sign in to TripSync" : "Create your account"}
        </h2>

        <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-paper-sunk p-1">
          {[
            ["login", "Sign in"],
            ["register", "Create account"],
          ].map(([item, label]) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setMode(item);
                setStatus({ loading: false, error: "", success: "" });
              }}
              className={`h-9 rounded-lg text-sm font-semibold transition ${
                mode === item
                  ? "bg-surface text-ink border border-line"
                  : "text-muted hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleGoogleClick}
          className="mt-5 flex h-12 w-full items-center justify-center gap-2.5 rounded-[10px] border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-hover"
        >
          <GoogleIcon />
          Continue with Google
        </button>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-line" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-faint">
            or with email
          </span>
          <div className="h-px flex-1 bg-line" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <label className="block">
              <span className="text-xs font-semibold text-ink-secondary">Name</span>
              <input
                name="name"
                value={form.name}
                onChange={updateField}
                required
                minLength={2}
                maxLength={60}
                className={inputClass}
                placeholder="Shivam Kumar"
              />
            </label>
          )}

          <label className="block">
            <span className="text-xs font-semibold text-ink-secondary">Email</span>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={updateField}
              required
              className={inputClass}
              placeholder="you@example.com"
            />
          </label>

          {mode !== "forgot" && (
          <label className="block">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-secondary">Password</span>
              {mode === "login" && (
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot");
                    setStatus({ loading: false, error: "", success: "" });
                  }}
                  className="text-xs font-semibold text-alpine hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={updateField}
              required
              minLength={6}
              maxLength={72}
              className={inputClass}
              placeholder="Minimum 6 characters"
            />
          </label>
          )}

          {status.success && mode === "forgot" && (
            <p className="rounded-xl border border-sage-line bg-sage-soft px-3.5 py-2.5 text-sm font-medium text-sage">
              {status.success}
            </p>
          )}

          {status.error && (
            <p className="rounded-xl border border-terracotta-line bg-terracotta-soft px-3.5 py-2.5 text-sm font-medium text-terracotta">
              {status.error}
            </p>
          )}

          <button
            disabled={status.loading}
            className="mt-2 h-12 w-full rounded-[10px] bg-alpine px-5 text-sm font-semibold text-white transition hover:bg-alpine-hover disabled:opacity-60"
          >
            {status.loading
              ? "Please wait..."
              : mode === "forgot"
                ? "Send reset link"
                : mode === "register"
                  ? "Create account"
                  : "Sign in"}
          </button>

          {mode === "forgot" && (
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setStatus({ loading: false, error: "", success: "" });
              }}
              className="w-full text-center text-xs font-semibold text-muted hover:text-ink"
            >
              Back to sign in
            </button>
          )}
        </form>
      </section>
    </main>
  );
}

export default LoginPage;
