'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Navbar from '@/components/Navbar';
import SummaryCards from '@/components/SummaryCards';
import CategoryChart from '@/components/CategoryChart';
import TrendChart from '@/components/TrendChart';
import BudgetTracker from '@/components/BudgetTracker';
import TransactionList from '@/components/TransactionList';
import TransactionModal from '@/components/TransactionModal';
import BudgetModal from '@/components/BudgetModal';
import SalaryModal from '@/components/SalaryModal';
import SummaryDetailModal, { SummaryDetailMode } from '@/components/SummaryDetailModal';
import { CustomSelect, OptionType } from '@/components/ui/CustomSelect';
import { IExpense, IBudget, BudgetSummary, AnalyticsSummary } from '@/types/expense';
import { downloadCSV } from '@/lib/utils';
import { confirmAction, showErrorAlert, showInfoAlert } from '@/lib/alerts';
import { getCycleForDate, getAvailableSalaryCycles } from '@/lib/salaryCycle';
import {
  getCachedSelectedCycle,
  setCachedSelectedCycle,
  getDashboardSnapshot,
  setDashboardSnapshot,
  invalidateDataCache,
  SalarySettingsCache,
} from '@/lib/dashboardCache';
import { CalendarDays, IndianRupee, RefreshCw } from 'lucide-react';

interface FiltersState {
  search: string;
  type: string;
  status: string;
  category: string;
  sort: string;
}

const DEFAULT_FILTERS: FiltersState = {
  search: '',
  type: 'all',
  status: 'all',
  category: 'all',
  sort: 'date_desc',
};

const EMPTY_ANALYTICS: AnalyticsSummary = {
  grossSalary: 0,
  inHandSalary: 0,
  hasCycleSalary: false,
  isUsingDefaultSalary: false,
  salaryCreditDay: 31,
  cycleKey: '',
  cycleLabel: '',
  totalPaid: 0,
  totalPending: 0,
  totalNotes: 0,
  remainingSalary: 0,
  totalBalance: 0,
  totalIncome: 0,
  totalExpense: 0,
  savingsRate: 0,
  utilizationRate: 0,
  transactionCount: 0,
  categoryBreakdown: [],
  monthlyTrends: [],
  paymentDistribution: [],
};

function makeCacheKey(cycleKey: string, filters: FiltersState): string {
  return `${cycleKey}|${filters.search}|${filters.type}|${filters.status}|${filters.category}|${filters.sort}`;
}

async function fetchDashboardData(filters: FiltersState, cycleKey: string) {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.type && filters.type !== 'all') params.set('type', filters.type);
  if (filters.status && filters.status !== 'all') params.set('status', filters.status);
  if (filters.category && filters.category !== 'all') params.set('category', filters.category);
  if (filters.sort) params.set('sort', filters.sort);
  if (cycleKey) params.set('cycleKey', cycleKey);

  const cycleParams = new URLSearchParams();
  if (cycleKey) cycleParams.set('cycleKey', cycleKey);
  const cycleQuery = cycleParams.toString();

  const [expRes, analRes, budRes, salRes] = await Promise.allSettled([
    fetch(`/api/expenses?${params.toString()}`, { cache: 'no-store' }).then((r) => r.json()),
    fetch(`/api/analytics?${cycleQuery}`, { cache: 'no-store' }).then((r) => r.json()),
    fetch(`/api/budgets?${cycleQuery}`, { cache: 'no-store' }).then((r) => r.json()),
    fetch(`/api/user/salary?${cycleQuery}`, { cache: 'no-store' }).then((r) => r.json()),
  ]);

  return { expRes, analRes, budRes, salRes };
}

