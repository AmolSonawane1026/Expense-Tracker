'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Wallet,
  Plus,
  Sun,
  Moon,
  Download,
  LogOut,
  User as UserIcon,
  Target,
  LayoutDashboard,
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';

interface NavbarProps {
  onAddClick: () => void;
  onExportClick?: () => void;
}

export default function Navbar({
  onAddClick,
  onExportClick,
}: NavbarProps) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const isDashboardActive = pathname === '/';
  const isBudgetsActive = pathname === '/budgets';

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 dark:border-[#1E222A] bg-white/95 dark:bg-[#0E1014]/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Brand Mark + Fixed Route Navigation */}
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <Link href="/" className="flex items-center shrink-0" title="RupeeWise Dashboard">
            <div
              className="h-8 w-8 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center"
              aria-label="RupeeWise"
            >
              <Wallet className="h-4 w-4 stroke-[2]" />
            </div>
          </Link>

          <nav className="flex items-center gap-1" aria-label="Primary">
            <Link
              href="/"
              className={`h-8 px-2 sm:px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer shrink-0 ${
                isDashboardActive
                  ? 'bg-neutral-100 dark:bg-[#1B1F27] text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-[#2A2F3A]'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100/70 dark:hover:bg-[#181B20] border border-transparent'
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span>Overview</span>
            </Link>

            <Link
              href="/budgets"
              className={`h-8 px-2 sm:px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer shrink-0 ${
                isBudgetsActive
                  ? 'bg-neutral-100 dark:bg-[#1B1F27] text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-[#2A2F3A]'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100/70 dark:hover:bg-[#181B20] border border-transparent'
              }`}
            >
              <Target className="h-3.5 w-3.5" />
              <span>Budgets</span>
            </Link>
          </nav>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Export CSV */}
          {onExportClick && (
            <button
              type="button"
              onClick={onExportClick}
              className="h-8 w-8 sm:w-auto sm:px-3 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#1B1F27] border border-neutral-200 sm:border-transparent dark:border-[#262A33] sm:dark:border-transparent hover:border-neutral-200 dark:hover:border-[#262A33] flex items-center justify-center gap-1.5 cursor-pointer"
              title="Export transactions as CSV"
              aria-label="Export transactions as CSV"
            >
              <Download className="h-3.5 w-3.5 text-neutral-500 dark:text-neutral-400" />
              <span className="hidden sm:inline">Export</span>
            </button>
          )}

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="h-8 w-8 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#1B1F27] border border-neutral-200 dark:border-[#262A33] flex items-center justify-center cursor-pointer"
            title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} theme`}
            aria-label="Toggle theme"
          >
            {theme === 'light' ? (
              <Moon className="h-3.5 w-3.5 text-neutral-700" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-neutral-300" />
            )}
          </button>

          {/* Primary Add Transaction Button */}
          <button
            type="button"
            onClick={onAddClick}
            className="h-8 flex items-center gap-1.5 px-2.5 sm:px-3 rounded-lg text-xs font-medium bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-neutral-100 dark:hover:bg-neutral-200 dark:text-neutral-950 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.2]" />
            <span className="hidden sm:inline">Add Transaction</span>
            <span className="sm:hidden">Add</span>
          </button>

          {/* User profile & Logout */}
          {user && (
            <div className="flex items-center gap-1.5 pl-1.5 sm:pl-2 ml-0.5 border-l border-neutral-200 dark:border-[#22262E]">
              <div
                className="hidden sm:flex h-7 w-7 rounded-full bg-neutral-100 dark:bg-[#181B20] items-center justify-center text-[11px] font-semibold text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-[#262A33]"
                title={`Signed in as ${user.name} (${user.email})`}
              >
                {user.name ? user.name.charAt(0).toUpperCase() : <UserIcon className="h-3.5 w-3.5" />}
              </div>
              <button
                type="button"
                onClick={logout}
                className="h-8 w-8 sm:h-7 sm:w-7 rounded-lg text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-neutral-100 dark:hover:bg-[#1B1F27] flex items-center justify-center cursor-pointer"
                title="Log out"
                aria-label="Log out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
