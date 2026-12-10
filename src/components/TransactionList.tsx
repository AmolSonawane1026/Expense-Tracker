'use client';

import React, { useState, useMemo } from 'react';
import { IExpense, EXPENSE_CATEGORIES } from '@/types/expense';
import { formatCurrency, formatDate } from '@/lib/utils';
import { confirmAction } from '@/lib/alerts';
import { getAvailableSalaryCycles } from '@/lib/salaryCycle';
import { CustomSelect, OptionType } from '@/components/ui/CustomSelect';
import {
  Search,
  Trash2,
  Edit2,
  Calendar,
  CreditCard,
  CalendarDays,
} from 'lucide-react';

interface TransactionListProps {
  transactions: IExpense[];
  isLoading: boolean;
  selectedCycle: string;
  onCycleChange: (cycleKey: string) => void;
  salaryCreditDay?: number;
  onEdit: (expense: IExpense) => void;
  onDelete: (id: string) => Promise<void>;
  onFilterChange: (filters: {
    search: string;
    type: string;
    status: string;
    category: string;
    sort: string;
  }) => void;
}

export default function TransactionList({
  transactions,
  isLoading,
  selectedCycle,
  onCycleChange,
  salaryCreditDay = 31,
  onEdit,
  onDelete,
  onFilterChange,
}: TransactionListProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [sort, setSort] = useState<string>('date_desc');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const cycles = useMemo(() => {
    return getAvailableSalaryCycles(salaryCreditDay);
  }, [salaryCreditDay]);

  const handleSearchChange = (val: string) => {
    setSearch(val);
    onFilterChange({ search: val, type: 'all', status: 'all', category, sort });
  };

  const handleCategoryChange = (val: string) => {
    setCategory(val);
    onFilterChange({ search, type: 'all', status: 'all', category: val, sort });
  };

  const handleSortChange = (val: string) => {
    setSort(val);
    onFilterChange({ search, type: 'all', status: 'all', category, sort: val });
  };

  const handleDeleteClick = async (id: string) => {
    const confirmed = await confirmAction({
      title: 'Delete Transaction?',
      text: 'This transaction will be permanently removed from your ledger.',
      confirmText: 'Delete',
      isDanger: true,
    });
    if (confirmed) {
      try {
        setDeletingId(id);
        await onDelete(id);
      } finally {
        setDeletingId(null);
      }
    }
  };

  const allCategories = [
    ...EXPENSE_CATEGORIES.map((c) => c.name),
    ...transactions.map((t) => t.category).filter(Boolean),
  ];
  const uniqueCategories = Array.from(new Set(allCategories));

  return (
    <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      {/* Top Header & Cycle Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 mb-4 border-b border-neutral-200 dark:border-[#22262E]">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Transactions Ledger
            </h3>
            <span className="text-[11px] font-medium tabular-nums px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-[#1A1D24] border border-neutral-200/80 dark:border-[#262A33] text-neutral-600 dark:text-neutral-300">
              {transactions.length}
            </span>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Monthly cycle runs 1st to last date of each month (salary credited on the{' '}
            {salaryCreditDay === 31 ? 'last day' : `${salaryCreditDay}th`} of every month)
          </p>
        </div>

        {/* Cycle Dropdown */}
        <div className="flex items-center gap-2 w-full sm:w-[300px] min-w-0">
          <CalendarDays className="h-4 w-4 text-neutral-400 dark:text-neutral-500 shrink-0" />
          <div className="flex-1 min-w-0">
            <CustomSelect
              id="salary-cycle-select"
              options={[
                { value: 'all', label: 'All Cycles (Lifetime)' },
                ...cycles.map((c) => ({
                  value: c.cycleKey,
                  label: `Cycle: ${c.label}`,
                })),
              ]}
              value={
                selectedCycle === 'all'
                  ? { value: 'all', label: 'All Cycles (Lifetime)' }
                  : {
                      value: selectedCycle,
                      label: cycles.find((c) => c.cycleKey === selectedCycle)
                        ? `Cycle: ${cycles.find((c) => c.cycleKey === selectedCycle)?.label}`
                        : selectedCycle,
                    }
              }
              onChange={(selected) => {
                if (selected) {
                  onCycleChange((selected as OptionType).value);
                }
              }}
              isClearable={false}
            />
          </div>
        </div>
      </div>

      {/* Filter Toolbar (Search, Category, Sort) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search title or notes..."
            className="w-full h-9 pl-8 pr-3 rounded-lg bg-white dark:bg-[#181B20] border border-neutral-200 dark:border-[#262A33] text-xs text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500"
          />
        </div>

        <div>
          <CustomSelect
            id="filter-category-select"
            options={[
              { value: 'all', label: 'All Categories' },
              ...uniqueCategories.map((c) => ({ value: c, label: c })),
            ]}
            value={
              category === 'all'
                ? { value: 'all', label: 'All Categories' }
                : { value: category, label: category }
            }
            onChange={(selected) => {
              if (selected) {
                handleCategoryChange((selected as OptionType).value);
              }
            }}
            placeholder="Category..."
            isClearable={false}
          />
        </div>

        <div>
          <CustomSelect
            id="filter-sort-select"
            options={[
              { value: 'date_desc', label: 'Newest First' },
              { value: 'date_asc', label: 'Oldest First' },
              { value: 'amount_desc', label: 'Highest Amount' },
              { value: 'amount_asc', label: 'Lowest Amount' },
            ]}
            value={
              sort === 'date_asc'
                ? { value: 'date_asc', label: 'Oldest First' }
                : sort === 'amount_desc'
                  ? { value: 'amount_desc', label: 'Highest Amount' }
                  : sort === 'amount_asc'
                    ? { value: 'amount_asc', label: 'Lowest Amount' }
                    : { value: 'date_desc', label: 'Newest First' }
            }
            onChange={(selected) => {
              if (selected) {
                handleSortChange((selected as OptionType).value);
              }
            }}
            placeholder="Sort by..."
            isClearable={false}
          />
        </div>
      </div>

      {/* Table / List */}
      {isLoading ? (
        <div className="py-14 text-center text-xs text-neutral-500 dark:text-neutral-400">
          Loading transactions...
        </div>
      ) : transactions.length === 0 ? (
        <div className="py-12 text-center border border-dashed border-neutral-200 dark:border-[#262A33] rounded-lg">
          <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
            No transactions in this cycle
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            Switch the month cycle or click &quot;Add Transaction&quot; to log an entry.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Card Layout (< 768px) */}
          <div className="md:hidden space-y-2.5">
            {transactions.map((item) => {
              const isExpense = item.type === 'expense';
              return (
                <div
                  key={item._id}
                  className="p-3.5 rounded-lg border border-neutral-200/90 dark:border-[#232730] bg-neutral-50/50 dark:bg-[#16191F] space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-neutral-900 dark:text-neutral-100 text-[13px] truncate">
                        {item.title}
                      </div>
                      {item.notes && (
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                          {item.notes}
                        </div>
                      )}
                    </div>
                    <div
                      className={`font-semibold text-[13px] tabular-nums shrink-0 ${
                        isExpense
                          ? 'text-neutral-900 dark:text-neutral-100'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {isExpense ? '-' : '+'}
                      {formatCurrency(item.amount)}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-neutral-200/60 dark:border-[#232730]">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-neutral-500 dark:text-neutral-400 min-w-0">
                      <span className="inline-block px-2 py-0.5 rounded bg-neutral-100 dark:bg-[#1A1D24] text-neutral-700 dark:text-neutral-300 border border-neutral-200/80 dark:border-[#262A33] font-medium truncate max-w-[140px]">
                        {item.category}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3 w-3 text-neutral-400" />
                        {formatDate(item.date)}
                      </span>
                      <span className="uppercase tracking-wide font-medium">
                        {item.paymentMethod.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="p-1.5 rounded-md text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-[#1E222A] cursor-pointer"
                        title="Edit transaction details"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteClick(item._id)}
                        disabled={deletingId === item._id}
                        className="p-1.5 rounded-md text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-neutral-100 dark:hover:bg-[#1E222A] disabled:opacity-50 cursor-pointer"
                        title="Delete transaction"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop & Tablet Table (>= 768px) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
            <thead className="border-b border-neutral-200 dark:border-[#22262E] text-neutral-500 dark:text-neutral-400 font-medium text-[11px] uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Transaction</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Payment</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 px-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-[#1E222A]">
              {transactions.map((item) => {
                const isExpense = item.type === 'expense';

                return (
                  <tr
                    key={item._id}
                    className="hover:bg-neutral-50/80 dark:hover:bg-[#171A21] group"
                  >
                    {/* Title & Notes */}
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-neutral-900 dark:text-neutral-100 text-[13px]">
                        {item.title}
                      </div>
                      {item.notes && (
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 max-w-xs truncate mt-0.5">
                          {item.notes}
                        </div>
                      )}
                    </td>

                    {/* Category */}
                    <td className="py-2.5 px-3">
                      <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-neutral-100 dark:bg-[#1A1D24] text-neutral-700 dark:text-neutral-300 border border-neutral-200/80 dark:border-[#262A33]">
                        {item.category}
                      </span>
                    </td>

                    {/* Payment Method */}
                    <td className="py-2.5 px-3">
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400 uppercase tracking-wide font-medium">
                        <CreditCard className="h-3 w-3 text-neutral-400" />
                        {item.paymentMethod.replace('_', ' ')}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="py-2.5 px-3 text-neutral-600 dark:text-neutral-400 tabular-nums whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3 w-3 text-neutral-400" />
                        {formatDate(item.date)}
                      </span>
                    </td>

                    {/* Amount */}
                    <td className="py-2.5 px-3 text-right font-semibold text-[13px] tabular-nums whitespace-nowrap">
                      <span
                        className={
                          isExpense
                            ? 'text-neutral-900 dark:text-neutral-100'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }
                      >
                        {isExpense ? '-' : '+'}
                        {formatCurrency(item.amount)}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-2.5 px-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          className="p-1.5 rounded-md text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-[#1E222A] cursor-pointer"
                          title="Edit transaction details"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(item._id)}
                          disabled={deletingId === item._id}
                          className="p-1.5 rounded-md text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-neutral-100 dark:hover:bg-[#1E222A] disabled:opacity-50 cursor-pointer"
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
        </>
      )}
    </div>
  );
}
