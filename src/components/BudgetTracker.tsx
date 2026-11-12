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
    <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Target className="h-4 w-4 text-indigo-400" />
            Monthly Category Budgets
          </h3>
          <p className="text-xs text-slate-400">Track and avoid overspending</p>
        </div>
        <button
          onClick={onOpenBudgetModal}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600 transition"
        >
          <Plus className="h-3.5 w-3.5 text-emerald-400" />
          <span>Set Budget</span>
        </button>
      </div>

      {!budgets || budgets.length === 0 ? (
        <div className="text-center py-6 border border-dashed border-slate-700 rounded-xl">
          <p className="text-xs text-slate-400">No monthly budgets set yet.</p>
          <button
            onClick={onOpenBudgetModal}
            className="mt-2 text-xs font-medium text-emerald-400 hover:text-emerald-300 underline"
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
              ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
              : isWarning
              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';

            return (
              <div
                key={b._id}
                className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 flex flex-col justify-between group hover:border-slate-600 transition shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-semibold text-sm text-slate-200 truncate">
                      {b.category}
                    </span>
                    <button
                      onClick={() => onDeleteBudget(b._id)}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-rose-400 transition"
                      title="Remove budget"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-400">
                      Spent: <strong className="text-white">{formatCurrency(spent)}</strong>
                    </span>
                    <span className="text-slate-400">
                      Limit: <strong className="text-slate-300">{formatCurrency(b.monthlyLimit)}</strong>
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-slate-700/60 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                      style={{ width: `${Math.min(100, percentage)}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-700/50">
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${badgeBg} flex items-center gap-1`}
                  >
                    {isExceeded && <AlertCircle className="h-3 w-3" />}
                    {percentage}% used
                  </span>
                  <span className="text-[11px] text-slate-400">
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

