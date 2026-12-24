import { useState } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../services/api";

function ResetPasswordPage() {
  const hashParams = new URLSearchParams(
    window.location.hash.startsWith("#")
      ? window.location.hash.slice(1)
      : window.location.hash
  );
  const token = hashParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState({ loading: false, error: "", success: "" });

  async function handleSubmit(event) {
    event.preventDefault();
    if (!token) {
      setStatus({ loading: false, error: "Reset token is missing from this link.", success: "" });
      return;
    }
    if (password !== confirmPassword) {
      setStatus({ loading: false, error: "Passwords do not match.", success: "" });
      return;
    }

    setStatus({ loading: true, error: "", success: "" });
    try {
      const data = await api.resetPassword({ token, password });
      setStatus({ loading: false, error: "", success: data.message });
    } catch (error) {
      setStatus({ loading: false, error: error.message, success: "" });
    }
  }

  return (
    <main className="grid min-h-[calc(100svh-4rem)] place-items-center bg-paper px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
        >
          <ArrowLeft size={14} />
          Back to sign in
        </Link>

        <h1 className="mt-4 font-display text-3xl font-medium text-ink">
          Set a new password
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Choose a new password with at least 6 characters.
        </p>

        {status.success ? (
          <div className="mt-6 rounded-xl border border-sage-line bg-sage-soft p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-sage">
              <CheckCircle2 size={17} />
              {status.success}
            </div>
            <Link
              to="/login"
              className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-[10px] bg-alpine text-sm font-semibold text-white"
            >
              Sign in now
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block">
              <span className="text-xs font-semibold text-ink-secondary">
                New password
              </span>
              <input
                type="password"
                required
                minLength={6}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="mt-1.5 h-11 w-full rounded-[10px] border border-line bg-paper px-3.5 text-base font-medium text-ink outline-none focus:border-alpine focus:bg-surface sm:text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-ink-secondary">
                Confirm password
              </span>
              <input
                type="password"
                required
                minLength={6}
                maxLength={72}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="mt-1.5 h-11 w-full rounded-[10px] border border-line bg-paper px-3.5 text-base font-medium text-ink outline-none focus:border-alpine focus:bg-surface sm:text-sm"
              />
            </label>

            {status.error && (
              <p className="rounded-xl border border-terracotta-line bg-terracotta-soft px-3.5 py-2.5 text-sm font-medium text-terracotta">
                {status.error}
              </p>
            )}

            <button
              disabled={status.loading}
              className="h-11 w-full rounded-[10px] bg-alpine text-sm font-semibold text-white transition hover:bg-alpine-hover disabled:opacity-60"
            >
              {status.loading ? "Updating…" : "Update password"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}

export default ResetPasswordPage;
