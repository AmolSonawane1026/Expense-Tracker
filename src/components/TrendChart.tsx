'use client';

import React from 'react';
import { formatCurrency } from '@/lib/utils';
import { TrendingUp } from 'lucide-react';

interface MonthlyTrend {
  month: string;
  income: number;
  expense: number;
  net: number;
}

interface TrendChartProps {
  trends: MonthlyTrend[];
  isLoading?: boolean;
}

export default function TrendChart({ trends, isLoading = false }: TrendChartProps) {
  if (isLoading) {
    return (
      <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-5 flex flex-col justify-between min-h-[290px] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="space-y-1.5">
          <div className="h-4 w-36 rounded bg-neutral-100 dark:bg-[#1B1F27]" />
          <div className="h-3 w-44 rounded bg-neutral-100 dark:bg-[#1B1F27]" />
        </div>
        <div className="flex-1 flex items-center justify-center text-xs text-neutral-400 dark:text-neutral-500">
          Loading monthly trends...
        </div>
      </div>
    );
  }

  if (!trends || trends.length === 0) {
    return (
      <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-6 flex flex-col items-center justify-center min-h-[290px] text-center shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="p-2.5 bg-neutral-100 dark:bg-[#181B20] border border-neutral-200 dark:border-[#262A33] rounded-lg mb-3 text-neutral-400">
          <TrendingUp className="h-5 w-5" />
        </div>
        <h4 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
          No Trend History Yet
        </h4>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-xs">
          Monthly salary and expense history will populate here automatically.
        </p>
      </div>
    );
  }

  const maxVal = Math.max(...trends.map((t) => Math.max(t.income, t.expense)), 100);

  return (
    <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-4 sm:p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Salary vs Expense Trend
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            6-month cash-flow comparison
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-500" />
            <span className="text-neutral-600 dark:text-neutral-300 font-medium">Salary</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-600 dark:bg-rose-500" />
            <span className="text-neutral-600 dark:text-neutral-300 font-medium">Expense</span>
          </div>
        </div>
      </div>

      <div className="relative pt-6 pb-1">
        {/* Subtle horizontal reference gridlines */}
        <div className="pointer-events-none absolute inset-x-0 top-6 bottom-8 flex flex-col justify-between">
          <div className="border-t border-dashed border-neutral-200/80 dark:border-[#22262E]" />
          <div className="border-t border-dashed border-neutral-200/80 dark:border-[#22262E]" />
          <div className="border-t border-dashed border-neutral-200/80 dark:border-[#22262E]" />
        </div>

        <div className="relative grid grid-cols-6 gap-1.5 sm:gap-4 items-end h-44 border-b border-neutral-200 dark:border-[#22262E] pb-2">
          {trends.map((t, idx) => {
            const incomeHeight = Math.max(3, Math.round((t.income / maxVal) * 100));
            const expenseHeight = Math.max(3, Math.round((t.expense / maxVal) * 100));

            return (
              <div key={idx} className="flex flex-col items-center gap-2 group h-full justify-end min-w-0">
                {/* Net Badge on hover */}
                <div className="hidden sm:block opacity-0 group-hover:opacity-100 text-[10px] font-medium tabular-nums px-2 py-0.5 rounded-md bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 pointer-events-none whitespace-nowrap shadow-sm">
                  Net: {formatCurrency(t.net)}
                </div>

                {/* Bars side by side */}
                <div className="flex items-end gap-1 sm:gap-1.5 w-full justify-center h-32">
                  <div
                    className="w-2.5 sm:w-3.5 bg-emerald-600/90 hover:bg-emerald-600 dark:bg-emerald-500/90 dark:hover:bg-emerald-400 rounded-t-[3px] cursor-pointer"
                    style={{ height: `${incomeHeight}%` }}
                    title={`Salary / Income: ${formatCurrency(t.income)}`}
                  />
                  <div
                    className="w-2.5 sm:w-3.5 bg-rose-600/85 hover:bg-rose-600 dark:bg-rose-500/85 dark:hover:bg-rose-400 rounded-t-[3px] cursor-pointer"
                    style={{ height: `${expenseHeight}%` }}
                    title={`Expense: ${formatCurrency(t.expense)}`}
                  />
                </div>

                {/* Month label */}
                <span className="text-[10px] sm:text-[11px] font-medium text-neutral-500 dark:text-neutral-400 group-hover:text-neutral-900 dark:group-hover:text-neutral-100 whitespace-nowrap">
                  {t.month}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