function DashboardContent() {
  const [selectedCycle, setSelectedCycle] = useState<string>(() => {
    return getCachedSelectedCycle() || getCycleForDate(new Date(), 31);
  });
  const hasManualCycleSelection = useRef(Boolean(getCachedSelectedCycle()));

  const [filters, setFilters] = useState<FiltersState>(DEFAULT_FILTERS);

  const initialSnapshot = getDashboardSnapshot(makeCacheKey(selectedCycle, filters));

  const [salarySettings, setSalarySettings] = useState<SalarySettingsCache>(() => {
    return (
      initialSnapshot?.salarySettings || {
        monthlySalary: 0,
        inHandSalary: 0,
        hasCycleSalary: false,
        salaryCreditDay: 31,
        cycleSalaries: {},
      }
    );
  });

  const [transactions, setTransactions] = useState<IExpense[]>(
    () => initialSnapshot?.transactions || []
  );
  const [analytics, setAnalytics] = useState<AnalyticsSummary>(
    () => initialSnapshot?.analytics || EMPTY_ANALYTICS
  );
  const [budgets, setBudgets] = useState<IBudget[]>(() => initialSnapshot?.budgets || []);
  const [budgetSummary, setBudgetSummary] = useState<BudgetSummary | null>(
    () => initialSnapshot?.budgetSummary || null
  );

  // UI & Loading states
  const [isLoading, setIsLoading] = useState(() => !initialSnapshot);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<IBudget | null>(null);
  const [isSalaryModalOpen, setIsSalaryModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<IExpense | null>(null);
  const [preselectedCategory, setPreselectedCategory] = useState<string | undefined>(undefined);
  const [detailModalMode, setDetailModalMode] = useState<SummaryDetailMode | null>(null);
  const [detailTransactions, setDetailTransactions] = useState<IExpense[] | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [reloadTrigger, setReloadTrigger] = useState(0);

  const reloadData = () => {
    setReloadTrigger((prev) => prev + 1);
  };

  const handleRefreshDashboard = () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    invalidateDataCache();
    reloadData();
  };

  const handleOpenDetailModal = async (mode: SummaryDetailMode) => {
    setDetailModalMode(mode);
    const hasActiveFilters = Boolean(filters.search.trim()) || filters.category !== 'all';

    if (mode === 'paid' && hasActiveFilters) {
      setIsDetailLoading(true);
      try {
        const query = selectedCycle ? `cycleKey=${encodeURIComponent(selectedCycle)}` : '';
        const res = await fetch(`/api/expenses?${query}`);
        const json = await res.json();
        if (json.success) {
          setDetailTransactions(json.data || []);
        }
      } catch {
        setDetailTransactions(transactions);
      } finally {
        setIsDetailLoading(false);
      }
    } else {
      setDetailTransactions(null);
    }
  };

  useEffect(() => {
    let active = true;
    const cacheKey = makeCacheKey(selectedCycle, filters);

    fetchDashboardData(filters, selectedCycle)
      .then(({ expRes, analRes, budRes, salRes }) => {
        if (!active) return;
        setIsLoading(false);
        setIsRefreshing(false);

        const nextTransactions =
          expRes.status === 'fulfilled' && expRes.value?.success
            ? expRes.value.data || []
            : null;
        const nextAnalytics =
          analRes.status === 'fulfilled' && analRes.value?.success
            ? analRes.value.data
            : null;
        const nextBudgets =
          budRes.status === 'fulfilled' && budRes.value?.success
            ? budRes.value.data || []
            : null;
        const nextBudgetSummary: BudgetSummary | null =
          budRes.status === 'fulfilled' && budRes.value?.success && budRes.value?.summary
            ? budRes.value.summary
            : null;

        let nextSalarySettings: SalarySettingsCache | null = null;
        if (salRes.status === 'fulfilled' && salRes.value?.success) {
          const nextCreditDay = salRes.value.salaryCreditDay || 31;
          nextSalarySettings = {
            monthlySalary: salRes.value.monthlySalary || 0,
            defaultSalaryEffectiveFrom: salRes.value.defaultSalaryEffectiveFrom || '',
            inHandSalary: salRes.value.inHandSalary || 0,
            hasCycleSalary: Boolean(salRes.value.hasCycleSalary),
            salaryCreditDay: nextCreditDay,
            cycleSalaries: salRes.value.cycleSalaries || {},
            cycleSalaryEntries: salRes.value.cycleSalaryEntries || [],
          };
          setSalarySettings(nextSalarySettings);

          if (!hasManualCycleSelection.current) {
            const trueCurrentCycle = getCycleForDate(new Date(), nextCreditDay);
            if (trueCurrentCycle !== selectedCycle) {
              hasManualCycleSelection.current = true;
              setCachedSelectedCycle(trueCurrentCycle);
              setSelectedCycle(trueCurrentCycle);
            }
          }
        }

        if (nextTransactions !== null) setTransactions(nextTransactions);
        if (nextAnalytics !== null) setAnalytics(nextAnalytics);
        if (nextBudgets !== null) setBudgets(nextBudgets);
        if (nextBudgetSummary !== null) setBudgetSummary(nextBudgetSummary);

        if (
          nextTransactions !== null &&
          nextAnalytics !== null &&
          nextBudgets !== null &&
          nextSalarySettings !== null
        ) {
          setDashboardSnapshot(cacheKey, {
            transactions: nextTransactions,
            analytics: nextAnalytics,
            budgets: nextBudgets,
            budgetSummary: nextBudgetSummary || undefined,
            salarySettings: nextSalarySettings,
          });
        }
      })
      .catch((err) => {
        if (!active) return;
        console.error('Failed to load dashboard data:', err);
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters, selectedCycle, reloadTrigger]);

  const cycles = useMemo(
    () => getAvailableSalaryCycles(salarySettings.salaryCreditDay),
    [salarySettings.salaryCreditDay]
  );

  const handleCycleChange = (cycleKey: string) => {
    hasManualCycleSelection.current = true;
    setCachedSelectedCycle(cycleKey);
    const snap = getDashboardSnapshot(makeCacheKey(cycleKey, filters));
    if (snap) {
      setTransactions(snap.transactions);
      setAnalytics(snap.analytics);
      setBudgets(snap.budgets);
      setBudgetSummary(snap.budgetSummary || null);
      setSalarySettings(snap.salarySettings);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }
    setSelectedCycle(cycleKey);
  };

  const handleFilterChange = (newFilters: FiltersState) => {
    const snap = getDashboardSnapshot(makeCacheKey(selectedCycle, newFilters));
    if (snap) {
      setTransactions(snap.transactions);
      setIsLoading(false);
    }
    setFilters(newFilters);
  };

  // Handle Save Transaction (Add or Update)
  const handleSaveTransaction = async (expenseData: Partial<IExpense>) => {
    let url = '/api/expenses';
    let method = 'POST';

    if (editingExpense) {
      url = `/api/expenses/${editingExpense._id}`;
      method = 'PUT';
    }

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(expenseData),
    });

    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error || 'Failed to save transaction');
    }

    setEditingExpense(null);
    invalidateDataCache();
    reloadData();
  };

  // Handle Delete Transaction
  const handleDeleteTransaction = async (id: string) => {
    const res = await fetch(`/api/expenses/${id}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    if (json.success) {
      invalidateDataCache();
      reloadData();
    } else {
      await showErrorAlert('Delete Failed', json.error || 'Failed to delete transaction.');
    }
  };

  // Handle Save In-Hand Salary for a specific month/cycle
  const handleSaveSalary = async (payload: {
    cycleKey: string;
    inHandSalary: number;
    salaryCreditDay: number;
    applyAsDefault: boolean;
  }) => {
    const res = await fetch('/api/user/salary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error || 'Failed to save in-hand salary');
    }

    setSalarySettings({
      monthlySalary: json.monthlySalary || 0,
      defaultSalaryEffectiveFrom: json.defaultSalaryEffectiveFrom || '',
      inHandSalary: json.inHandSalary || 0,
      hasCycleSalary: Boolean(json.hasCycleSalary),
      salaryCreditDay: json.salaryCreditDay || 31,
      cycleSalaries: json.cycleSalaries || {},
      cycleSalaryEntries: json.cycleSalaryEntries || [],
    });

    invalidateDataCache();
    hasManualCycleSelection.current = true;
    if (payload.cycleKey && payload.cycleKey !== selectedCycle) {
      setCachedSelectedCycle(payload.cycleKey);
      setSelectedCycle(payload.cycleKey);
    } else {
      reloadData();
    }
  };

  // Handle Save Budget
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

    invalidateDataCache();
    reloadData();
  };

  // Handle Delete Budget
  const handleDeleteBudget = async (id: string) => {
    const confirmed = await confirmAction({
      title: 'Remove Budget Goal?',
      text: 'This will remove the monthly spending limit for this category.',
      confirmText: 'Remove',
      isDanger: true,
    });
    if (!confirmed) return;

    const res = await fetch(`/api/budgets?id=${id}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    if (json.success) {
      invalidateDataCache();
      reloadData();
    } else {
      await showErrorAlert('Remove Failed', json.error || 'Failed to remove budget.');
    }
  };

  // Export transactions to CSV
  const handleExportCSV = async () => {
    if (transactions.length === 0) {
      await showInfoAlert(
        'Nothing to Export',
        'No transactions are available to export for this cycle.'
      );
      return;
    }

    const exportRows = transactions.map((t) => ({
      Title: t.title,
      Type: t.type,
      Status: t.status || 'paid',
      Category: t.category,
      Amount: t.amount,
      PaymentMethod: t.paymentMethod,
      Date: new Date(t.date).toISOString().split('T')[0],
      Notes: t.notes || '',
    }));

    downloadCSV(exportRows, `rupeewise-expenses-${new Date().toISOString().split('T')[0]}.csv`);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B0C0E] text-neutral-900 dark:text-neutral-100 flex flex-col">
      {/* Clean Navbar */}
      <Navbar
        onAddClick={() => {
          setEditingExpense(null);
          setIsTransactionModalOpen(true);
        }}
        onExportClick={handleExportCSV}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 sm:space-y-6">
        {/* Top Month / Salary Cycle & Add In-Hand Salary Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-1">
          <div>
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
              Monthly Overview
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Cycle runs 1st to last date of month &middot; Salary credited month-end
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="flex items-center gap-2 w-full sm:w-[290px] min-w-0">
              <CalendarDays className="h-4 w-4 text-neutral-400 dark:text-neutral-500 shrink-0" />
              <div className="flex-1 min-w-0">
                <CustomSelect
                  id="dashboard-cycle-select"
                  options={[
                    { value: 'all', label: 'All Cycles (Lifetime)' },
                    ...cycles.map((c) => {
                      const hasSalary = Object.prototype.hasOwnProperty.call(
                        salarySettings.cycleSalaries,
                        c.cycleKey
                      );
                      return {
                        value: c.cycleKey,
                        label: hasSalary ? `${c.label} · Salary Set` : c.label,
                      };
                    }),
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

            <div className="grid grid-cols-2 sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsSalaryModalOpen(true)}
                className="h-9 inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 rounded-lg text-xs font-medium bg-white dark:bg-[#14171C] hover:bg-neutral-50 dark:hover:bg-[#1B1F27] text-neutral-800 dark:text-neutral-100 border border-neutral-200 dark:border-[#262A33] shadow-[0_1px_2px_rgba(0,0,0,0.03)] cursor-pointer shrink-0"
              >
                <IndianRupee className="h-3.5 w-3.5 text-neutral-500 dark:text-neutral-400 shrink-0" />
                <span className="truncate">
                  {analytics.hasCycleSalary || analytics.inHandSalary > 0
                    ? 'Edit In-Hand Salary'
                    : 'Add In-Hand Salary'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleRefreshDashboard}
                disabled={isRefreshing}
                title="Refresh all dashboard data"
                aria-label="Refresh Dashboard"
                className="h-9 inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 rounded-lg text-xs font-medium bg-white dark:bg-[#14171C] hover:bg-neutral-50 dark:hover:bg-[#1B1F27] text-neutral-800 dark:text-neutral-100 border border-neutral-200 dark:border-[#262A33] shadow-[0_1px_2px_rgba(0,0,0,0.03)] disabled:opacity-60 cursor-pointer shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5 text-neutral-500 dark:text-neutral-400 shrink-0" />
                <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Salary Cycle Summary Cards */}
        <SummaryCards
          isLoading={isLoading}
          inHandSalary={analytics.inHandSalary}
          hasCycleSalary={analytics.hasCycleSalary}
          isUsingDefaultSalary={analytics.isUsingDefaultSalary}
          cycleKey={analytics.cycleKey || selectedCycle}
          cycleLabel={analytics.cycleLabel || selectedCycle}
          totalPaid={analytics.totalPaid || 0}
          totalPending={analytics.totalPending || 0}
          remainingSalary={analytics.remainingSalary}
          cashBalance={analytics.totalBalance}
          utilizationRate={analytics.utilizationRate || 0}
          savingsRate={analytics.savingsRate || 0}
          transactionCount={analytics.transactionCount}
          onEditSalary={() => setIsSalaryModalOpen(true)}
          onOpenPaidDetails={() => handleOpenDetailModal('paid')}
          onOpenPendingDetails={() => handleOpenDetailModal('pending')}
        />

        {/* Analytics Charts (Breakdown & Trends) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CategoryChart
            isLoading={isLoading}
            categories={analytics.categoryBreakdown}
            totalExpense={analytics.totalExpense}
          />
          <TrendChart isLoading={isLoading} trends={analytics.monthlyTrends} />
        </div>

        {/* Category Budgets Tracker */}
        <BudgetTracker
          isLoading={isLoading}
          budgets={budgets}
          budgetSummary={budgetSummary}
          onOpenBudgetModal={() => {
            setEditingBudget(null);
            setIsBudgetModalOpen(true);
          }}
          onEditBudget={(budget) => {
            setEditingBudget(budget);
            setIsBudgetModalOpen(true);
          }}
          onDeleteBudget={handleDeleteBudget}
        />

        {/* Salary Cycle-Aware Transaction History & Status Toggling */}
        <TransactionList
          transactions={transactions}
          isLoading={isLoading}
          selectedCycle={selectedCycle}
          onCycleChange={handleCycleChange}
          salaryCreditDay={salarySettings.salaryCreditDay}
          onEdit={(expense) => {
            setEditingExpense(expense);
            setIsTransactionModalOpen(true);
          }}
          onDelete={handleDeleteTransaction}
          onFilterChange={handleFilterChange}
        />
      </main>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        isOpen={isTransactionModalOpen}
        onClose={() => {
          setIsTransactionModalOpen(false);
          setEditingExpense(null);
          setPreselectedCategory(undefined);
        }}
        onSave={handleSaveTransaction}
        editingExpense={editingExpense}
        budgets={budgets}
        initialCategory={preselectedCategory}
        selectedCycle={selectedCycle}
        salaryCreditDay={salarySettings.salaryCreditDay}
      />

      {/* Paid Expenses & Pending Budgets Breakdown Modal */}
      <SummaryDetailModal
        isOpen={Boolean(detailModalMode)}
        mode={detailModalMode}
        onClose={() => {
          setDetailModalMode(null);
          setDetailTransactions(null);
        }}
        cycleLabel={analytics.cycleLabel || selectedCycle}
        inHandSalary={analytics.inHandSalary}
        totalPaid={analytics.totalPaid || 0}
        totalPending={analytics.totalPending || 0}
        transactions={detailTransactions ?? transactions}
        budgets={budgets}
        isLoadingTransactions={isDetailLoading}
        onEditExpense={(expense) => {
          setPreselectedCategory(undefined);
          setEditingExpense(expense);
          setIsTransactionModalOpen(true);
        }}
        onPayBudget={(category) => {
          setEditingExpense(null);
          setPreselectedCategory(category);
          setIsTransactionModalOpen(true);
        }}
      />

      {/* Set Monthly In-Hand Salary Modal */}
      <SalaryModal
        isOpen={isSalaryModalOpen}
        onClose={() => setIsSalaryModalOpen(false)}
        selectedCycle={selectedCycle}
        defaultSalary={salarySettings.monthlySalary}
        defaultSalaryEffectiveFrom={salarySettings.defaultSalaryEffectiveFrom}
        currentCreditDay={salarySettings.salaryCreditDay}
        cycleSalaries={salarySettings.cycleSalaries}
        cycleSalaryEntries={salarySettings.cycleSalaryEntries}
        onSaveSalary={handleSaveSalary}
      />

      {/* Set / Edit Category Budget Modal */}
      <BudgetModal
        isOpen={isBudgetModalOpen}
        onClose={() => {
          setIsBudgetModalOpen(false);
          setEditingBudget(null);
        }}
        editingBudget={editingBudget}
        inHandSalary={analytics.inHandSalary}
        currentTotalBudgetCap={
          budgetSummary?.totalBudgetCap ??
          budgets.reduce((sum, b) => sum + (b.monthlyLimit || 0), 0)
        }
        onSave={handleSaveBudget}
      />

      {/* Footer */}
      <footer className="border-t border-neutral-200 dark:border-[#1E222A] py-5 text-center text-xs text-neutral-500 dark:text-neutral-500">
        <div className="max-w-7xl mx-auto px-4">
          RupeeWise &middot; Monthly Expense &amp; Cash-Flow Ledger (INR)
        </div>
      </footer>
    </div>
  );
}

export default function HomePage() {
  return <DashboardContent />;
}
