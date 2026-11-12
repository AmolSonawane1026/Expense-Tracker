'use client';

import React from 'react';
import { IBudget } from '@/types/expense';
import { formatCurrency } from '@/lib/utils';
import { Target, AlertCircle, Plus, Trash2 } from 'lucide-react';

interface BudgetTrackerProps {
  budgets: IBudget[];
  onOpenBudgetModal: () => void;
  onDeleteBudget: (id: string) => void;
}

export default function BudgetTracker({
  budgets,
  onOpenBudgetModal,
  onDeleteBudget,
}: BudgetTrackerProps) {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Target className="h-4 w-4 text-indigo-500" />
            Monthly Category Budgets
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400">Track and avoid overspending</p>
        </div>
        <button
          type="button"
          onClick={onOpenBudgetModal}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 border border-indigo-200/60 dark:border-indigo-800/40 transition cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
          <span>Set Budget</span>
        </button>
      </div>

      {!budgets || budgets.length === 0 ? (
        <div className="text-center py-8 border border-dashed border-slate-200 dark:border-zinc-800 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-zinc-400">No monthly budgets set yet.</p>
          <button
            type="button"
            onClick={onOpenBudgetModal}
            className="mt-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            Create your first budget limit
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {budgets.map((b) => {
            const spent = b.spent || 0;
            const percentage = b.percentage || 0;
            const isExceeded = percentage >= 100;
            const isWarning = percentage >= 75 && !isExceeded;

            const barColor = isExceeded
              ? 'bg-rose-500'
              : isWarning
              ? 'bg-amber-500'
              : 'bg-emerald-500';

            const badgeBg = isExceeded
              ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/40'
              : isWarning
              ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/40'
              : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40';

            return (
              <div
                key={b._id}
                className="bg-slate-50/80 dark:bg-zinc-800/50 border border-slate-200/70 dark:border-zinc-700/60 rounded-xl p-4 flex flex-col justify-between group hover:border-slate-300 dark:hover:border-zinc-600 transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-semibold text-sm text-slate-900 dark:text-zinc-100 truncate">
                      {b.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteBudget(b._id)}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition cursor-pointer"
                      title="Remove budget"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-500 dark:text-zinc-400">
                      Spent: <strong className="text-slate-900 dark:text-white font-semibold">{formatCurrency(spent)}</strong>
                    </span>
                    <span className="text-slate-500 dark:text-zinc-400">
                      Limit: <strong className="text-slate-700 dark:text-zinc-300 font-semibold">{formatCurrency(b.monthlyLimit)}</strong>
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-slate-200/80 dark:bg-zinc-700/60 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                      style={{ width: `${Math.min(100, percentage)}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-200/70 dark:border-zinc-700/40">
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${badgeBg} flex items-center gap-1`}
                  >
                    {isExceeded && <AlertCircle className="h-3 w-3" />}
                    {percentage}% used
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                    {isExceeded
                      ? `${formatCurrency(spent - b.monthlyLimit)} over`
                      : `${formatCurrency(b.monthlyLimit - spent)} left`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
