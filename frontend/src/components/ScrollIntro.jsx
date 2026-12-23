import { useRef } from "react";
import { ArrowDown, Calendar, CheckCircle2 } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import manaliTripImage from "../assets/manali-trip.jpg";

function ScrollIntro({ onSkip }) {
  const sectionRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  // Gentle scroll-linked motion (zoom + caption crossfade + floating preview cards)
  const imageScale = useTransform(scrollYProgress, [0, 1], [1.0, 1.14]);
  const imageY = useTransform(scrollYProgress, [0, 1], ["0%", "8%"]);

  const hookOpacity = useTransform(scrollYProgress, [0, 0.28, 0.42], [1, 1, 0]);
  const hookY = useTransform(scrollYProgress, [0, 0.42], [0, -24]);

  const journeyOpacity = useTransform(scrollYProgress, [0.3, 0.48, 0.72, 0.88], [0, 1, 1, 0]);
  const journeyY = useTransform(scrollYProgress, [0.3, 0.48, 0.88], [24, 0, -18]);

  const cardOneOpacity = useTransform(scrollYProgress, [0.3, 0.42, 0.92], [0, 1, 0.95]);
  const cardOneY = useTransform(scrollYProgress, [0.3, 0.46], [28, 0]);

  const cardTwoOpacity = useTransform(scrollYProgress, [0.38, 0.5, 0.95], [0, 1, 0.95]);
  const cardTwoY = useTransform(scrollYProgress, [0.38, 0.54], [34, 0]);

  if (shouldReduceMotion) {
    return (
      <section className="relative h-[70svh] min-h-[420px] w-full overflow-hidden bg-alpine">
        <img
          src={manaliTripImage}
          alt="Mountain highway at golden hour"
          className="h-full w-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-[#16241E]/55" />
        <div className="relative z-10 mx-auto flex h-full max-w-4xl flex-col items-center justify-center px-4 text-center text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/80">
            TripSync
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium leading-[1.08] tracking-[-0.025em] text-balance sm:text-6xl">
            Every great trip starts with the right <em className="italic">crew</em>.
          </h1>
          <button
            type="button"
            onClick={onSkip}
            className="mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-surface px-6 text-sm font-semibold text-ink transition hover:bg-paper-sunk"
          >
            Explore TripSync
            <ArrowDown size={15} />
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      aria-label="TripSync visual intro"
      className="relative h-[160vh] w-full sm:h-[210vh]"
    >
      <div className="sticky top-16 h-[calc(100svh-4rem)] w-full overflow-hidden bg-ink">
        <motion.img
          src={manaliTripImage}
          alt="Scenic mountain road trip destination"
          style={{ scale: imageScale, y: imageY }}
          className="h-full w-full object-cover will-change-transform"
        />
        <div className="absolute inset-0 bg-[#16241E]/55" />

        {/* Skip button — always accessible */}
        <button
          type="button"
          onClick={onSkip}
          className="absolute right-4 top-4 z-20 rounded-full border border-white/30 bg-[#16241E]/50 px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#16241E]/75 sm:right-8 sm:top-6"
        >
          Skip intro
        </button>

        {/* Stage 1: The Hook */}
        <motion.div
          style={{ opacity: hookOpacity, y: hookY }}
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center text-white"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-alpine-soft">
            Group Trips · Made Easy
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-medium leading-[1.06] tracking-[-0.025em] text-balance sm:text-6xl lg:text-[4rem]">
            Every great trip starts with the right <em className="italic">people</em>.
          </h1>
          <div className="mt-8 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-white/80">
            <span>Scroll to explore</span>
            <ArrowDown size={14} className="animate-bounce" />
          </div>
        </motion.div>

        {/* Stage 2: The Journey + Floating Trip Preview Cards */}
        <motion.div
          style={{ opacity: journeyOpacity, y: journeyY }}
          className="pointer-events-none absolute inset-0 z-10 mx-auto flex max-w-7xl flex-col justify-center px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8"
        >
          <div className="max-w-lg text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-alpine-soft">
              Everything in one place
            </p>
            <h2 className="mt-3 font-display text-3xl font-medium leading-[1.1] tracking-[-0.02em] sm:text-5xl">
              Plan routes, chat & split <em className="italic">together</em>.
            </h2>
            <p className="mt-4 max-w-[44ch] text-sm leading-6 text-white/85 sm:text-base">
              Day-by-day plans, group and private chats, easy bill splitting,
              and reminders before you leave — all inside one trip.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:max-w-xs lg:mt-0 lg:w-72">
            <motion.div
              style={{ opacity: cardOneOpacity, y: cardOneY }}
              className="rounded-2xl border border-line bg-surface p-4 text-ink shadow-[var(--shadow-sheet)]"
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-sage">
                <Calendar size={14} />
                Shared Itinerary
              </div>
              <p className="mt-1.5 font-display text-lg font-medium text-ink">
                Day 2 · Old Manali Walk
              </p>
              <p className="mt-1 text-xs text-muted">
                09:00 AM · Cafe trail & riverside stop
              </p>
            </motion.div>

            <motion.div
              style={{ opacity: cardTwoOpacity, y: cardTwoY }}
              className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3.5 text-ink shadow-[var(--shadow-sheet)]"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sage-soft text-sage">
                <CheckCircle2 size={18} />
              </span>
              <div>
                <p className="money text-sm font-semibold text-ink">
                  ₹1,000 settled
                </p>
                <p className="text-xs text-muted">
                  Group balance automatically updated
                </p>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default ScrollIntro;
