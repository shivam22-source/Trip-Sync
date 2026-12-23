import { ArrowDownLeft, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { formatINR } from "../../utils/format";

function SettlementSummary({ settlements = [], onSettle, settlingId, currentUserId }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="border-b border-line px-5 py-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-muted">
          Payment plan
        </p>
        <h2 className="mt-0.5 font-display text-xl font-medium text-ink">
          Who settles with whom
        </h2>
      </div>

      {settlements.length ? (
        <div className="divide-y divide-line-subtle">
          {settlements.map((settlement) => {
            if (!settlement?.from?.userId || !settlement?.to?.userId) return null;
            const isPayer =
              settlement.from.userId.toString() === currentUserId?.toString();

            return (
              <div
                key={settlement.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                      isPayer
                        ? "bg-terracotta-soft text-terracotta"
                        : "bg-sage-soft text-sage"
                    }`}
                  >
                    {isPayer ? (
                      <ArrowUpRight size={16} />
                    ) : (
                      <ArrowDownLeft size={16} />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {isPayer
                        ? `Pay ${settlement.to.name}`
                        : `${settlement.from.name} pays you`}
                    </p>
                    <p className="text-xs text-muted">
                      {isPayer ? "You owe this transfer" : "Incoming transfer"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <p
                    className={`money rounded-full px-3 py-1.5 text-sm font-semibold ${
                      isPayer
                        ? "bg-terracotta-soft text-terracotta"
                        : "bg-sage-soft text-sage"
                    }`}
                  >
                    {formatINR(settlement.amount, { decimals: 2 })}
                  </p>
                  {isPayer && (
                    <button
                      type="button"
                      onClick={() => onSettle(settlement)}
                      disabled={settlingId === settlement.id}
                      className="h-9 rounded-[10px] bg-alpine px-3.5 text-xs font-semibold text-white transition hover:bg-alpine-hover disabled:opacity-60"
                    >
                      {settlingId === settlement.id ? "Saving…" : "Mark paid"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex items-center gap-2.5 px-5 py-5 text-sm text-muted">
          <CheckCircle2 size={17} className="text-sage" />
          Everything is balanced right now.
        </div>
      )}
    </section>
  );
}

export default SettlementSummary;
