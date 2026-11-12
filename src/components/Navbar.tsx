'use client';

import React from 'react';
import { Wallet, Plus, Sun, Moon, Download, Sparkles, LogOut, User as UserIcon } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';

interface NavbarProps {
  onAddClick: () => void;
  onBudgetClick: () => void;
  onSeedClick: () => void;
  onExportClick: () => void;
  isSeeding: boolean;
}

export default function Navbar({
  onAddClick,
  onBudgetClick,
  onSeedClick,
  onExportClick,
  isSeeding,
}: NavbarProps) {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/90 backdrop-blur-md transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand / Logo */}
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
            <Wallet className="h-4.5 w-4.5 stroke-[2.2]" />
          </div>
          <span className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            ExpenseFlow
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Quick Demo Data Seed */}
          <button
            type="button"
            onClick={onSeedClick}
            disabled={isSeeding}
            className="p-2 sm:px-3 sm:py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            title="Load sample demo transactions"
          >
            <Sparkles className="h-4 w-4 text-amber-500" />
            <span className="hidden sm:inline">{isSeeding ? 'Loading...' : 'Demo Data'}</span>
          </button>

          {/* Export CSV */}
          <button
            type="button"
            onClick={onExportClick}
            className="p-2 sm:px-3 sm:py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition flex items-center gap-1.5 cursor-pointer"
            title="Export transactions as CSV"
          >
            <Download className="h-4 w-4 text-blue-500" />
            <span className="hidden sm:inline">Export</span>
          </button>

          {/* Set Budgets */}
          <button
            type="button"
            onClick={onBudgetClick}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition border border-indigo-200/60 dark:border-indigo-800/40 cursor-pointer"
          >
            Budgets
          </button>

          {/* White / Black Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} theme`}
            aria-label="Toggle theme"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4 text-slate-700" />
            ) : (
              <Sun className="h-4 w-4 text-amber-400" />
            )}
          </button>

          {/* Primary Add Transaction Button */}
          <button
            type="button"
            onClick={onAddClick}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition active:scale-[0.98] cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Add Transaction</span>
          </button>

          {/* User profile & Logout */}
          {user && (
            <div className="flex items-center gap-1.5 pl-1 sm:pl-2 border-l border-slate-200 dark:border-zinc-800">
              <div
                className="h-8 w-8 rounded-full bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-xs font-bold text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700"
                title={`Signed in as ${user.name} (${user.email})`}
              >
                {user.name ? user.name.charAt(0).toUpperCase() : <UserIcon className="h-4 w-4" />}
              </div>
              <button
                type="button"
                onClick={logout}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                title="Log out"
                aria-label="Log out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
