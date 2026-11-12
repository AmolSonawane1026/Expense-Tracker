'use client';

import React from 'react';
import { ArrowUpRight, ArrowDownRight, Wallet, Percent } from 'lucide-react';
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
      <div className="bg-slate-800/60 border border-slate-700/60 backdrop-blur-sm rounded-2xl p-5 shadow-lg relative overflow-hidden group hover:border-slate-600 transition">
        <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-bl-full pointer-events-none group-hover:scale-110 transition-transform" />
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Net Balance</span>
          <div className="p-2 rounded-xl bg-slate-700/50 text-emerald-400 border border-slate-600/50">
            <Wallet className="h-4 w-4" />
          </div>
        </div>
        <div className="space-y-1">
          <h3
            className={`text-2xl font-bold tracking-tight ${
              isPositiveBalance ? 'text-white' : 'text-rose-400'
            }`}
          >
            {formatCurrency(totalBalance)}
          </h3>
          <p className="text-xs text-slate-400">
            {transactionCount} total recorded transactions
          </p>
        </div>
      </div>

      {/* Total Income Card */}
      <div className="bg-slate-800/60 border border-slate-700/60 backdrop-blur-sm rounded-2xl p-5 shadow-lg relative overflow-hidden group hover:border-emerald-500/40 transition">
        <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-bl-full pointer-events-none group-hover:scale-110 transition-transform" />
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Total Income</span>
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <ArrowUpRight className="h-4 w-4" />
          </div>
        </div>
        <div className="space-y-1">
          <h3 className="text-2xl font-bold tracking-tight text-emerald-400">
            +{formatCurrency(totalIncome)}
          </h3>
          <p className="text-xs text-slate-400">All earnings & revenue</p>
        </div>
      </div>

      {/* Total Expenses Card */}
      <div className="bg-slate-800/60 border border-slate-700/60 backdrop-blur-sm rounded-2xl p-5 shadow-lg relative overflow-hidden group hover:border-rose-500/40 transition">
        <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/10 rounded-bl-full pointer-events-none group-hover:scale-110 transition-transform" />
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Total Expenses</span>
          <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <ArrowDownRight className="h-4 w-4" />
          </div>
        </div>
        <div className="space-y-1">
          <h3 className="text-2xl font-bold tracking-tight text-rose-400">
            -{formatCurrency(totalExpense)}
          </h3>
          <p className="text-xs text-slate-400">All spendings & outflows</p>
        </div>
      </div>

      {/* Savings Rate Card */}
      <div className="bg-slate-800/60 border border-slate-700/60 backdrop-blur-sm rounded-2xl p-5 shadow-lg relative overflow-hidden group hover:border-indigo-500/40 transition">
        <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-bl-full pointer-events-none group-hover:scale-110 transition-transform" />
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Savings Rate</span>
          <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Percent className="h-4 w-4" />
          </div>
        </div>
        <div className="space-y-1">
          <h3 className="text-2xl font-bold tracking-tight text-indigo-300">
            {savingsRate}%
          </h3>
          <div className="w-full bg-slate-700/60 h-1.5 rounded-full overflow-hidden mt-1">
            <div
              className="bg-indigo-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, savingsRate))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

