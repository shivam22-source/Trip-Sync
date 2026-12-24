import {
  CircleDollarSign,
  Hotel,
  Image,
  Pencil,
  Plane,
  ReceiptIndianRupee,
  Trash2,
  Utensils,
} from "lucide-react";
import { formatINR } from "../../utils/format";

const categoryIcons = {
  Flights: Plane,
  Food: Utensils,
  Hotel,
  Misc: CircleDollarSign,
};

function ExpenseCard({ expense, canManage = false, onEdit, onDelete, isDeleting = false }) {
  const Icon = categoryIcons[expense.category] || ReceiptIndianRupee;

  return (
    <article className="flex min-h-14 flex-col gap-3 border-b border-line-subtle px-5 py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-paper-sunk text-alpine">
          <Icon size={18} strokeWidth={1.8} />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-ink">
              {expense.description}
            </h3>
            <span className="rounded-full bg-paper-sunk px-2 py-0.5 text-[11px] font-semibold text-muted">
              {expense.category}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            Paid by <span className="font-medium text-ink-secondary">{expense.paidBy}</span>
            <span className="mx-1.5 text-line-strong">·</span>
            <span className="money">{expense.date}</span>
          </p>
          {(expense.receiptName || expense.receiptImage) &&
            (expense.receiptImage ? (
              <a
                href={expense.receiptImage}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-alpine underline-offset-2 hover:underline"
              >
                <Image size={13} />
                {expense.receiptName || "View receipt"}
              </a>
            ) : (
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-faint">
                <Image size={13} />
                {expense.receiptName}
              </p>
            ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-1.5 sm:shrink-0 sm:text-right">
        <div>
          <p className="money text-base font-semibold text-ink">
            {formatINR(expense.amount, { decimals: 2 })}
          </p>
          {expense.myShare !== null && (
            <p className="money mt-0.5 text-xs font-medium text-muted">
              Your share {formatINR(expense.myShare, { decimals: 2 })}
            </p>
          )}
        </div>
        {canManage && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit?.(expense)}
              aria-label={`Edit ${expense.description}`}
              className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-paper text-ink-secondary transition hover:border-line-strong hover:text-ink"
            >
              <Pencil size={13} />
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => onDelete?.(expense)}
              aria-label={`Delete ${expense.description}`}
              className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-paper text-terracotta transition hover:border-terracotta-line hover:bg-terracotta-soft disabled:opacity-50"
            >
              <Trash2 size={13} />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

export default ExpenseCard;
