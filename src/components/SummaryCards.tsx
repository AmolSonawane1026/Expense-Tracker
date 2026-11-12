'use client';

import React from 'react';
import { ArrowUpRight, ArrowDownRight, Wallet, TrendingUp } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface SummaryCardsProps {
  totalBalance: number;
  totalIncome: number;
  totalExpense: number;
  savingsRate: number;
  transactionCount: number;
}

export default function SummaryCards({
  totalBalance,
  totalIncome,
  totalExpense,
  savingsRate,
  transactionCount,
}: SummaryCardsProps) {
  const isPositiveBalance = totalBalance >= 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Net Balance Card */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Net Balance
          </span>
          <div className="p-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200">
            <Wallet className="h-4 w-4" />
          </div>
        </div>
        <div className="space-y-1">
          <h3
            className={`text-2xl font-bold tracking-tight ${
              isPositiveBalance
                ? 'text-slate-900 dark:text-white'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCurrency(totalBalance)}
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            {transactionCount} transactions recorded
          </p>
        </div>
      </div>

      {/* Total Income Card */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Total Income
          </span>
          <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
            <ArrowUpRight className="h-4 w-4 stroke-[2.5]" />
          </div>
        </div>
        <div className="space-y-1">
          <h3 className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
            +{formatCurrency(totalIncome)}
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400">Total earnings & revenue</p>
        </div>
      </div>

      {/* Total Expenses Card */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Total Expenses
          </span>
          <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400">
            <ArrowDownRight className="h-4 w-4 stroke-[2.5]" />
          </div>
        </div>
        <div className="space-y-1">
          <h3 className="text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
            -{formatCurrency(totalExpense)}
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400">Total spendings & outflows</p>
        </div>
      </div>

      {/* Savings Rate Card */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Savings Rate
          </span>
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
            <TrendingUp className="h-4 w-4" />
          </div>
        </div>
        <div className="space-y-1">
          <h3 className="text-2xl font-bold tracking-tight text-indigo-600 dark:text-indigo-400">
            {savingsRate}%
          </h3>
          <div className="w-full bg-slate-100 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden mt-1">
            <div
              className="bg-indigo-600 dark:bg-indigo-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, savingsRate))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
