'use client';

import React, { useState, useMemo } from 'react';
import { useFormik } from 'formik';
import {
  IExpense,
  IBudget,
  TransactionType,
  TransactionStatus,
  PaymentMethod,
  PAYMENT_METHODS,
} from '@/types/expense';
import { transactionYupSchema } from '@/lib/yupSchemas';
import { formatCurrency } from '@/lib/utils';
import { getCycleRangeByKey } from '@/lib/salaryCycle';
import { CustomSelect, OptionType } from '@/components/ui/CustomSelect';
import { X, Receipt, Check, AlertTriangle } from 'lucide-react';

interface BudgetOptionType extends OptionType {
  monthlyLimit: number;
  spent: number;
  subCategory?: string;
}

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (transactionData: Partial<IExpense>) => Promise<void>;
  editingExpense: IExpense | null;
  budgets?: IBudget[];
  initialCategory?: string;
  selectedCycle?: string;
  salaryCreditDay?: number;
}

interface FormInnerProps {
  editingExpense: IExpense | null;
  budgets: IBudget[];
  preselectedCategory?: string;
  onClose: () => void;
  onSave: (transactionData: Partial<IExpense>) => Promise<void>;
  selectedCycle?: string;
  salaryCreditDay?: number;
}

function toLocalDateInputValue(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getSuggestedTitle(category: string, budgets: IBudget[]): string {
  const trimmed = category.trim();
  if (!trimmed) return '';
  const match = budgets.find(
    (b) => b.category.trim().toLowerCase() === trimmed.toLowerCase()
  );
  if (match?.subCategory) {
    return `${match.category} - ${match.subCategory}`;
  }
  return match ? match.category : trimmed;
}

function TransactionForm({
  editingExpense,
  budgets,
  preselectedCategory,
  onClose,
  onSave,
  selectedCycle,
  salaryCreditDay = 31,
}: FormInnerProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const findMatchingBudget = (cat: string): IBudget | undefined => {
    const target = cat.trim().toLowerCase();
    if (!target) return undefined;
    return budgets.find((b) => b.category.trim().toLowerCase() === target);
  };

  const initialDate = (() => {
    if (editingExpense?.date) {
      const d = new Date(editingExpense.date);
      if (!isNaN(d.getTime())) return toLocalDateInputValue(d);
    }
    const today = new Date();
    if (selectedCycle && selectedCycle !== 'all') {
      const range = getCycleRangeByKey(selectedCycle, salaryCreditDay);
      if (range) {
        if (today < range.startDate) return toLocalDateInputValue(range.startDate);
        if (today > range.endDate) return toLocalDateInputValue(range.endDate);
      }
    }
    return toLocalDateInputValue(today);
  })();

  const [expenseMode, setExpenseMode] = useState<'budget' | 'write'>(() => {
    if (editingExpense?.category) {
      const matched = findMatchingBudget(editingExpense.category);
      return matched ? 'budget' : 'write';
    }
    if (preselectedCategory) {
      return findMatchingBudget(preselectedCategory) ? 'budget' : 'write';
    }
    return budgets.length > 0 ? 'budget' : 'write';
  });

  const initialCategory = (() => {
    if (editingExpense?.category) {
      const matched = findMatchingBudget(editingExpense.category);
      return matched ? matched.category : editingExpense.category;
    }
    if (preselectedCategory) {
      const matched = findMatchingBudget(preselectedCategory);
      return matched ? matched.category : preselectedCategory;
    }
    return budgets.length > 0 ? budgets[0].category : '';
  })();

  const formik = useFormik({
    initialValues: {
      type: (editingExpense?.type || 'expense') as TransactionType,
      status: 'paid' as TransactionStatus,
      title: editingExpense?.title || '',
      amount: editingExpense ? editingExpense.amount.toString() : '',
      category: initialCategory,
      paymentMethod: (editingExpense?.paymentMethod || 'upi') as PaymentMethod,
      date: initialDate,
      notes: editingExpense?.notes || '',
    },
    validationSchema: transactionYupSchema,
    onSubmit: async (values, { setSubmitting }) => {
      setServerError(null);
      try {
        const cleanCategory = values.category.trim();
        const autoTitle = (
          getSuggestedTitle(cleanCategory, budgets) || cleanCategory
        ).slice(0, 120);

        await onSave({
          title: autoTitle,
          amount: parseFloat(values.amount),
          type: values.type,
          status: 'paid',
          category: cleanCategory,
          paymentMethod: values.paymentMethod,
          date: new Date(values.date),
          notes: values.notes.trim() || undefined,
        });
        onClose();
      } catch (err) {
        setServerError(err instanceof Error ? err.message : 'Failed to save transaction');
      } finally {
        setSubmitting(false);
      }
    },
  });

  const handleExpenseModeChange = (mode: 'budget' | 'write') => {
    setExpenseMode(mode);
    formik.setFieldTouched('category', false);
    if (mode === 'write') {
      formik.setFieldValue('category', '');
    } else {
      const nextCat = budgets.length > 0 ? budgets[0].category : '';
      formik.setFieldValue('category', nextCat);
    }
  };

  const budgetOptions: BudgetOptionType[] = useMemo(
    () =>
      budgets.map((b) => ({
        value: b.category,
        label: b.category,
        monthlyLimit: b.monthlyLimit,
        spent: b.spent || 0,
        subCategory: b.subCategory,
      })),
    [budgets]
  );

  const selectedBudget = useMemo(() => {
    const target = formik.values.category.trim().toLowerCase();
    if (!target) return undefined;
    return budgets.find((b) => b.category.trim().toLowerCase() === target);
  }, [budgets, formik.values.category]);

  const parsedAmount = parseFloat(formik.values.amount);
  const existingExpenseContribution =
    editingExpense &&
    editingExpense.type === 'expense' &&
    editingExpense.status !== 'note' &&
    selectedBudget &&
    editingExpense.category.trim().toLowerCase() === selectedBudget.category.trim().toLowerCase()
      ? editingExpense.amount
      : 0;

  const budgetSpentBeforeThis = selectedBudget
    ? Math.max(0, (selectedBudget.spent || 0) - existingExpenseContribution)
    : 0;
  const budgetLeftBeforeThis = selectedBudget
    ? selectedBudget.monthlyLimit - budgetSpentBeforeThis
    : 0;
  const budgetLeftAfterThis =
    selectedBudget && !isNaN(parsedAmount) && parsedAmount > 0
      ? budgetLeftBeforeThis - parsedAmount
      : budgetLeftBeforeThis;

  const projectedSpent =
    selectedBudget && !isNaN(parsedAmount) && parsedAmount > 0
      ? budgetSpentBeforeThis + parsedAmount
      : budgetSpentBeforeThis;
  const projectedPct =
    selectedBudget && selectedBudget.monthlyLimit > 0
      ? Math.min(100, Math.round((projectedSpent / selectedBudget.monthlyLimit) * 100))
      : 0;

  return (
    <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#262A33] rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
      {/* Modal Header */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4.5 border-b border-neutral-200 dark:border-[#22262E] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-neutral-100 dark:bg-[#1A1D24] border border-neutral-200/80 dark:border-[#262A33] flex items-center justify-center text-neutral-700 dark:text-neutral-200 shrink-0">
            <Receipt className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 truncate">
              {editingExpense ? 'Edit Expense' : 'Add Expense'}
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
              Select from your monthly budgets or write a custom expense
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#1E222A] cursor-pointer shrink-0"
          aria-label="Close modal"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Modal Form */}
      <form
        onSubmit={formik.handleSubmit}
        noValidate
        className="flex flex-col flex-1 min-h-0"
      >
        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto flex-1">
          {serverError && (
            <div className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-400 font-medium">
              {serverError}
            </div>
          )}

          {/* 1. Budget / Expense Selector */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Budget / Expense
              </label>

              <div className="inline-flex rounded-lg bg-neutral-100 dark:bg-[#181B20] border border-neutral-200/80 dark:border-[#262A33] p-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => handleExpenseModeChange('budget')}
                  className={`px-3 py-1 rounded-md cursor-pointer ${
                    expenseMode === 'budget'
                      ? 'bg-white dark:bg-[#262A33] text-neutral-900 dark:text-neutral-100 shadow-xs'
                      : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
                  }`}
                >
                  My Budgets ({budgets.length})
                </button>
                <button
                  type="button"
                  onClick={() => handleExpenseModeChange('write')}
                  className={`px-3 py-1 rounded-md cursor-pointer ${
                    expenseMode === 'write'
                      ? 'bg-white dark:bg-[#262A33] text-neutral-900 dark:text-neutral-100 shadow-xs'
                      : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
                  }`}
                >
                  Write My Choice
                </button>
              </div>
            </div>

            {expenseMode === 'budget' ? (
              budgets.length === 0 ? (
                <div className="p-3.5 rounded-lg bg-neutral-50 dark:bg-[#16191F] border border-dashed border-neutral-200 dark:border-[#262A33] text-xs text-neutral-500 dark:text-neutral-400 flex items-center justify-between gap-2">
                  <span>No added budgets found for this cycle.</span>
                  <button
                    type="button"
                    onClick={() => handleExpenseModeChange('write')}
                    className="font-medium text-neutral-900 dark:text-neutral-100 hover:underline cursor-pointer shrink-0"
                  >
                    Write custom expense
                  </button>
                </div>
              ) : (
                <CustomSelect<BudgetOptionType>
                  id="transaction-budget-select"
                  size="md"
                  options={budgetOptions}
                  value={
                    budgetOptions.find(
                      (o) =>
                        o.value.trim().toLowerCase() ===
                        formik.values.category.trim().toLowerCase()
                    ) || null
                  }
                  formatOptionLabel={(opt, { context }) => {
                    const left = opt.monthlyLimit - opt.spent;
                    return (
                      <div className="flex items-center justify-between gap-4 w-full">
                        <div className="min-w-0">
                          {context === 'value' ? (
                            <span className="truncate block">
                              {opt.label}
                              {opt.subCategory ? ` · ${opt.subCategory}` : ''}
                            </span>
                          ) : (
                            <>
                              <span className="truncate block">{opt.label}</span>
                              {opt.subCategory && (
                                <span className="text-[11px] opacity-70 truncate block">
                                  {opt.subCategory}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                        <span className="text-xs tabular-nums opacity-80 shrink-0">
                          {formatCurrency(opt.monthlyLimit)} &middot; {formatCurrency(left)} left
                        </span>
                      </div>
                    );
                  }}
                  onChange={(selected) => {
                    const val = selected ? selected.value : '';
                    formik.setFieldValue('category', val);
                  }}
                  hasError={Boolean(formik.touched.category && formik.errors.category)}
                  placeholder="Choose from your added budgets..."
                  isClearable={false}
                />
              )
            ) : (
              <input
                type="text"
                name="category"
                value={formik.values.category}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Write your choice expense (e.g. Coffee, Cab, Medical)..."
                className={`w-full h-[42px] px-3.5 rounded-lg bg-white dark:bg-[#181B20] border text-sm text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 ${
                  formik.touched.category && formik.errors.category
                    ? 'border-rose-500 focus:ring-rose-500/20'
                    : 'border-neutral-200 dark:border-[#262A33] focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500'
                }`}
              />
            )}

            {formik.touched.category && formik.errors.category ? (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400 font-medium">
                {formik.errors.category}
              </p>
            ) : null}

            {/* Clean Budget Metrics Strip */}
            {selectedBudget && (
              <div className="mt-3 p-3.5 rounded-xl bg-neutral-50 dark:bg-[#16191F] border border-neutral-200/80 dark:border-[#232730] space-y-2.5">
                <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
                  <div>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">
                      Budget Limit
                    </span>
                    <strong className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {formatCurrency(selectedBudget.monthlyLimit)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">
                      Already Spent
                    </span>
                    <strong className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {formatCurrency(budgetSpentBeforeThis)}
                    </strong>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">
                      {!isNaN(parsedAmount) && parsedAmount > 0 ? 'After Expense' : 'Remaining'}
                    </span>
                    <strong
                      className={`font-semibold inline-flex items-center gap-1 ${
                        budgetLeftAfterThis < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {budgetLeftAfterThis < 0 && <AlertTriangle className="h-3 w-3" />}
                      {budgetLeftAfterThis < 0
                        ? `Over ${formatCurrency(Math.abs(budgetLeftAfterThis))}`
                        : formatCurrency(budgetLeftAfterThis)}
                    </strong>
                  </div>
                </div>

                <div className="w-full h-1.5 rounded-full bg-neutral-200/80 dark:bg-[#232730] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      budgetLeftAfterThis < 0
                        ? 'bg-rose-600 dark:bg-rose-500'
                        : projectedPct >= 75
                          ? 'bg-amber-500'
                          : 'bg-emerald-600 dark:bg-emerald-500'
                    }`}
                    style={{ width: `${projectedPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* 2. Amount & Date (Clean 2-Column Row) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="h-6 flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Amount (₹)
                </label>
                {!editingExpense && selectedBudget && budgetLeftBeforeThis > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      formik.setFieldValue('amount', budgetLeftBeforeThis.toString());
                      formik.setFieldTouched('amount', false);
                    }}
                    className="text-[11px] leading-none font-medium px-2 py-1 rounded bg-neutral-100 dark:bg-[#1E222A] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/80 dark:hover:bg-[#282D37] border border-neutral-200/80 dark:border-[#2E3440] tabular-nums cursor-pointer"
                  >
                    Fill {formatCurrency(budgetLeftBeforeThis)}
                  </button>
                )}
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-neutral-400 font-medium">
                  ₹
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  name="amount"
                  value={formik.values.amount}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="0.00"
                  className={`w-full h-[42px] pl-8 pr-3.5 rounded-lg bg-white dark:bg-[#181B20] border text-sm font-medium tabular-nums text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 ${
                    formik.touched.amount && formik.errors.amount
                      ? 'border-rose-500 focus:ring-rose-500/20'
                      : 'border-neutral-200 dark:border-[#262A33] focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500'
                  }`}
                />
              </div>
              {formik.touched.amount && formik.errors.amount ? (
                <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400 font-medium">
                  {formik.errors.amount}
                </p>
              ) : null}
            </div>

            <div>
              <div className="h-6 flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Date
                </label>
              </div>
              <input
                type="date"
                name="date"
                value={formik.values.date}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                className={`w-full h-[42px] px-3.5 rounded-lg bg-white dark:bg-[#181B20] border text-sm tabular-nums text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 cursor-pointer ${
                  formik.touched.date && formik.errors.date
                    ? 'border-rose-500 focus:ring-rose-500/20'
                    : 'border-neutral-200 dark:border-[#262A33] focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500'
                }`}
              />
              {formik.touched.date && formik.errors.date ? (
                <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400 font-medium">
                  {formik.errors.date}
                </p>
              ) : null}
            </div>
          </div>

          {/* 3. Payment Method */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
              Payment Method
            </label>
            <CustomSelect
              id="transaction-payment-select"
              size="md"
              options={PAYMENT_METHODS.map((pm) => ({ value: pm.value, label: pm.label }))}
              value={{
                value: formik.values.paymentMethod,
                label:
                  PAYMENT_METHODS.find((pm) => pm.value === formik.values.paymentMethod)?.label ||
                  formik.values.paymentMethod,
              }}
              onChange={(selected) => {
                if (selected) {
                  formik.setFieldValue('paymentMethod', (selected as OptionType).value);
                }
              }}
              placeholder="Select payment method..."
              isClearable={false}
            />
          </div>

          {/* 4. Notes */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
              Notes{' '}
              <span className="text-neutral-400 dark:text-neutral-500 font-normal">
                (Optional)
              </span>
            </label>
            <textarea
              name="notes"
              value={formik.values.notes}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              rows={3}
              placeholder="Add extra remarks or reference details..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#181B20] border border-neutral-200 dark:border-[#262A33] text-sm text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500 resize-none"
            />
            {formik.touched.notes && formik.errors.notes ? (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400 font-medium">
                {formik.errors.notes}
              </p>
            ) : null}
          </div>
        </div>

        {/* Sticky Footer Actions */}
        <div className="flex items-center justify-end gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-t border-neutral-200 dark:border-[#22262E] bg-neutral-50/50 dark:bg-[#0F1115] shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={formik.isSubmitting}
            className="h-10 px-4.5 text-xs font-medium rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#1E222A] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={formik.isSubmitting}
            className="h-10 flex items-center gap-1.5 px-5 text-xs font-semibold rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-neutral-100 dark:hover:bg-neutral-200 dark:text-neutral-950 disabled:opacity-50 cursor-pointer"
          >
            <Check className="h-3.5 w-3.5 stroke-[2.2]" />
            <span>
              {formik.isSubmitting
                ? 'Saving...'
                : editingExpense
                  ? 'Update Expense'
                  : 'Save Expense'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default function TransactionModal({
  isOpen,
  onClose,
  onSave,
  editingExpense,
  budgets = [],
  initialCategory,
  selectedCycle,
  salaryCreditDay,
}: TransactionModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs">
      <TransactionForm
        key={`${editingExpense?._id || 'new-transaction'}-${initialCategory || ''}-${selectedCycle || 'default'}-${budgets.length}`}
        editingExpense={editingExpense}
        budgets={budgets}
        preselectedCategory={initialCategory}
        onClose={onClose}
        onSave={onSave}
        selectedCycle={selectedCycle}
        salaryCreditDay={salaryCreditDay}
      />
    </div>
  );
}
