'use client';

import React, { useState } from 'react';
import { useFormik } from 'formik';
import {
  IExpense,
  TransactionType,
  TransactionStatus,
  PaymentMethod,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  STATUS_OPTIONS,
} from '@/types/expense';
import { transactionYupSchema } from '@/lib/yupSchemas';
import { getCycleRangeByKey } from '@/lib/salaryCycle';
import { CustomSelect, CustomCreatableSelect, OptionType } from '@/components/ui/CustomSelect';
import { X, PlusCircle, Check } from 'lucide-react';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (transactionData: Partial<IExpense>) => Promise<void>;
  editingExpense: IExpense | null;
  selectedCycle?: string;
  salaryCreditDay?: number;
}

interface FormInnerProps {
  editingExpense: IExpense | null;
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

function TransactionForm({
  editingExpense,
  onClose,
  onSave,
  selectedCycle,
  salaryCreditDay = 31,
}: FormInnerProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const initialDate = (() => {
    if (editingExpense?.date) {
      const d = new Date(editingExpense.date);
      if (!isNaN(d.getTime())) return d.toISOString().split('T')[0];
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

  const initialCategory =
    editingExpense?.category ||
    (editingExpense?.type === 'income' ? INCOME_CATEGORIES[0].name : EXPENSE_CATEGORIES[0].name);

  const formik = useFormik({
    initialValues: {
      type: (editingExpense?.type || 'expense') as TransactionType,
      status: (editingExpense?.status || 'paid') as TransactionStatus,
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
        await onSave({
          title: values.title.trim(),
          amount: parseFloat(values.amount),
          type: values.type,
          status: values.status,
          category: values.category.trim(),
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

  const handleTypeChange = (newType: TransactionType) => {
    formik.setFieldValue('type', newType);
    if (newType === 'expense') {
      formik.setFieldValue('category', EXPENSE_CATEGORIES[0].name);
    } else {
      formik.setFieldValue('category', INCOME_CATEGORIES[0].name);
    }
  };

  const categories = formik.values.type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  return (
    <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#262A33] rounded-xl w-full max-w-lg shadow-2xl overflow-hidden">
      {/* Modal Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 dark:border-[#22262E]">
        <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
          <PlusCircle className="h-4 w-4 text-neutral-500 dark:text-neutral-400" />
          {editingExpense ? 'Edit Transaction' : 'Add Transaction'}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#1E222A] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Modal Form */}
      <form onSubmit={formik.handleSubmit} noValidate className="p-5 space-y-4">
        {serverError && (
          <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-400 font-medium">
            {serverError}
          </div>
        )}

        {/* Type Selector (Expense vs Income) */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100 dark:bg-[#181B20] border border-neutral-200/80 dark:border-[#262A33] rounded-lg">
          <button
            type="button"
            onClick={() => handleTypeChange('expense')}
            className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              formik.values.type === 'expense'
                ? 'bg-white dark:bg-[#262A33] text-neutral-900 dark:text-neutral-100 shadow-xs'
                : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('income')}
            className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              formik.values.type === 'income'
                ? 'bg-white dark:bg-[#262A33] text-neutral-900 dark:text-neutral-100 shadow-xs'
                : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            Income
          </button>
        </div>

        {/* Status Selector (Paid, Pending, Note) */}
        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
            Transaction Status
          </label>
          <div className="grid grid-cols-3 gap-2">
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => formik.setFieldValue('status', opt.value)}
                className={`h-8 px-2 text-xs font-medium rounded-lg border cursor-pointer flex items-center justify-center gap-1.5 ${
                  formik.values.status === opt.value
                    ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-neutral-100 dark:text-neutral-950 dark:border-neutral-100'
                    : 'bg-white dark:bg-[#181B20] text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-[#262A33] hover:bg-neutral-50 dark:hover:bg-[#1E222A]'
                }`}
              >
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Title */}
        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Title / Description
          </label>
          <input
            type="text"
            name="title"
            value={formik.values.title}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            placeholder="e.g. Grocery Shopping, Monthly Rent..."
            className={`w-full h-9 px-3 rounded-lg bg-white dark:bg-[#181B20] border text-sm text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 ${
              formik.touched.title && formik.errors.title
                ? 'border-rose-500 focus:ring-rose-500/20'
                : 'border-neutral-200 dark:border-[#262A33] focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500'
            }`}
          />
          {formik.touched.title && formik.errors.title ? (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
              {formik.errors.title}
            </p>
          ) : null}
        </div>

        {/* Amount & Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Amount
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-neutral-400 font-medium">
                ₹
              </span>
              <input
                type="text"
                name="amount"
                value={formik.values.amount}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="0.00"
                className={`w-full h-9 pl-7 pr-3 rounded-lg bg-white dark:bg-[#181B20] border text-sm tabular-nums text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 ${
                  formik.touched.amount && formik.errors.amount
                    ? 'border-rose-500 focus:ring-rose-500/20'
                    : 'border-neutral-200 dark:border-[#262A33] focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500'
                }`}
              />
            </div>
            {formik.touched.amount && formik.errors.amount ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                {formik.errors.amount}
              </p>
            ) : null}
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Date
            </label>
            <input
              type="date"
              name="date"
              value={formik.values.date}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className={`w-full h-9 px-3 rounded-lg bg-white dark:bg-[#181B20] border text-sm tabular-nums text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 cursor-pointer ${
                formik.touched.date && formik.errors.date
                  ? 'border-rose-500 focus:ring-rose-500/20'
                  : 'border-neutral-200 dark:border-[#262A33] focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500'
              }`}
            />
            {formik.touched.date && formik.errors.date ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                {formik.errors.date}
              </p>
            ) : null}
          </div>
        </div>

        {/* Category & Payment Method */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                Category
              </label>
              <span className="text-[11px] text-neutral-400 dark:text-neutral-500">
                Type or choose
              </span>
            </div>
            <CustomCreatableSelect<OptionType>
              id="transaction-category-select"
              options={categories.map((c) => ({ value: c.name, label: c.name }))}
              value={
                formik.values.category
                  ? { value: formik.values.category, label: formik.values.category }
                  : null
              }
              onChange={(selected) => {
                formik.setFieldValue('category', selected ? selected.value : '');
              }}
              onCreateOption={(inputValue) => {
                formik.setFieldValue('category', inputValue.trim());
              }}
              hasError={Boolean(formik.touched.category && formik.errors.category)}
              placeholder="Type or select category..."
              isClearable={false}
            />
            {formik.touched.category && formik.errors.category ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                {formik.errors.category}
              </p>
            ) : null}
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Payment Method
            </label>
            <CustomSelect
              id="transaction-payment-select"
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
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Notes (Optional)
          </label>
          <textarea
            name="notes"
            value={formik.values.notes}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            rows={2}
            placeholder="Add extra remarks..."
            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#181B20] border border-neutral-200 dark:border-[#262A33] text-sm text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500 resize-none"
          />
          {formik.touched.notes && formik.errors.notes ? (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
              {formik.errors.notes}
            </p>
          ) : null}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-neutral-200 dark:border-[#22262E]">
          <button
            type="button"
            onClick={onClose}
            disabled={formik.isSubmitting}
            className="h-9 px-4 text-xs font-medium rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#1E222A] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={formik.isSubmitting}
            className="h-9 flex items-center gap-1.5 px-4 text-xs font-medium rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-neutral-100 dark:hover:bg-neutral-200 dark:text-neutral-950 disabled:opacity-50 cursor-pointer"
          >
            <Check className="h-3.5 w-3.5 stroke-[2.2]" />
            <span>{formik.isSubmitting ? 'Saving...' : editingExpense ? 'Update' : 'Save'}</span>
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
  selectedCycle,
  salaryCreditDay,
}: TransactionModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <TransactionForm
        key={`${editingExpense?._id || 'new-transaction'}-${selectedCycle || 'default'}`}
        editingExpense={editingExpense}
        onClose={onClose}
        onSave={onSave}
        selectedCycle={selectedCycle}
        salaryCreditDay={salaryCreditDay}
      />
    </div>
  );
}
