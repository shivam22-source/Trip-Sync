function TripSyncLogo({ variant = "dark", size = "md", className = "" }) {
  const isLight = variant === "light";
  const textColor = isLight ? "text-white" : "text-ink";
  const planeFill = isLight ? "#FFFFFF" : "#16241E";
  const innerShade = isLight ? "rgba(22, 36, 30, 0.22)" : "rgba(255, 255, 255, 0.22)";

  const textSize =
    size === "lg"
      ? "text-3xl sm:text-4xl"
      : size === "sm"
        ? "text-lg"
        : "text-[22px]";
  const planeSize = size === "lg" ? 24 : size === "sm" ? 14 : 18;

  return (
    <span
      className={`inline-flex items-baseline font-sans font-bold leading-none tracking-[-0.045em] select-none ${textSize} ${textColor} ${className}`}
    >
      <span>TripSync</span>
      <svg
        width={planeSize}
        height={planeSize}
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        className="ml-0.5 -translate-y-2 shrink-0"
      >
        {/* Tiny sunset-coral launch dot */}
        <circle cx="4.5" cy="23.5" r="2.6" fill="#D95D39" />
        {/* Sharp soaring paper plane launching off the dot */}
        <path
          d="M7 18.2L25.5 3.5L17.4 24L13.1 17.6L7 18.2Z"
          fill={planeFill}
        />
        <path
          d="M25.5 3.5L13.1 17.6L17.4 24L15.6 15.8L25.5 3.5Z"
          fill={innerShade}
        />
        <path
          d="M25.5 3.5L11.2 15.2"
          stroke={isLight ? "#16241E" : "#F6F8F5"}
          strokeWidth="0.9"
          strokeLinecap="round"
          strokeOpacity="0.45"
        />
      </svg>
    </span>
  );
}

export default TripSyncLogo;
