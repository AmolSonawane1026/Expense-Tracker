'use client';

import React, { useState, useMemo } from 'react';
import { IExpense, EXPENSE_CATEGORIES, INCOME_CATEGORIES, TransactionStatus } from '@/types/expense';
import { formatCurrency, formatDate } from '@/lib/utils';
import { getAvailableSalaryCycles } from '@/lib/salaryCycle';
import { CustomSelect, OptionType } from '@/components/ui/CustomSelect';
import {
  Search,
  Trash2,
  Edit2,
  Calendar,
  CreditCard,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
} from 'lucide-react';

interface TransactionListProps {
  transactions: IExpense[];
  isLoading: boolean;
  selectedCycle: string;
  onCycleChange: (cycleKey: string) => void;
  salaryCreditDay?: number;
  onEdit: (expense: IExpense) => void;
  onDelete: (id: string) => Promise<void>;
  onStatusChange: (id: string, newStatus: TransactionStatus) => Promise<void>;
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
  onStatusChange,
  onFilterChange,
}: TransactionListProps) {
  const [search, setSearch] = useState('');
  const [type, setType] = useState<string>('all');
  const [status, setStatus] = useState<string>('all');
  const [category, setCategory] = useState<string>('all');
  const [sort, setSort] = useState<string>('date_desc');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  const cycles = useMemo(() => {
    return getAvailableSalaryCycles(salaryCreditDay);
  }, [salaryCreditDay]);

  const handleSearchChange = (val: string) => {
    setSearch(val);
    onFilterChange({ search: val, type, status, category, sort });
  };

  const handleTypeChange = (val: string) => {
    setType(val);
    onFilterChange({ search, type: val, status, category, sort });
  };

  const handleStatusChange = (val: string) => {
    setStatus(val);
    onFilterChange({ search, type, status: val, category, sort });
  };

  const handleCategoryChange = (val: string) => {
    setCategory(val);
    onFilterChange({ search, type, status, category: val, sort });
  };

  const handleSortChange = (val: string) => {
    setSort(val);
    onFilterChange({ search, type, status, category, sort: val });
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

  const handleRowStatusChange = async (id: string, newStatus: TransactionStatus) => {
    try {
      setUpdatingStatusId(id);
      await onStatusChange(id, newStatus);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const allCategories = [
    ...EXPENSE_CATEGORIES.map((c) => c.name),
    ...INCOME_CATEGORIES.map((c) => c.name),
    ...transactions.map((t) => t.category).filter(Boolean),
  ];
  const uniqueCategories = Array.from(new Set(allCategories));

  const statusCounts = useMemo(() => {
    return transactions.reduce(
      (acc, t) => {
        const s = t.status || 'paid';
        acc[s] = (acc[s] || 0) + 1;
        return acc;
      },
      { paid: 0, pending: 0, note: 0 } as Record<string, number>
    );
  }, [transactions]);

  const statusSelectOptions: OptionType[] = [
    { value: 'paid', label: 'Paid', color: '#10b981' },
    { value: 'pending', label: 'Pending', color: '#f59e0b' },
    { value: 'note', label: 'Note', color: '#64748b' },
  ];

  return (
    <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      {/* Top Header & Cycle Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-[#22262E]">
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
        <div className="flex items-center gap-2 self-start sm:self-center min-w-[260px] sm:min-w-[300px]">
          <CalendarDays className="h-4 w-4 text-neutral-400 dark:text-neutral-500 shrink-0" />
          <div className="flex-1">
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

      {/* Status Quick Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 pt-4 pb-4">
        <button
          type="button"
          onClick={() => handleStatusChange('all')}
          className={`h-7 px-2.5 rounded-md text-xs font-medium cursor-pointer flex items-center gap-1.5 border ${
            status === 'all'
              ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-neutral-100 dark:text-neutral-950 dark:border-neutral-100'
              : 'bg-neutral-50 dark:bg-[#16191F] text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-[#262A33] hover:bg-neutral-100 dark:hover:bg-[#1E222A]'
          }`}
        >
          <span>All</span>
          <span className="text-[10px] tabular-nums opacity-75">{transactions.length}</span>
        </button>

        <button
          type="button"
          onClick={() => handleStatusChange('paid')}
          className={`h-7 px-2.5 rounded-md text-xs font-medium cursor-pointer flex items-center gap-1.5 border ${
            status === 'paid'
              ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-neutral-100 dark:text-neutral-950 dark:border-neutral-100'
              : 'bg-neutral-50 dark:bg-[#16191F] text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-[#262A33] hover:bg-neutral-100 dark:hover:bg-[#1E222A]'
          }`}
        >
          <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
          <span>Paid</span>
          <span className="text-[10px] tabular-nums opacity-75">{statusCounts.paid || 0}</span>
        </button>

        <button
          type="button"
          onClick={() => handleStatusChange('pending')}
          className={`h-7 px-2.5 rounded-md text-xs font-medium cursor-pointer flex items-center gap-1.5 border ${
            status === 'pending'
              ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-neutral-100 dark:text-neutral-950 dark:border-neutral-100'
              : 'bg-neutral-50 dark:bg-[#16191F] text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-[#262A33] hover:bg-neutral-100 dark:hover:bg-[#1E222A]'
          }`}
        >
          <Clock className="h-3 w-3 text-amber-600 dark:text-amber-400" />
          <span>Pending</span>
          <span className="text-[10px] tabular-nums opacity-75">{statusCounts.pending || 0}</span>
        </button>

        <button
          type="button"
          onClick={() => handleStatusChange('note')}
          className={`h-7 px-2.5 rounded-md text-xs font-medium cursor-pointer flex items-center gap-1.5 border ${
            status === 'note'
              ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-neutral-100 dark:text-neutral-950 dark:border-neutral-100'
              : 'bg-neutral-50 dark:bg-[#16191F] text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-[#262A33] hover:bg-neutral-100 dark:hover:bg-[#1E222A]'
          }`}
        >
          <FileText className="h-3 w-3 text-neutral-400" />
          <span>Notes</span>
          <span className="text-[10px] tabular-nums opacity-75">{statusCounts.note || 0}</span>
        </button>
      </div>

      {/* Filter Toolbar (Search, Type, Category, Sort) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mb-5">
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
            id="filter-type-select"
            options={[
              { value: 'all', label: 'All Types' },
              { value: 'expense', label: 'Expenses Only' },
              { value: 'income', label: 'Income Only' },
            ]}
            value={
              type === 'expense'
                ? { value: 'expense', label: 'Expenses Only' }
                : type === 'income'
                  ? { value: 'income', label: 'Income Only' }
                  : { value: 'all', label: 'All Types' }
            }
            onChange={(selected) => {
              if (selected) {
                handleTypeChange((selected as OptionType).value);
              }
            }}
            placeholder="Type..."
            isClearable={false}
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
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-neutral-200 dark:border-[#22262E] text-neutral-500 dark:text-neutral-400 font-medium text-[11px] uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Status</th>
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
                const currentStatus = item.status || 'paid';
                const isUpdatingThis = updatingStatusId === item._id;
                const currentStatusOption =
                  statusSelectOptions.find((o) => o.value === currentStatus) ||
                  statusSelectOptions[0];

                return (
                  <tr
                    key={item._id}
                    className="hover:bg-neutral-50/80 dark:hover:bg-[#171A21] group"
                  >
                    {/* 1-Click Status Selector */}
                    <td className="py-2.5 px-3 min-w-[130px]">
                      <CustomSelect
                        id={`status-row-${item._id}`}
                        isDisabled={isUpdatingThis}
                        options={statusSelectOptions}
                        value={currentStatusOption}
                        formatOptionLabel={(opt) => (
                          <div className="flex items-center gap-2">
                            <span
                              className="h-1.5 w-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: opt.color || '#71717a' }}
                            />
                            <span>{opt.label}</span>
                          </div>
                        )}
                        onChange={(selected) => {
                          if (selected) {
                            handleRowStatusChange(
                              item._id,
                              (selected as OptionType).value as TransactionStatus
                            );
                          }
                        }}
                        isClearable={false}
                        isSearchable={false}
                      />
                    </td>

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
                            ? currentStatus === 'pending'
                              ? 'text-amber-600 dark:text-amber-400'
                              : currentStatus === 'note'
                                ? 'text-neutral-500 dark:text-neutral-400'
                                : 'text-neutral-900 dark:text-neutral-100'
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
      )}
    </div>
  );
}
