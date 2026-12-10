'use client';

import React from 'react';
import {
  IndianRupee,
  CheckCircle2,
  Clock,
  Wallet,
  Edit3,
  Plus,
  AlertTriangle,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface SummaryCardsProps {
  isLoading?: boolean;
  inHandSalary: number;
  hasCycleSalary: boolean;
  isUsingDefaultSalary: boolean;
  cycleKey: string;
  cycleLabel: string;
  totalPaid: number;
  totalPending: number;
  remainingSalary: number;
  cashBalance: number;
  utilizationRate: number;
  savingsRate: number;
  transactionCount: number;
  onEditSalary: () => void;
  onOpenPaidDetails?: () => void;
  onOpenPendingDetails?: () => void;
}

export default function SummaryCards({
  isLoading = false,
  inHandSalary,
  hasCycleSalary,
  isUsingDefaultSalary,
  cycleKey,
  cycleLabel,
  totalPaid,
  totalPending,
  remainingSalary,
  cashBalance,
  utilizationRate,
  savingsRate,
  transactionCount,
  onEditSalary,
  onOpenPaidDetails,
  onOpenPendingDetails,
}: SummaryCardsProps) {
  const isLifetime = cycleKey === 'all';
  const totalOutflow = totalPaid + totalPending;
  const isPositiveBalance = remainingSalary >= 0;
  const isOverspent = inHandSalary > 0 && remainingSalary < 0;

  const paidPct =
    inHandSalary > 0 ? Math.min(100, (totalPaid / inHandSalary) * 100) : 0;
  const pendingPct =
    inHandSalary > 0
      ? Math.min(Math.max(0, 100 - paidPct), (totalPending / inHandSalary) * 100)
      : 0;

  const shortCycleName = cycleLabel.split(' (')[0] || cycleKey;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* 1. In-Hand Salary Card */}
        <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              In-Hand Salary
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onEditSalary}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium text-neutral-700 dark:text-neutral-200 bg-neutral-100 dark:bg-[#1A1D24] hover:bg-neutral-200/80 dark:hover:bg-[#232730] border border-neutral-200/80 dark:border-[#2A2F3A] cursor-pointer"
                title="Add or edit monthly in-hand salary"
              >
                {inHandSalary > 0 ? (
                  <>
                    <Edit3 className="h-3 w-3 text-neutral-500 dark:text-neutral-400" />
                    <span>Edit</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-3 w-3 text-neutral-500 dark:text-neutral-400" />
                    <span>Add</span>
                  </>
                )}
              </button>
              <IndianRupee className="h-4 w-4 text-neutral-400 dark:text-neutral-500" />
            </div>
          </div>
          <div className="space-y-1">
            <h3 className="text-2xl font-semibold tracking-tight tabular-nums text-neutral-900 dark:text-neutral-50">
              {inHandSalary > 0 ? formatCurrency(inHandSalary) : '₹0.00'}
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {isLifetime
                ? 'Combined in-hand across cycles'
                : hasCycleSalary
                  ? `Set for ${shortCycleName}`
                  : isUsingDefaultSalary
                    ? `Default salary (${shortCycleName})`
                    : `Not set for ${shortCycleName}`}
            </p>
          </div>
        </div>

        {/* 2. Paid Expenses Card */}
        <div
          role={onOpenPaidDetails ? 'button' : undefined}
          tabIndex={onOpenPaidDetails ? 0 : undefined}
          onClick={onOpenPaidDetails}
          onKeyDown={(e) => {
            if (onOpenPaidDetails && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              onOpenPaidDetails();
            }
          }}
          title={onOpenPaidDetails ? 'Click to view paid expenses breakdown' : undefined}
          className={`bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${
            onOpenPaidDetails
              ? 'cursor-pointer hover:border-neutral-300 dark:hover:border-[#323845]'
              : ''
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Paid Expenses
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-500" />
          </div>
          <div className="space-y-1">
            <h3 className="text-2xl font-semibold tracking-tight tabular-nums text-neutral-900 dark:text-neutral-50">
              {formatCurrency(totalPaid)}
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
              {inHandSalary > 0
                ? `${Math.round((totalPaid / inHandSalary) * 100)}% of in-hand salary`
                : 'Settled & paid out'}
            </p>
          </div>
        </div>

        {/* 3. Auto-Calculated Pending / Due from Unpaid Budgets */}
        <div
          role={onOpenPendingDetails ? 'button' : undefined}
          tabIndex={onOpenPendingDetails ? 0 : undefined}
          onClick={onOpenPendingDetails}
          onKeyDown={(e) => {
            if (onOpenPendingDetails && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              onOpenPendingDetails();
            }
          }}
          title={onOpenPendingDetails ? 'Click to view pending budgets breakdown' : undefined}
          className={`bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${
            onOpenPendingDetails
              ? 'cursor-pointer hover:border-neutral-300 dark:hover:border-[#323845]'
              : ''
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Pending / Due
            </span>
            <Clock className="h-4 w-4 text-amber-600 dark:text-amber-500" />
          </div>
          <div className="space-y-1">
            <h3 className="text-2xl font-semibold tracking-tight tabular-nums text-neutral-900 dark:text-neutral-50">
              {formatCurrency(totalPending)}
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
              {totalPending > 0
                ? inHandSalary > 0
                  ? `${Math.round((totalPending / inHandSalary) * 100)}% left in unpaid budgets`
                  : 'Remaining across active budgets'
                : 'All budgets settled'}
            </p>
          </div>
        </div>

        {/* 4. Remaining In-Hand Card */}
        <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Remaining In-Hand
            </span>
            <Wallet
              className={`h-4 w-4 ${
                isPositiveBalance
                  ? 'text-neutral-400 dark:text-neutral-500'
                  : 'text-rose-600 dark:text-rose-500'
              }`}
            />
          </div>
          <div className="space-y-1">
            <h3
              className={`text-2xl font-semibold tracking-tight tabular-nums ${
                isPositiveBalance
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatCurrency(remainingSalary)}
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
              {isOverspent
                ? `Over in-hand by ${formatCurrency(Math.abs(remainingSalary))}`
                : totalPending > 0 && inHandSalary > 0
                  ? `Cash: ${formatCurrency(cashBalance)} · ${transactionCount} records`
                  : inHandSalary > 0
                    ? `${savingsRate}% remaining · ${transactionCount} records`
                    : `${transactionCount} records in cycle`}
            </p>
          </div>
        </div>
      </div>

      {/* In-Hand Salary Alignment Strip */}
      {isLoading ? (
        <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl px-4 sm:px-5 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="h-4 w-56 rounded bg-neutral-100 dark:bg-[#1B1F27] mb-2" />
          <div className="w-full h-1.5 rounded-full bg-neutral-100 dark:bg-[#1D2129]" />
        </div>
      ) : inHandSalary > 0 ? (
        <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl px-4 sm:px-5 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2 text-xs">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-neutral-600 dark:text-neutral-300 tabular-nums">
              <span className="font-medium text-neutral-900 dark:text-neutral-100">
                In-Hand Alignment ({shortCycleName})
              </span>
              <span className="text-neutral-300 dark:text-neutral-700">|</span>
              <span>
                Committed{' '}
                <strong className="font-semibold text-neutral-900 dark:text-white">
                  {formatCurrency(totalOutflow)}
                </strong>{' '}
                of{' '}
                <strong className="font-semibold text-neutral-900 dark:text-white">
                  {formatCurrency(inHandSalary)}
                </strong>
              </span>
              <span className="text-neutral-400 dark:text-neutral-500">
                (Paid {formatCurrency(totalPaid)} · Pending {formatCurrency(totalPending)})
              </span>
            </div>
            <div className="flex items-center gap-2 tabular-nums">
              {isOverspent ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {utilizationRate}% utilized · Over by {formatCurrency(Math.abs(remainingSalary))}
                </span>
              ) : (
                <span className="text-[11px] font-medium text-neutral-600 dark:text-neutral-300">
                  {utilizationRate}% committed ·{' '}
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    {formatCurrency(remainingSalary)} left
                  </span>
                </span>
              )}
            </div>
          </div>

          <div className="w-full h-1.5 rounded-full bg-neutral-100 dark:bg-[#1D2129] overflow-hidden flex">
            <div
              className={`h-full ${isOverspent ? 'bg-rose-600' : 'bg-emerald-600 dark:bg-emerald-500'}`}
              style={{ width: `${paidPct}%` }}
              title={`Paid: ${formatCurrency(totalPaid)}`}
            />
            {pendingPct > 0 && (
              <div
                className="h-full bg-amber-500"
                style={{ width: `${pendingPct}%` }}
                title={`Pending Budgets: ${formatCurrency(totalPending)}`}
              />
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-neutral-600 dark:text-neutral-300">
            <span className="font-medium text-neutral-900 dark:text-neutral-100">
              No In-Hand Salary set for {shortCycleName}.
            </span>{' '}
            Set your monthly take-home salary to align expenses, utilization, and remaining balance.
          </div>
          <button
            type="button"
            onClick={onEditSalary}
            className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-neutral-100 dark:hover:bg-neutral-200 dark:text-neutral-950 cursor-pointer shrink-0"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.2]" />
            <span>Add In-Hand Salary</span>
          </button>
        </div>
      )}
    </div>
  );
}
