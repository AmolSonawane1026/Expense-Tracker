'use client';

import React, { useState, useEffect } from 'react';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import SummaryCards from '@/components/SummaryCards';
import CategoryChart from '@/components/CategoryChart';
import TrendChart from '@/components/TrendChart';
import BudgetTracker from '@/components/BudgetTracker';
import TransactionList from '@/components/TransactionList';
import TransactionModal from '@/components/TransactionModal';
import BudgetModal from '@/components/BudgetModal';
import { IExpense, IBudget, AnalyticsSummary } from '@/types/expense';
import { downloadCSV } from '@/lib/utils';

interface FiltersState {
  search: string;
  type: string;
  category: string;
  sort: string;
}

async function fetchDashboardData(filters: FiltersState) {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.type && filters.type !== 'all') params.set('type', filters.type);
  if (filters.category && filters.category !== 'all') params.set('category', filters.category);
  if (filters.sort) params.set('sort', filters.sort);

  const [expRes, analRes, budRes] = await Promise.allSettled([
    fetch(`/api/expenses?${params.toString()}`).then((r) => r.json()),
    fetch('/api/analytics').then((r) => r.json()),
    fetch('/api/budgets').then((r) => r.json()),
  ]);

  return { expRes, analRes, budRes };
}

function DashboardContent() {
  // Data states
  const [transactions, setTransactions] = useState<IExpense[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary>({
    totalBalance: 0,
    totalIncome: 0,
    totalExpense: 0,
    savingsRate: 0,
    transactionCount: 0,
    categoryBreakdown: [],
    monthlyTrends: [],
    paymentDistribution: [],
  });
  const [budgets, setBudgets] = useState<IBudget[]>([]);

  // UI & Loading states
  const [isLoading, setIsLoading] = useState(true);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<IExpense | null>(null);
  const [reloadTrigger, setReloadTrigger] = useState(0);

  // Filters state
  const [filters, setFilters] = useState<FiltersState>({
    search: '',
    type: 'all',
    category: 'all',
    sort: 'date_desc',
  });

  const reloadData = () => {
    setReloadTrigger((prev) => prev + 1);
  };

  useEffect(() => {
    let active = true;

    fetchDashboardData(filters)
      .then(({ expRes, analRes, budRes }) => {
        if (!active) return;
        setIsLoading(false);

        if (expRes.status === 'fulfilled' && expRes.value?.success) {
          setTransactions(expRes.value.data || []);
        }

        if (analRes.status === 'fulfilled' && analRes.value?.success) {
          setAnalytics(analRes.value.data);
        }

        if (budRes.status === 'fulfilled' && budRes.value?.success) {
          setBudgets(budRes.value.data || []);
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
  }, [filters, reloadTrigger]);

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
    reloadData();
  };

  // Handle Delete Transaction
  const handleDeleteTransaction = async (id: string) => {
    const res = await fetch(`/api/expenses/${id}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    if (json.success) {
      reloadData();
    } else {
      alert(json.error || 'Failed to delete transaction');
    }
  };

  // Handle Save Budget
  const handleSaveBudget = async (category: string, monthlyLimit: number) => {
    const res = await fetch('/api/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, monthlyLimit }),
    });

    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error || 'Failed to save budget');
    }

    reloadData();
  };

  // Handle Delete Budget
  const handleDeleteBudget = async (id: string) => {
    if (confirm('Are you sure you want to remove this budget goal?')) {
      const res = await fetch(`/api/budgets?id=${id}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (json.success) {
        reloadData();
      }
    }
  };

  // Handle Seed Demo Data
  const handleSeed = async () => {
    try {
      setIsSeeding(true);
      const res = await fetch('/api/seed', { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        reloadData();
      } else {
        alert(json.error || 'Failed to seed sample data');
      }
    } catch {
      alert('Error connecting to backend seed API');
    } finally {
      setIsSeeding(false);
    }
  };

  // Export transactions to CSV
  const handleExportCSV = () => {
    if (transactions.length === 0) {
      alert('No transactions available to export.');
      return;
    }

    const exportRows = transactions.map((t) => ({
      Title: t.title,
      Type: t.type,
      Category: t.category,
      Amount: t.amount,
      PaymentMethod: t.paymentMethod,
      Date: new Date(t.date).toISOString().split('T')[0],
      Notes: t.notes || '',
    }));

    downloadCSV(exportRows, `expenses-export-${new Date().toISOString().split('T')[0]}.csv`);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 flex flex-col transition-colors">
      {/* Clean Navbar */}
      <Navbar
        onAddClick={() => {
          setEditingExpense(null);
          setIsTransactionModalOpen(true);
        }}
        onBudgetClick={() => setIsBudgetModalOpen(true)}
        onSeedClick={handleSeed}
        onExportClick={handleExportCSV}
        isSeeding={isSeeding}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Top Summary Metrics */}
        <SummaryCards
          totalBalance={analytics.totalBalance}
          totalIncome={analytics.totalIncome}
          totalExpense={analytics.totalExpense}
          savingsRate={analytics.savingsRate}
          transactionCount={analytics.transactionCount}
        />

        {/* Analytics Charts (Breakdown & Trends) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CategoryChart
            categories={analytics.categoryBreakdown}
            totalExpense={analytics.totalExpense}
          />
          <TrendChart trends={analytics.monthlyTrends} />
        </div>

        {/* Category Budgets Tracker */}
        <BudgetTracker
          budgets={budgets}
          onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
          onDeleteBudget={handleDeleteBudget}
        />

        {/* Transaction History & Filterable List */}
        <TransactionList
          transactions={transactions}
          isLoading={isLoading}
          onEdit={(expense) => {
            setEditingExpense(expense);
            setIsTransactionModalOpen(true);
          }}
          onDelete={handleDeleteTransaction}
          onFilterChange={(newFilters) => setFilters(newFilters)}
        />
      </main>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        isOpen={isTransactionModalOpen}
        onClose={() => {
          setIsTransactionModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveTransaction}
        editingExpense={editingExpense}
      />

      {/* Set Category Budget Modal */}
      <BudgetModal
        isOpen={isBudgetModalOpen}
        onClose={() => setIsBudgetModalOpen(false)}
        onSave={handleSaveBudget}
      />

      {/* Footer */}
      <footer className="border-t border-slate-200/80 dark:border-zinc-900 py-6 text-center text-xs text-slate-500 dark:text-zinc-500">
        <div className="max-w-7xl mx-auto px-4">
          ExpenseFlow &bull; Clean Personal Finance &amp; Expense Manager
        </div>
      </footer>
    </div>
  );
}

export default function HomePage() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <DashboardContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
