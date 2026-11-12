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
}

export default function TrendChart({ trends }: TrendChartProps) {
  if (!trends || trends.length === 0) {
    return (
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[300px] text-center shadow-sm">
        <div className="p-3 bg-slate-100 dark:bg-zinc-800 rounded-full mb-3 text-slate-400">
          <TrendingUp className="h-6 w-6" />
        </div>
        <h4 className="text-sm font-semibold text-slate-800 dark:text-zinc-200">No Trend History Yet</h4>
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 max-w-xs">
          Monthly income and expense history will populate here automatically.
        </p>
      </div>
    );
  }

  // Find max value to scale chart bars nicely
  const maxVal = Math.max(
    ...trends.map((t) => Math.max(t.income, t.expense)),
    100
  );

  return (
    <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-6 flex flex-col justify-between shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Income vs Expense Trend</h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400">Monthly financial comparison</p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <span className="text-slate-600 dark:text-zinc-300 font-medium">Income</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            <span className="text-slate-600 dark:text-zinc-300 font-medium">Expense</span>
          </div>
        </div>
      </div>

      <div className="pt-6 pb-2">
        <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-44 border-b border-slate-200 dark:border-zinc-800 pb-2">
          {trends.map((t, idx) => {
            const incomeHeight = Math.max(4, Math.round((t.income / maxVal) * 100));
            const expenseHeight = Math.max(4, Math.round((t.expense / maxVal) * 100));

            return (
              <div key={idx} className="flex flex-col items-center gap-2 group h-full justify-end">
                {/* Net Badge on hover */}
                <div className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-900 dark:bg-zinc-800 text-white pointer-events-none whitespace-nowrap shadow-md">
                  Net: {formatCurrency(t.net)}
                </div>

                {/* Bars side by side */}
                <div className="flex items-end gap-1.5 w-full justify-center h-32">
                  {/* Income bar */}
                  <div
                    className="w-3 sm:w-3.5 bg-emerald-500 hover:bg-emerald-400 rounded-t-sm transition-all duration-300 cursor-pointer"
                    style={{ height: `${incomeHeight}%` }}
                    title={`Income: ${formatCurrency(t.income)}`}
                  />
                  {/* Expense bar */}
                  <div
                    className="w-3 sm:w-3.5 bg-rose-500 hover:bg-rose-400 rounded-t-sm transition-all duration-300 cursor-pointer"
                    style={{ height: `${expenseHeight}%` }}
                    title={`Expense: ${formatCurrency(t.expense)}`}
                  />
                </div>

                {/* Month label */}
                <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 group-hover:text-slate-900 dark:group-hover:text-white transition">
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
