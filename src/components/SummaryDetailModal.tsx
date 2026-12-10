'use client';

import React, { useMemo } from 'react';
import { IBudget, IExpense, PAYMENT_METHODS } from '@/types/expense';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  X,
  CheckCircle2,
  Clock,
  Calendar,
  CreditCard,
  Edit2,
  Plus,
  Check,
} from 'lucide-react';

export type SummaryDetailMode = 'paid' | 'pending';

interface SummaryDetailModalProps {
  isOpen: boolean;
  mode: SummaryDetailMode | null;
  onClose: () => void;
  cycleLabel: string;
  inHandSalary: number;
  totalPaid: number;
  totalPending: number;
  transactions: IExpense[];
  budgets: IBudget[];
  isLoadingTransactions?: boolean;
  onEditExpense?: (expense: IExpense) => void;
  onPayBudget?: (category: string) => void;
}

const PAYMENT_LABEL_MAP: Record<string, string> = Object.fromEntries(
  PAYMENT_METHODS.map((pm) => [pm.value, pm.label])
);

export default function SummaryDetailModal({
  isOpen,
  mode,
  onClose,
  cycleLabel,
  inHandSalary,
  totalPaid,
  totalPending,
  transactions,
  budgets,
  isLoadingTransactions = false,
  onEditExpense,
  onPayBudget,
}: SummaryDetailModalProps) {
  const paidExpenses = useMemo(() => {
    return transactions
      .filter((t) => t.type !== 'income' && t.status !== 'note')
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions]);

  const { unpaidBudgets, settledBudgets } = useMemo(() => {
    const unpaid: Array<IBudget & { spentAmount: number; remainingDue: number; pct: number }> = [];
    const settled: Array<IBudget & { spentAmount: number }> = [];

    for (const b of budgets) {
      const spentAmount = b.spent || 0;
      const remainingDue = Math.max(0, b.monthlyLimit - spentAmount);
      const pct = b.monthlyLimit > 0 ? Math.min(100, Math.round((spentAmount / b.monthlyLimit) * 100)) : 0;

      if (remainingDue > 0) {
        unpaid.push({ ...b, spentAmount, remainingDue, pct });
      } else {
        settled.push({ ...b, spentAmount });
      }
    }

    unpaid.sort((a, b) => b.remainingDue - a.remainingDue);
    return { unpaidBudgets: unpaid, settledBudgets: settled };
  }, [budgets]);

  if (!isOpen || !mode) return null;

  const shortCycle = cycleLabel.split(' (')[0] || cycleLabel;
  const isPaidMode = mode === 'paid';
  const salarySharePct =
    inHandSalary > 0
      ? Math.round(((isPaidMode ? totalPaid : totalPending) / inHandSalary) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#262A33] rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-neutral-200 dark:border-[#22262E] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`h-9 w-9 rounded-xl flex items-center justify-center border shrink-0 ${
                isPaidMode
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200/70 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200/70 dark:border-amber-900/50 text-amber-600 dark:text-amber-400'
              }`}
            >
              {isPaidMode ? (
                <CheckCircle2 className="h-4.5 w-4.5" />
              ) : (
                <Clock className="h-4.5 w-4.5" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                {isPaidMode ? `Paid Expenses — ${shortCycle}` : `Pending / Due — ${shortCycle}`}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                {isPaidMode
                  ? 'Detailed breakdown of all paid expenses in this cycle'
                  : 'Remaining unpaid amounts across your monthly budgets'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#1E222A] cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="px-4 sm:px-6 py-3.5 bg-neutral-50/70 dark:bg-[#0F1115] border-b border-neutral-200 dark:border-[#22262E] grid grid-cols-3 gap-2 sm:gap-3 text-xs tabular-nums shrink-0">
          <div>
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">
              {isPaidMode ? 'Total Paid' : 'Total Pending / Due'}
            </span>
            <strong
              className={`text-sm font-semibold ${
                isPaidMode
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {formatCurrency(isPaidMode ? totalPaid : totalPending)}
            </strong>
          </div>
          <div>
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">
              {isPaidMode ? 'Paid Records' : 'Unpaid Budgets'}
            </span>
            <strong className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {isPaidMode
                ? `${paidExpenses.length} ${paidExpenses.length === 1 ? 'expense' : 'expenses'}`
                : `${unpaidBudgets.length} of ${budgets.length}`}
            </strong>
          </div>
          <div className="text-right">
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">
              {inHandSalary > 0 ? 'Share of In-Hand' : 'Cycle Salary'}
            </span>
            <strong className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {inHandSalary > 0 ? `${salarySharePct}%` : 'Not set'}
            </strong>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto overflow-x-hidden flex-1 space-y-3">
          {isPaidMode ? (
            isLoadingTransactions ? (
              <div className="py-10 text-center text-xs text-neutral-500 dark:text-neutral-400">
                Loading paid expenses...
              </div>
            ) : paidExpenses.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-neutral-200 dark:border-[#262A33] rounded-xl">
                <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                  No paid expenses recorded yet
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                  Expenses added for {shortCycle} will appear here with full details.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-neutral-100 dark:divide-[#1D2129] border border-neutral-200 dark:border-[#232730] rounded-xl overflow-hidden">
                {paidExpenses.map((expense) => {
                  const shareOfPaid =
                    totalPaid > 0 ? Math.round((expense.amount / totalPaid) * 100) : 0;
                  const paymentLabel =
                    PAYMENT_LABEL_MAP[expense.paymentMethod] || expense.paymentMethod;
                  const showTitleSub =
                    expense.title &&
                    expense.title.trim().toLowerCase() !==
                      expense.category.trim().toLowerCase();

                  return (
                    <div
                      key={expense._id}
                      className="flex items-start justify-between gap-4 px-4 py-3.5 bg-white dark:bg-[#121417] hover:bg-neutral-50/70 dark:hover:bg-[#16191F]"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                            {expense.category}
                          </span>
                          {showTitleSub && (
                            <span className="text-[11px] px-2 py-0.5 rounded bg-neutral-100 dark:bg-[#1C2027] text-neutral-600 dark:text-neutral-300 truncate max-w-[220px]">
                              {expense.title}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Calendar className="h-3 w-3" />
                            {formatDate(expense.date)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <CreditCard className="h-3 w-3" />
                            {paymentLabel}
                          </span>
                          {expense.notes && (
                            <span className="text-neutral-400 dark:text-neutral-500 truncate max-w-[240px]">
                              {expense.notes}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right tabular-nums">
                          <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                            {formatCurrency(expense.amount)}
                          </div>
                          <div className="text-[11px] text-neutral-400 dark:text-neutral-500">
                            {shareOfPaid}% of paid
                          </div>
                        </div>
                        {onEditExpense && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onEditExpense(expense);
                            }}
                            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#1E222A] cursor-pointer"
                            title="Edit expense"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : unpaidBudgets.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-neutral-200 dark:border-[#262A33] rounded-xl">
              <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                All active budgets are settled
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                There is no remaining unpaid amount across your budgets in {shortCycle}.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                {unpaidBudgets.map((b) => (
                  <div
                    key={b._id}
                    className="p-4 rounded-xl border border-neutral-200 dark:border-[#232730] bg-white dark:bg-[#15181E] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                          {b.category}
                        </h4>
                        {b.subCategory && (
                          <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                            {b.subCategory}
                          </p>
                        )}
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums mt-0.5">
                          Budget Limit: {formatCurrency(b.monthlyLimit)} &middot; Paid:{' '}
                          {formatCurrency(b.spentAmount)}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right tabular-nums">
                          <div className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                            {formatCurrency(b.remainingDue)} due
                          </div>
                          <div className="text-[11px] text-neutral-400 dark:text-neutral-500">
                            {b.pct}% paid
                          </div>
                        </div>
                        {onPayBudget && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onPayBudget(b.category);
                            }}
                            className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg text-xs font-medium bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-neutral-100 dark:hover:bg-neutral-200 dark:text-neutral-950 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5 stroke-[2.2]" />
                            <span>Pay</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="w-full h-1.5 rounded-full bg-neutral-100 dark:bg-[#22262E] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
                        style={{ width: `${b.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {settledBudgets.length > 0 && (
                <div className="pt-2">
                  <div className="px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-[#16191F] border border-neutral-200/80 dark:border-[#232730] flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                      <Check className="h-3.5 w-3.5" />
                      {settledBudgets.length} settled{' '}
                      {settledBudgets.length === 1 ? 'budget' : 'budgets'}
                    </span>
                    <span className="truncate max-w-full">
                      {settledBudgets.map((b) => b.category).join(', ')}
                    </span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-neutral-200 dark:border-[#22262E] bg-neutral-50/50 dark:bg-[#0F1115] flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 text-xs font-medium rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-neutral-100 dark:hover:bg-neutral-200 dark:text-neutral-950 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

