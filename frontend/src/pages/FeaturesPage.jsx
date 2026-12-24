import {
  ArrowRight,
  Bell,
  CalendarDays,
  Compass,
  Lock,
  MessageSquare,
  ReceiptIndianRupee,
} from "lucide-react";
import { Link } from "react-router-dom";
import Reveal from "../components/Reveal";
import { getToken } from "../services/api";

const features = [
  {
    Icon: Compass,
    title: "Find the right people",
    copy: "Browse open trips by destination, dates, daily budget, and group style. Hosts approve every request before anyone joins.",
  },
  {
    Icon: CalendarDays,
    title: "One shared trip plan",
    copy: "Build a day-by-day plan for your group once so everyone stays on the same page — no scattered screenshots or lost links.",
  },
  {
    Icon: MessageSquare,
    title: "Group & private chats",
    copy: "Coordinate plans with the whole group, or switch to a quiet 1-on-1 message with any member — with live online status and typing cues.",
  },
  {
    Icon: ReceiptIndianRupee,
    title: "Easy bill splitting",
    copy: "Log hotel, food, and travel costs as you go, scan receipts to save typing, and always know who pays whom at the end.",
  },
  {
    Icon: Bell,
    title: "Reminders before you leave",
    copy: "Get gentle heads-ups one month and one day before departure so nothing important slips through the cracks.",
  },
  {
    Icon: Lock,
    title: "Private until you’re in",
    copy: "Chats, trip plans, and shared bills stay locked to accepted members only — keeping every group safe and focused.",
  },
];

function FeaturesPage() {
  const isLoggedIn = Boolean(getToken());
  const primaryLink = isLoggedIn ? "/trips" : "/login";

  return (
    <main className="bg-paper">
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-sage">
              What’s inside
            </p>
            <h1 className="mt-3 font-display text-4xl font-medium leading-[1.08] tracking-[-0.025em] text-ink sm:text-5xl">
              Everything a group trip needs, nothing extra.
            </h1>
            <p className="mt-4 max-w-[54ch] text-base leading-7 text-muted">
              From finding your travel group to settling the last dinner bill —
              every feature stays quiet until you actually need it.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ Icon, title, copy }, idx) => (
            <Reveal key={title} delay={idx * 0.05} className="h-full">
              <article className="flex h-full flex-col rounded-2xl border border-line bg-surface p-6 transition-[border-color,box-shadow] duration-200 hover:border-line-strong hover:shadow-[var(--shadow-lift)]">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-alpine-soft text-alpine">
                  <Icon size={20} strokeWidth={1.8} />
                </span>
                <h2 className="mt-5 font-display text-2xl font-medium text-ink">
                  {title}
                </h2>
                <p className="mt-2.5 text-sm leading-6 text-muted">{copy}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-t border-line bg-paper-sunk">
        <Reveal className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div>
            <h2 className="font-display text-2xl font-medium text-ink sm:text-3xl">
              See it in action.
            </h2>
            <p className="mt-1 text-sm text-muted">
              Sign in to join an open trip or start your own.
            </p>
          </div>
          <Link
            to={primaryLink}
            className="inline-flex h-12 items-center gap-2 rounded-[10px] bg-alpine px-6 text-sm font-semibold text-white transition hover:bg-alpine-hover"
          >
            {isLoggedIn ? "Explore trips" : "Sign in to start"}
            <ArrowRight size={16} />
          </Link>
        </Reveal>
      </section>
    </main>
  );
}

export default FeaturesPage;
