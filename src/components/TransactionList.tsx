'use client';

import React, { useState } from 'react';
import { IExpense, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '@/types/expense';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Search, Filter, ArrowUpDown, Trash2, Edit2, Calendar, CreditCard } from 'lucide-react';

interface TransactionListProps {
  transactions: IExpense[];
  isLoading: boolean;
  onEdit: (expense: IExpense) => void;
  onDelete: (id: string) => Promise<void>;
  onFilterChange: (filters: {
    search: string;
    type: string;
    category: string;
    sort: string;
  }) => void;
}

export default function TransactionList({
  transactions,
  isLoading,
  onEdit,
  onDelete,
  onFilterChange,
}: TransactionListProps) {
  const [search, setSearch] = useState('');
  const [type, setType] = useState<string>('all');
  const [category, setCategory] = useState<string>('all');
  const [sort, setSort] = useState<string>('date_desc');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleSearchChange = (val: string) => {
    setSearch(val);
    onFilterChange({ search: val, type, category, sort });
  };

  const handleTypeChange = (val: string) => {
    setType(val);
    onFilterChange({ search, type: val, category, sort });
  };

  const handleCategoryChange = (val: string) => {
    setCategory(val);
    onFilterChange({ search, type, category: val, sort });
  };

  const handleSortChange = (val: string) => {
    setSort(val);
    onFilterChange({ search, type, category, sort: val });
  };

  const handleDeleteClick = async (id: string) => {
    if (confirm('Are you sure you want to delete this transaction?')) {
      try {
        setDeletingId(id);
        await onDelete(id);
      } finally {
        setDeletingId(null);
      }
    }
  };

  const allCategories = [...EXPENSE_CATEGORIES.map((c) => c.name), ...INCOME_CATEGORIES.map((c) => c.name)];
  const uniqueCategories = Array.from(new Set(allCategories));

  return (
    <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
      {/* Header & Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Transactions History</h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400">Search, filter and manage records</p>
        </div>

        {/* Filter Toolbar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search transactions..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          {/* Type Filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            <select
              value={type}
              onChange={(e) => handleTypeChange(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="all">All Types</option>
              <option value="expense">Expenses Only</option>
              <option value="income">Income Only</option>
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="all">All Categories</option>
              {uniqueCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Selector */}
          <div className="relative">
            <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            <select
              value={sort}
              onChange={(e) => handleSortChange(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="date_desc">Newest First</option>
              <option value="date_asc">Oldest First</option>
              <option value="amount_desc">Highest Amount</option>
              <option value="amount_asc">Lowest Amount</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table / List */}
      {isLoading ? (
        <div className="py-16 text-center text-xs text-slate-500 dark:text-zinc-400 animate-pulse">
          Loading transactions...
        </div>
      ) : transactions.length === 0 ? (
        <div className="py-12 text-center border border-dashed border-slate-200 dark:border-zinc-800 rounded-xl">
          <p className="text-sm font-semibold text-slate-700 dark:text-zinc-300">No transactions match your filter</p>
          <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1">
            Try clearing filters or click &quot;Add Transaction&quot; to log a record.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 uppercase font-semibold text-[11px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Transaction</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60">
              {transactions.map((item) => {
                const isExpense = item.type === 'expense';

                return (
                  <tr
                    key={item._id}
                    className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition group"
                  >
                    {/* Title & Notes */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 dark:text-zinc-100 text-sm">{item.title}</div>
                      {item.notes && (
                        <div className="text-[11px] text-slate-500 dark:text-zinc-400 max-w-xs truncate">
                          {item.notes}
                        </div>
                      )}
                    </td>

                    {/* Category */}
                    <td className="py-3 px-4">
                      <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 border border-slate-200/60 dark:border-zinc-700/60">
                        {item.category}
                      </span>
                    </td>

                    {/* Payment Method */}
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-zinc-400 uppercase tracking-wider font-medium">
                        <CreditCard className="h-3 w-3 text-slate-400" />
                        {item.paymentMethod.replace('_', ' ')}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="py-3 px-4 text-slate-600 dark:text-zinc-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3 w-3 text-slate-400" />
                        {formatDate(item.date)}
                      </span>
                    </td>

                    {/* Amount */}
                    <td className="py-3 px-4 text-right font-bold text-sm">
                      <span
                        className={
                          isExpense
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }
                      >
                        {isExpense ? '-' : '+'}
                        {formatCurrency(item.amount)}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                          title="Edit transaction"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(item._id)}
                          disabled={deletingId === item._id}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-zinc-800 transition disabled:opacity-50 cursor-pointer"
                          title="Delete transaction"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
