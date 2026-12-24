export function formatINR(amount, { decimals = 0 } = {}) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatTripBudget(budgetPerDay) {
  if (!budgetPerDay || (!budgetPerDay.min && !budgetPerDay.max)) {
    return "Budget flexible";
  }
  if (budgetPerDay.min && budgetPerDay.max) {
    return `${formatINR(budgetPerDay.min)}–${formatINR(budgetPerDay.max)}/day`;
  }
  return `${formatINR(budgetPerDay.min || budgetPerDay.max)}/day`;
}

export function getTripDaysCount(startDate, endDate) {
  if (!startDate || !endDate) return 0;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diff = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
  return diff > 0 ? diff : 0;
}

export function formatTripTotalEstimate(budgetPerDay, startDate, endDate) {
  const days = getTripDaysCount(startDate, endDate);
  if (!days || !budgetPerDay || (!budgetPerDay.min && !budgetPerDay.max)) {
    return "";
  }
  const minTotal = (budgetPerDay.min || 0) * days;
  const maxTotal = (budgetPerDay.max || 0) * days;
  if (minTotal && maxTotal) {
    return `~${formatINR(minTotal)}–${formatINR(maxTotal)} total (${days}d)`;
  }
  return `~${formatINR(minTotal || maxTotal)} total (${days}d)`;
}

export function getBudgetTierLabel(tier) {
  if (tier === "low") return "Budget";
  if (tier === "high") return "Premium";
  return "Comfort";
}

export function getBudgetRangeForTier(tier) {
  if (tier === "low") return { min: 500, max: 1200 };
  if (tier === "high") return { min: 3000, max: 8000 };
  return { min: 1200, max: 3000 };
}

export function formatShortDate(dateValue) {
  if (!dateValue) return "TBA";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "TBA";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
  }).format(parsed);
}

export function formatDateRange(startDate, endDate) {
  if (!startDate && !endDate) return "Dates flexible";
  if (startDate && !endDate) return formatShortDate(startDate);
  if (!startDate && endDate) return formatShortDate(endDate);
  return `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`;
}

const MONOGRAM_TONES = [
  "bg-[#E4ECE6] text-[#1E4335]",
  "bg-[#EAE6DC] text-[#3F3A2F]",
  "bg-[#EFE5DE] text-[#6B3B2A]",
  "bg-[#E1E8EA] text-[#28424B]",
];

export function getMonogramTone(seed = "") {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return MONOGRAM_TONES[Math.abs(hash) % MONOGRAM_TONES.length];
}
