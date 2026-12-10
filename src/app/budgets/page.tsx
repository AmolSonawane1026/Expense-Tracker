'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import BudgetModal from '@/components/BudgetModal';
import TransactionModal from '@/components/TransactionModal';
import { CustomSelect, OptionType } from '@/components/ui/CustomSelect';
import { IBudget, IExpense } from '@/types/expense';
import { formatCurrency } from '@/lib/utils';
import { getCycleForDate, getAvailableSalaryCycles } from '@/lib/salaryCycle';
import {
  getCachedSelectedCycle,
  setCachedSelectedCycle,
  getBudgetsSnapshot,
  setBudgetsSnapshot,
  invalidateDataCache,
} from '@/lib/dashboardCache';
import {
  ArrowLeft,
  CalendarDays,
  Plus,
  Search,
  Edit2,
  Trash2,
  AlertCircle,
  Target,
} from 'lucide-react';

function BudgetsPageContent() {
  const [selectedCycle, setSelectedCycle] = useState<string>(
    () => getCachedSelectedCycle() || getCycleForDate(new Date(), 31)
  );
  const initialSnapshot = getBudgetsSnapshot(selectedCycle);

  const [salaryCreditDay, setSalaryCreditDay] = useState<number>(
    () => initialSnapshot?.salaryCreditDay || 31
  );
  const [budgets, setBudgets] = useState<IBudget[]>(() => initialSnapshot?.budgets || []);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(() => !initialSnapshot);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<IBudget | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reloadTrigger, setReloadTrigger] = useState(0);

  const reloadData = () => {
    setReloadTrigger((prev) => prev + 1);
  };

  useEffect(() => {
    let active = true;
    const query = selectedCycle ? `cycleKey=${encodeURIComponent(selectedCycle)}` : '';

    Promise.allSettled([
      fetch(`/api/budgets?${query}`).then((r) => r.json()),
      fetch(`/api/user/salary?${query}`).then((r) => r.json()),
    ])
      .then(([budRes, salRes]) => {
        if (!active) return;
        setIsLoading(false);

        const nextBudgets =
          budRes.status === 'fulfilled' && budRes.value?.success
            ? budRes.value.data || []
            : null;
        const nextCreditDay =
          salRes.status === 'fulfilled' && salRes.value?.success
            ? salRes.value.salaryCreditDay || 31
            : null;

        if (nextBudgets !== null) setBudgets(nextBudgets);
        if (nextCreditDay !== null) setSalaryCreditDay(nextCreditDay);

        if (nextBudgets !== null && nextCreditDay !== null) {
          setBudgetsSnapshot(selectedCycle, {
            budgets: nextBudgets,
            salaryCreditDay: nextCreditDay,
          });
        }
      })
      .catch((err) => {
        if (!active) return;
        console.error('Failed to load budgets:', err);
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCycle, reloadTrigger]);

  const cycles = useMemo(
    () => getAvailableSalaryCycles(salaryCreditDay),
    [salaryCreditDay]
  );

  const handleCycleChange = (cycleKey: string) => {
    setCachedSelectedCycle(cycleKey);
    const snap = getBudgetsSnapshot(cycleKey);
    if (snap) {
      setBudgets(snap.budgets);
      setSalaryCreditDay(snap.salaryCreditDay);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }
    setSelectedCycle(cycleKey);
  };

  const filteredBudgets = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return budgets;
    return budgets.filter(
      (b) =>
        b.category.toLowerCase().includes(q) ||
        (b.subCategory && b.subCategory.toLowerCase().includes(q))
    );
  }, [budgets, search]);

  const handleSaveBudget = async (
    category: string,
    monthlyLimit: number,
    subCategory?: string
  ) => {
    const res = await fetch('/api/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, monthlyLimit, subCategory }),
    });

    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error || 'Failed to save budget');
    }

    setEditingBudget(null);
    invalidateDataCache();
    reloadData();
  };

  const handleDeleteBudget = async (id: string) => {
    if (!confirm('Are you sure you want to remove this budget goal?')) return;
    try {
      setDeletingId(id);
      const res = await fetch(`/api/budgets?id=${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        invalidateDataCache();
        reloadData();
      } else {
        alert(json.error || 'Failed to remove budget');
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleSaveTransaction = async (expenseData: Partial<IExpense>) => {
    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(expenseData),
    });

    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error || 'Failed to save transaction');
    }

    invalidateDataCache();
    reloadData();
  };

  const totalCap = budgets.reduce((sum, b) => sum + (b.monthlyLimit || 0), 0);
  const totalSpent = budgets.reduce((sum, b) => sum + (b.spent || 0), 0);
  const totalRemaining = totalCap - totalSpent;
  const exceededCount = budgets.filter((b) => (b.percentage || 0) >= 100).length;

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B0C0E] text-neutral-900 dark:text-neutral-100 flex flex-col">
      <Navbar
        onAddClick={() => setIsTransactionModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 mb-1.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Overview</span>
            </Link>
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
              All Monthly Budgets
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              View, edit, and manage all category and custom expense spending limits
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="flex items-center gap-2 min-w-[260px] sm:min-w-[290px]">
              <CalendarDays className="h-4 w-4 text-neutral-400 dark:text-neutral-500 shrink-0" />
              <div className="flex-1">
                <CustomSelect
                  id="budgets-cycle-select"
                  options={[
                    { value: 'all', label: 'All Cycles (Lifetime)' },
                    ...cycles.map((c) => ({
                      value: c.cycleKey,
                      label: c.label,
                    })),
                  ]}
                  value={
                    selectedCycle === 'all'
                      ? { value: 'all', label: 'All Cycles (Lifetime)' }
                      : {
                          value: selectedCycle,
                          label:
                            cycles.find((c) => c.cycleKey === selectedCycle)?.label ||
                            selectedCycle,
                        }
                  }
                  onChange={(selected) => {
                    if (selected) {
                      handleCycleChange((selected as OptionType).value);
                    }
                  }}
                  isClearable={false}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingBudget(null);
                setIsBudgetModalOpen(true);
              }}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-lg text-xs font-medium bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-neutral-100 dark:hover:bg-neutral-200 dark:text-neutral-950 cursor-pointer shrink-0"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.2]" />
              <span>Add Budget</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Active Budgets
            </span>
            <p className="text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-50 mt-1.5">
              {budgets.length}
            </p>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
              {exceededCount > 0 ? `${exceededCount} over limit` : 'All within limit'}
            </p>
          </div>

          <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Total Budget Cap
            </span>
            <p className="text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-50 mt-1.5">
              {formatCurrency(totalCap)}
            </p>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              Combined monthly target
            </p>
          </div>

          <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Total Spent
            </span>
            <p className="text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-50 mt-1.5">
              {formatCurrency(totalSpent)}
            </p>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
              {totalCap > 0 ? `${Math.round((totalSpent / totalCap) * 100)}% of total cap` : 'In selected cycle'}
            </p>
          </div>

          <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Remaining Budget
            </span>
            <p
              className={`text-xl font-semibold tabular-nums mt-1.5 ${
                totalRemaining >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatCurrency(totalRemaining)}
            </p>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              {totalRemaining >= 0 ? 'Available across caps' : 'Exceeded combined caps'}
            </p>
          </div>
        </div>

        {/* Budgets List Panel */}
        <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-neutral-200 dark:border-[#22262E]">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-neutral-400 dark:text-neutral-500" />
              <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Budget List
              </h2>
              <span className="text-[11px] font-medium tabular-nums px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-[#1A1D24] border border-neutral-200/80 dark:border-[#262A33] text-neutral-600 dark:text-neutral-300">
                {filteredBudgets.length}
              </span>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search category or detail..."
                className="w-full h-9 pl-8 pr-3 rounded-lg bg-white dark:bg-[#181B20] border border-neutral-200 dark:border-[#262A33] text-xs text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-xs text-neutral-500 dark:text-neutral-400">
              Loading budgets...
            </div>
          ) : filteredBudgets.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-neutral-200 dark:border-[#262A33] rounded-lg">
              <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                {budgets.length === 0 ? 'No budgets added yet' : 'No budgets match your search'}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                {budgets.length === 0
                  ? 'Click "Add Budget" to set your first monthly spending limit.'
                  : 'Try a different search term.'}
              </p>
              {budgets.length === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingBudget(null);
                    setIsBudgetModalOpen(true);
                  }}
                  className="mt-4 h-8 inline-flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-medium bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-neutral-100 dark:hover:bg-neutral-200 dark:text-neutral-950 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add First Budget</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredBudgets.map((b) => {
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
                    className="bg-neutral-50/70 dark:bg-[#16191F] border border-neutral-200/80 dark:border-[#232730] rounded-lg p-4 flex flex-col justify-between hover:border-neutral-300 dark:hover:border-[#323846]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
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
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBudget(b);
                              setIsBudgetModalOpen(true);
                            }}
                            className="p-1.5 rounded-md text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/70 dark:hover:bg-[#232730] cursor-pointer"
                            title="Edit budget"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBudget(b._id)}
                            disabled={deletingId === b._id}
                            className="p-1.5 rounded-md text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-neutral-200/70 dark:hover:bg-[#232730] disabled:opacity-50 cursor-pointer"
                            title="Delete budget"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs mb-2 tabular-nums">
                        <span className="text-neutral-500 dark:text-neutral-400">
                          Spent:{' '}
                          <strong className="text-neutral-900 dark:text-neutral-100 font-semibold">
                            {formatCurrency(spent)}
                          </strong>
                        </span>
                        <span className="text-neutral-500 dark:text-neutral-400">
                          Limit:{' '}
                          <strong className="text-neutral-700 dark:text-neutral-300 font-medium">
                            {formatCurrency(b.monthlyLimit)}
                          </strong>
                        </span>
                      </div>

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
      </main>

      <BudgetModal
        isOpen={isBudgetModalOpen}
        onClose={() => {
          setIsBudgetModalOpen(false);
          setEditingBudget(null);
        }}
        editingBudget={editingBudget}
        onSave={handleSaveBudget}
      />

      <TransactionModal
        isOpen={isTransactionModalOpen}
        onClose={() => setIsTransactionModalOpen(false)}
        onSave={handleSaveTransaction}
        editingExpense={null}
        selectedCycle={selectedCycle}
        salaryCreditDay={salaryCreditDay}
      />

      <footer className="border-t border-neutral-200 dark:border-[#1E222A] py-5 text-center text-xs text-neutral-500 dark:text-neutral-500">
        <div className="max-w-7xl mx-auto px-4">
          ExpenseFlow &middot; Monthly Expense &amp; Cash-Flow Ledger (INR)
        </div>
      </footer>
    </div>
  );
}

export default function BudgetsPage() {
  return <BudgetsPageContent />;
}
