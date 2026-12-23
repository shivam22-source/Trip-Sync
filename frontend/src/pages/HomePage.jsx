import { ArrowRight, Clock, Compass, IndianRupee, Users } from "lucide-react";
import { Link } from "react-router-dom";
import manaliTripImage from "../assets/manali-trip.jpg";
import ScrollIntro from "../components/ScrollIntro";
import Reveal from "../components/Reveal";
import { getToken } from "../services/api";

const steps = [
  ["01", "Build your profile", "Add your budget, pace, food, and group habits once."],
  ["02", "Find a matching trip", "Filter open crews by destination, vibe, budget, and rules."],
  ["03", "Request to join", "The trip admin reviews compatibility before accepting."],
  ["04", "Travel in sync", "Unlock group chat, private DMs, itinerary, and ₹ ledger."],
];

const signals = [
  [IndianRupee, "Money fit", "Daily budget range and shared expense splits stay transparent."],
  [Clock, "Timing fit", "Sleep schedule, morning style, and pace prevent group friction."],
  [Users, "Group fit", "Social energy, habits, and boundaries help hosts pick the right crew."],
];

function HomePage() {
  const isLoggedIn = Boolean(getToken());
  const primaryLink = isLoggedIn ? "/trips" : "/login";

  function handleSkipIntro() {
    document.getElementById("home-overview")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <main className="bg-paper">
      {/* Scroll-Driven Visual Intro */}
      <ScrollIntro onSkip={handleSkipIntro} />

      {/* Editorial Hero & Postcard */}
      <section id="home-overview" className="scroll-mt-16 border-b border-line bg-surface">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8 lg:py-16">
          <Reveal className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-sage">
              Group trips made easy
            </p>

            <h2 className="mt-4 max-w-[18ch] font-display text-4xl font-medium leading-[1.08] tracking-[-0.025em] text-ink text-balance lg:text-[3.25rem]">
              Find people who travel at your <em className="italic">pace</em>.
            </h2>

            <p className="mt-5 max-w-[54ch] text-base leading-[1.6] text-muted text-pretty">
              Start an open trip or join one, chat with your travel partners,
              keep one shared plan, and split every bill without the awkward
              math at the end.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to={primaryLink}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-alpine px-6 text-sm font-semibold text-white transition hover:bg-alpine-hover"
              >
                {isLoggedIn ? "Explore trips" : "Start your profile"}
                <ArrowRight size={16} />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex h-12 items-center justify-center rounded-[10px] border border-line-strong bg-surface px-6 text-sm font-semibold text-ink transition hover:bg-surface-hover"
              >
                How it works
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line-subtle pt-6 text-xs font-semibold text-muted">
              <span>Host-approved groups</span>
              <span className="text-line-strong">•</span>
              <span>Shared trip plan</span>
              <span className="text-line-strong">•</span>
              <span>Easy ₹ bill splitting</span>
            </div>
          </Reveal>

          {/* Flat Editorial Postcard (no triple nesting, no blur) */}
          <Reveal delay={0.1} className="lg:col-span-5">
            <article className="overflow-hidden rounded-2xl border border-line bg-surface">
              <div className="relative aspect-[4/3] w-full overflow-hidden lg:aspect-[5/4]">
                <img
                  src={manaliTripImage}
                  alt="Manali winter trek mountains"
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-3 top-3 rounded-full border border-line bg-paper px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink">
                  Trek
                </span>
              </div>
              <div className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                      Open crew
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-medium text-ink">
                      Manali winter trek
                    </h3>
                  </div>
                  <span className="shrink-0 rounded-full bg-sage-soft px-3 py-1 text-xs font-semibold text-sage">
                    5 seats left
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-3 divide-x divide-line border-y border-line py-3.5 text-center">
                  <div>
                    <p className="money text-sm font-semibold text-ink">7 days</p>
                    <p className="mt-0.5 text-[11px] text-muted">Duration</p>
                  </div>
                  <div>
                    <p className="money text-sm font-semibold text-ink">₹800–3,000</p>
                    <p className="mt-0.5 text-[11px] text-muted">Per day</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">Balanced</p>
                    <p className="mt-0.5 text-[11px] text-muted">Pace</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {["Budget flexible", "Early riser", "Vegetarian", "Small group"].map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-paper-sunk px-3 py-1 text-xs font-medium text-ink-secondary"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          </Reveal>
        </div>
      </section>

      {/* How It Works — Clean Numbered Rail */}
      <section id="how-it-works" className="scroll-mt-16 border-b border-line bg-paper">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <Reveal className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-sage">
              How it works
            </p>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
              Four simple steps from idea to departure.
            </h2>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(([num, title, copy], idx) => (
              <Reveal key={num} delay={idx * 0.07} className="border-t border-line-strong pt-5">
                <p className="money font-display text-2xl font-medium text-faint">
                  {num}
                </p>
                <h3 className="mt-4 text-base font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{copy}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Compatibility Pillars */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <Reveal className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-sage">
              Why TripSync feels calmer
            </p>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
              Built for people who travel well together.
            </h2>
            <p className="mt-4 max-w-[46ch] text-sm leading-6 text-muted sm:text-base">
              Anyone can publish a trip or request a seat. Admins see real
              compatibility signals before saying yes.
            </p>
          </Reveal>

          <div className="divide-y divide-line border-y border-line lg:col-span-7">
            {signals.map(([Icon, title, copy], idx) => (
              <Reveal key={title} delay={idx * 0.08} className="flex gap-4 py-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-alpine-soft text-alpine">
                  <Icon size={18} strokeWidth={1.8} />
                </span>
                <div>
                  <h3 className="text-base font-semibold text-ink">{title}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted">{copy}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Soft Alpine Closing Band (replaces harsh black bar) */}
      <section className="bg-paper-sunk">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-start gap-3">
            <Compass className="mt-1 shrink-0 text-alpine" size={22} strokeWidth={1.8} />
            <div>
              <h2 className="font-display text-2xl font-medium text-ink sm:text-3xl">
                Ready for your next trip?
              </h2>
              <p className="mt-1 text-sm text-muted">
                Set up your travel profile once and reuse it for every trip.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              to="/trips"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-alpine px-6 text-sm font-semibold text-white transition hover:bg-alpine-hover"
            >
              Browse trips
              <ArrowRight size={16} />
            </Link>
            {!isLoggedIn && (
              <Link
                to="/login"
                className="inline-flex h-11 items-center justify-center rounded-[10px] border border-line-strong bg-surface px-6 text-sm font-semibold text-ink transition hover:bg-surface-hover"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

export default HomePage;
