import { useRef } from "react";
import { ArrowDown } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import manaliTripImage from "../assets/manali-trip.jpg";

function ScrollIntro({ onSkip }) {
  const sectionRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const imageScale = useTransform(scrollYProgress, [0, 1], [1.0, 1.14]);
  const imageY = useTransform(scrollYProgress, [0, 1], ["0%", "8%"]);

  const hookOpacity = useTransform(scrollYProgress, [0, 0.28, 0.44], [1, 1, 0]);
  const hookY = useTransform(scrollYProgress, [0, 0.44], [0, -24]);

  const journeyOpacity = useTransform(scrollYProgress, [0.36, 0.54, 0.84, 0.96], [0, 1, 1, 0]);
  const journeyY = useTransform(scrollYProgress, [0.36, 0.54, 0.96], [22, 0, -16]);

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
          <h1 className="font-display text-4xl font-medium leading-[1.08] tracking-[-0.025em] text-balance sm:text-6xl">
            Every great trip starts with the right <em className="italic">people</em>.
          </h1>
          <button
            type="button"
            onClick={onSkip}
            className="mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-surface px-6 text-sm font-semibold text-ink transition hover:bg-paper-sunk"
          >
            Enter TripSync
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
      className="relative h-[155vh] w-full sm:h-[195vh]"
    >
      <div className="sticky top-16 h-[calc(100svh-4rem)] w-full overflow-hidden bg-ink">
        <motion.img
          src={manaliTripImage}
          alt="Scenic mountain road trip destination"
          style={{ scale: imageScale, y: imageY }}
          className="h-full w-full object-cover will-change-transform"
        />
        <div className="absolute inset-0 bg-[#16241E]/52" />

        <button
          type="button"
          onClick={onSkip}
          className="absolute right-4 top-4 z-20 rounded-full border border-white/30 bg-[#16241E]/45 px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#16241E]/75 sm:right-8 sm:top-6"
        >
          Skip intro
        </button>

        {/* Stage 1: Pure Hook */}
        <motion.div
          style={{ opacity: hookOpacity, y: hookY }}
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center text-white"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-alpine-soft">
            TripSync
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-medium leading-[1.06] tracking-[-0.025em] text-balance sm:text-6xl lg:text-[4rem]">
            Every great trip starts with the right <em className="italic">people</em>.
          </h1>
          <div className="mt-8 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-white/80">
            <span>Scroll</span>
            <ArrowDown size={14} className="animate-bounce" />
          </div>
        </motion.div>

        {/* Stage 2: Subtle Intrigue — no feature spoilers */}
        <motion.div
          style={{ opacity: journeyOpacity, y: journeyY }}
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center text-white"
        >
          <h2 className="max-w-2xl font-display text-4xl font-medium leading-[1.08] tracking-[-0.025em] text-balance sm:text-5xl lg:text-[3.5rem]">
            Less chaos. Better <em className="italic">company</em>.
          </h2>
          <p className="mt-4 max-w-[42ch] text-sm leading-6 text-white/85 sm:text-base">
            Step inside to see how a group trip actually stays together.
          </p>
        </motion.div>
      </div>
    </section>
  );
}

export default ScrollIntro;
