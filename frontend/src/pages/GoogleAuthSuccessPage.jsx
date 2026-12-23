import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { setSession } from "../services/api";

function GoogleAuthSuccessPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const hashParams = new URLSearchParams(
      window.location.hash.startsWith("#")
        ? window.location.hash.slice(1)
        : window.location.hash
    );
    const token = hashParams.get("token") || searchParams.get("token");
    const rawUser = hashParams.get("user") || searchParams.get("user");

    if (!token || !rawUser) {
      navigate("/login?error=google-auth-failed", { replace: true });
      return;
    }

    try {
      const user = JSON.parse(rawUser);
      setSession({ token, user });
      navigate("/profile", { replace: true });
    } catch {
      navigate("/login?error=google-auth-failed", { replace: true });
    }
  }, [navigate, searchParams]);

  return (
    <main className="grid min-h-[calc(100svh-4rem)] place-items-center bg-paper px-4">
      <div className="rounded-2xl border border-line bg-surface p-8 text-center">
        <p className="font-display text-2xl font-medium text-ink">Signing you in…</p>
        <p className="mt-2 text-sm text-muted">
          Finishing Google sign-in with TripSync.
        </p>
      </div>
    </main>
  );
}

export default GoogleAuthSuccessPage;
