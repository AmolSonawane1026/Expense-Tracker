'use client';

import React from 'react';
import { Wallet, PlusCircle, Database, Sparkles, Download, PieChart } from 'lucide-react';

interface NavbarProps {
  dbStatus: 'connected' | 'connecting' | 'disconnected';
  onAddClick: () => void;
  onBudgetClick: () => void;
  onSeedClick: () => void;
  onExportClick: () => void;
  isSeeding: boolean;
}

export default function Navbar({
  dbStatus,
  onAddClick,
  onBudgetClick,
  onSeedClick,
  onExportClick,
  isSeeding,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Wallet className="h-5 w-5 text-slate-950 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              ExpenseFlow
              <span className="text-xs px-2 py-0.5 font-medium rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Personal
              </span>
            </h1>
            <p className="text-xs text-slate-400 hidden sm:block">Next.js & MongoDB Expense Manager</p>
          </div>
        </div>

        {/* Database status and actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* DB Status Badge */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
              dbStatus === 'connected'
                ? 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300'
                : dbStatus === 'connecting'
                ? 'bg-amber-950/60 border-amber-800/80 text-amber-300'
                : 'bg-rose-950/60 border-rose-800/80 text-rose-300'
            }`}
            title={
              dbStatus === 'connected'
                ? 'MongoDB Connected'
                : dbStatus === 'connecting'
                ? 'Checking MongoDB connection...'
                : 'MongoDB Disconnected. Check .env.local'
            }
          >
            <Database className="h-3.5 w-3.5" />
            <span
              className={`h-2 w-2 rounded-full ${
                dbStatus === 'connected'
                  ? 'bg-emerald-400 animate-pulse'
                  : dbStatus === 'connecting'
                  ? 'bg-amber-400 animate-ping'
                  : 'bg-rose-400'
              }`}
            />
            <span className="hidden md:inline capitalize">{dbStatus}</span>
          </div>

          {/* Seed Demo Button */}
          <button
            onClick={onSeedClick}
            disabled={isSeeding}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition shadow-sm disabled:opacity-50"
            title="Populate sample expenses and budgets"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">{isSeeding ? 'Seeding...' : 'Demo Data'}</span>
          </button>

          {/* Export CSV */}
          <button
            onClick={onExportClick}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition shadow-sm"
            title="Download CSV"
          >
            <Download className="h-3.5 w-3.5 text-blue-400" />
            <span className="hidden sm:inline">Export</span>
          </button>

          {/* Budget Setup Button */}
          <button
            onClick={onBudgetClick}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 transition shadow-sm"
          >
            <PieChart className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Budgets</span>
          </button>

          {/* Add Transaction Primary CTA */}
          <button
            onClick={onAddClick}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <PlusCircle className="h-4 w-4 stroke-[2.5]" />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>
    </header>
  );
}

