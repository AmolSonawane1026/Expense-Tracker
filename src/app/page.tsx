'use client';

import React, { useState, useEffect } from 'react';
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
import { AlertTriangle, RefreshCw } from 'lucide-react';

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

  const [healthRes, expRes, analRes, budRes] = await Promise.allSettled([
    fetch('/api/health').then((r) => r.json()),
    fetch(`/api/expenses?${params.toString()}`).then((r) => r.json()),
    fetch('/api/analytics').then((r) => r.json()),
    fetch('/api/budgets').then((r) => r.json()),
  ]);

  return { healthRes, expRes, analRes, budRes };
}

export default function HomePage() {
  const [dbStatus, setDbStatus] = useState<'connected' | 'connecting' | 'disconnected'>('connecting');
  const [dbError, setDbError] = useState<string | null>(null);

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
      .then(({ healthRes, expRes, analRes, budRes }) => {
        if (!active) return;
        setIsLoading(false);

        if (healthRes.status === 'fulfilled' && healthRes.value?.status === 'connected') {
          setDbStatus('connected');
          setDbError(null);
        } else {
          setDbStatus('disconnected');
          const errMsg =
            healthRes.status === 'fulfilled'
              ? healthRes.value?.error
              : 'Database connection failed';
          setDbError(errMsg || 'Cannot reach database. Verify MONGODB_URI in .env.local');
        }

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
        setDbStatus('disconnected');
        setDbError('Error communicating with backend API.');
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
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <Navbar
        dbStatus={dbStatus}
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
        {/* Offline / DB Connection Notification Banner */}
        {dbStatus === 'disconnected' && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg">
            <div className="flex items-start sm:items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <p className="text-sm font-semibold">MongoDB Connection Required</p>
                <p className="text-xs text-amber-300/80">
                  {dbError || 'Please start your MongoDB service or configure MONGODB_URI in .env.local.'}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setDbStatus('connecting');
                reloadData();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 transition flex-shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry Connection</span>
            </button>
          </div>
        )}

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
      <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4">
          Personal Expense Tracker &bull; Built with Next.js 16, Tailwind CSS, TypeScript &amp; MongoDB
        </div>
      </footer>
    </div>
  );
}
