import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { formatINR } from "../../utils/format";

function BalanceHero({ owe = 0, owed = 0 }) {
  const netBalance = owed - owe;
  const isSettled = netBalance === 0;
  const isPositive = netBalance > 0;

  return (
    <div className="grid grid-cols-1 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      <div className="p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-muted">
          Net position
        </p>
        <p
          className={`money mt-2 font-display text-3xl font-medium tracking-[-0.02em] ${
            isSettled
              ? "text-ink"
              : isPositive
                ? "text-sage"
                : "text-terracotta"
          }`}
        >
          {isSettled
            ? formatINR(0, { decimals: 2 })
            : `${isPositive ? "+" : "−"}${formatINR(Math.abs(netBalance), { decimals: 2 })}`}
        </p>
        <p className="mt-1 text-xs font-medium text-muted">
          {isSettled
            ? "All settled up"
            : isPositive
              ? "Owed to you overall"
              : "You owe overall"}
        </p>
      </div>

      <div className="p-5">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-muted">
            You are owed
          </p>
          <ArrowDownLeft size={16} className="text-sage" />
        </div>
        <p className="money mt-2 font-display text-2xl font-medium text-sage">
          {formatINR(owed, { decimals: 2 })}
        </p>
        <p className="mt-1 text-xs text-muted">Incoming from group</p>
      </div>

      <div className="p-5">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-muted">
            You owe
          </p>
          <ArrowUpRight size={16} className="text-terracotta" />
        </div>
        <p className="money mt-2 font-display text-2xl font-medium text-terracotta">
          {formatINR(owe, { decimals: 2 })}
        </p>
        <p className="mt-1 text-xs text-muted">Outgoing to group</p>
      </div>
    </div>
  );
}

export default BalanceHero;
