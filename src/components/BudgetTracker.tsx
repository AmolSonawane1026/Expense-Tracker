'use client';

import React from 'react';
import Link from 'next/link';
import { IBudget, BudgetSummary } from '@/types/expense';
import { formatCurrency } from '@/lib/utils';
import { Target, AlertCircle, Plus, Trash2, Edit2, List } from 'lucide-react';

interface BudgetTrackerProps {
  budgets: IBudget[];
  budgetSummary?: BudgetSummary | null;
  isLoading?: boolean;
  onOpenBudgetModal: () => void;
  onEditBudget: (budget: IBudget) => void;
  onDeleteBudget: (id: string) => Promise<void>;
}

export default function BudgetTracker({
  budgets,
  budgetSummary,
  isLoading = false,
  onOpenBudgetModal,
  onEditBudget,
  onDeleteBudget,
}: BudgetTrackerProps) {
  return (
    <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <Target className="h-4 w-4 text-neutral-400 dark:text-neutral-500" />
            Monthly Category Budgets
            {budgets && budgets.length > 0 && (
              <span className="text-[11px] font-medium tabular-nums px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-[#1A1D24] border border-neutral-200/80 dark:border-[#262A33] text-neutral-600 dark:text-neutral-300">
                {budgets.length}
              </span>
            )}
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
            {budgetSummary && budgetSummary.inHandSalary > 0 && budgets && budgets.length > 0 ? (
              <>
                Budgeted {formatCurrency(budgetSummary.totalBudgetCap)} of{' '}
                {formatCurrency(budgetSummary.inHandSalary)} &middot;{' '}
                <span
                  className={
                    budgetSummary.remainingAfterBudgets < 0
                      ? 'text-rose-600 dark:text-rose-400 font-medium'
                      : 'text-emerald-700 dark:text-emerald-400 font-medium'
                  }
                >
                  {budgetSummary.remainingAfterBudgets < 0
                    ? `Over by ${formatCurrency(Math.abs(budgetSummary.remainingAfterBudgets))}`
                    : `${formatCurrency(budgetSummary.remainingAfterBudgets)} unallocated`}
                </span>
              </>
            ) : (
              'Track spending caps across categories for the selected cycle'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/budgets"
            className="h-8 flex items-center gap-1.5 px-3 rounded-lg text-xs font-medium text-neutral-700 dark:text-neutral-200 bg-white dark:bg-[#181B20] hover:bg-neutral-50 dark:hover:bg-[#1E222A] border border-neutral-200 dark:border-[#262A33] cursor-pointer"
          >
            <List className="h-3.5 w-3.5 text-neutral-500 dark:text-neutral-400" />
            <span>View All{budgets && budgets.length > 0 ? ` (${budgets.length})` : ''}</span>
          </Link>
          <button
            type="button"
            onClick={onOpenBudgetModal}
            className="h-8 flex items-center gap-1.5 px-3 rounded-lg text-xs font-medium bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-neutral-100 dark:hover:bg-neutral-200 dark:text-neutral-950 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Set Budget</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-10 text-center text-xs text-neutral-500 dark:text-neutral-400">
          Loading budgets...
        </div>
      ) : !budgets || budgets.length === 0 ? (
        <div className="text-center py-8 border border-dashed border-neutral-200 dark:border-[#262A33] rounded-lg">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            No monthly budgets set yet.
          </p>
          <button
            type="button"
            onClick={onOpenBudgetModal}
            className="mt-2 text-xs font-medium text-neutral-900 dark:text-neutral-100 hover:underline cursor-pointer"
          >
            Create your first budget limit
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {budgets.map((b) => {
            const spent = b.spent || 0;
            const percentage = b.percentage || 0;
            const isExceeded = percentage >= 100;
            const isWarning = percentage >= 75 && !isExceeded;

            const barColor = isExceeded
              ? 'bg-rose-600 dark:bg-rose-500'
              : isWarning
              ? 'bg-amber-500'
              : 'bg-emerald-600 dark:bg-emerald-500';

            const statusColor = isExceeded
              ? 'text-rose-600 dark:text-rose-400'
              : isWarning
              ? 'text-amber-600 dark:text-amber-400'
              : 'text-emerald-700 dark:text-emerald-400';

            return (
              <div
                key={b._id}
                className="bg-neutral-50/70 dark:bg-[#16191F] border border-neutral-200/80 dark:border-[#232730] rounded-lg p-3.5 flex flex-col justify-between group hover:border-neutral-300 dark:hover:border-[#323846]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="min-w-0">
                      <span className="font-medium text-sm text-neutral-900 dark:text-neutral-100 truncate block">
                        {b.category}
                      </span>
                      {b.subCategory && (
                        <span className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate block mt-0.5">
                          {b.subCategory}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditBudget(b)}
                        className="opacity-80 sm:opacity-60 group-hover:opacity-100 p-1 rounded hover:bg-neutral-200/70 dark:hover:bg-[#232730] text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                        title="Edit budget"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBudget(b._id)}
                        className="opacity-80 sm:opacity-60 group-hover:opacity-100 p-1 rounded hover:bg-neutral-200/70 dark:hover:bg-[#232730] text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                        title="Remove budget"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between flex-wrap gap-x-3 gap-y-1 text-xs mb-2 tabular-nums">
                    <span className="text-neutral-500 dark:text-neutral-400">
                      Spent:{' '}
                      <strong className="text-neutral-900 dark:text-neutral-100 font-semibold">
                        {formatCurrency(spent)}
                      </strong>
                    </span>
                    <span className="text-neutral-500 dark:text-neutral-400">
                      Cap:{' '}
                      <strong className="text-neutral-700 dark:text-neutral-300 font-medium">
                        {formatCurrency(b.monthlyLimit)}
                      </strong>
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-neutral-200/80 dark:bg-[#232730] h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${Math.min(100, percentage)}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-neutral-200/70 dark:border-[#232730] tabular-nums">
                  <span className={`text-[11px] font-medium flex items-center gap-1 ${statusColor}`}>
                    {isExceeded && <AlertCircle className="h-3 w-3" />}
                    {percentage}% used
                  </span>
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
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
