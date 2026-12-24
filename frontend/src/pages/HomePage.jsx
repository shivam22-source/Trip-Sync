import { ArrowRight, Compass } from "lucide-react";
import { Link } from "react-router-dom";
import manaliTripImage from "../assets/manali-trip.jpg";
import Reveal from "../components/Reveal";
import ScrollIntro from "../components/ScrollIntro";
import { getToken } from "../services/api";

function HomePage() {
  const isLoggedIn = Boolean(getToken());
  const primaryLink = isLoggedIn ? "/trips" : "/login";

  function handleSkipIntro() {
    document.getElementById("home-overview")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <main className="bg-paper">
      {/* Atmospheric Scroll Intro */}
      <ScrollIntro onSkip={handleSkipIntro} />

      {/* Minimal, Intriguing Editorial Landing */}
      <section id="home-overview" className="scroll-mt-16 border-b border-line bg-surface">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8 lg:py-20">
          <Reveal className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-sage">
              Group trips, done properly
            </p>

            <h2 className="mt-4 max-w-[16ch] font-display text-4xl font-medium leading-[1.08] tracking-[-0.025em] text-ink text-balance lg:text-[3.5rem]">
              Go with people who match your <em className="italic">pace</em>.
            </h2>

            <p className="mt-5 max-w-[46ch] text-base leading-[1.65] text-muted text-pretty">
              Most group plans fade in endless chats. TripSync gives your trip
              one quiet place to come together — the details unlock once you’re in.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to={primaryLink}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-alpine px-6 text-sm font-semibold text-white transition hover:bg-alpine-hover"
              >
                {isLoggedIn ? "Explore trips" : "Step inside"}
                <ArrowRight size={16} />
              </Link>
              <Link
                to="/features"
                className="inline-flex h-12 items-center justify-center gap-1.5 rounded-[10px] border border-line-strong bg-surface px-6 text-sm font-semibold text-ink transition hover:bg-surface-hover"
              >
                What’s inside
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-line bg-paper">
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                <img
                  src={manaliTripImage}
                  alt="Travelers in the mountains"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-muted">
                    Open trip
                  </p>
                  <p className="mt-0.5 font-display text-xl font-medium text-ink">
                    Manali winter escape
                  </p>
                </div>
                <span className="rounded-full bg-sage-soft px-3 py-1 text-xs font-semibold text-sage">
                  Open
                </span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Quiet Closing Invite */}
      <section className="bg-paper-sunk">
        <Reveal className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div className="flex items-start gap-3">
            <Compass className="mt-1 shrink-0 text-alpine" size={22} strokeWidth={1.8} />
            <div>
              <h2 className="font-display text-2xl font-medium text-ink sm:text-3xl">
                Ready for your next trip?
              </h2>
              <p className="mt-1 text-sm text-muted">
                Browse open trips or take a quick look at what waits inside.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/features"
              className="inline-flex h-11 items-center rounded-[10px] border border-line-strong bg-surface px-5 text-sm font-semibold text-ink transition hover:bg-surface-hover"
            >
              See features
            </Link>
            <Link
              to={primaryLink}
              className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-alpine px-6 text-sm font-semibold text-white transition hover:bg-alpine-hover"
            >
              {isLoggedIn ? "Go to trips" : "Sign in"}
              <ArrowRight size={16} />
            </Link>
          </div>
        </Reveal>
      </section>
    </main>
  );
}

export default HomePage;
