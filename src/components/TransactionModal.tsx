'use client';

import React, { useState } from 'react';
import { useFormik } from 'formik';
import {
  IExpense,
  TransactionType,
  PaymentMethod,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '@/types/expense';
import { transactionYupSchema } from '@/lib/yupSchemas';
import { X, PlusCircle, Check } from 'lucide-react';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (transactionData: Partial<IExpense>) => Promise<void>;
  editingExpense: IExpense | null;
}

interface FormInnerProps {
  editingExpense: IExpense | null;
  onClose: () => void;
  onSave: (transactionData: Partial<IExpense>) => Promise<void>;
}

function TransactionForm({ editingExpense, onClose, onSave }: FormInnerProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const initialDate = (() => {
    if (editingExpense?.date) {
      const d = new Date(editingExpense.date);
      if (!isNaN(d.getTime())) return d.toISOString().split('T')[0];
    }
    return new Date().toISOString().split('T')[0];
  })();

  const initialCategory =
    editingExpense?.category ||
    (editingExpense?.type === 'income' ? INCOME_CATEGORIES[0].name : EXPENSE_CATEGORIES[0].name);

  const formik = useFormik({
    initialValues: {
      type: (editingExpense?.type || 'expense') as TransactionType,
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
    <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden transition-colors">
      {/* Modal Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <PlusCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          {editingExpense ? 'Edit Transaction' : 'Add New Transaction'}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 transition cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Modal Form with Formik + Yup */}
      <form onSubmit={formik.handleSubmit} noValidate className="p-6 space-y-4">
        {serverError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-600 dark:text-rose-400 font-medium">
            {serverError}
          </div>
        )}

        {/* Type Selector (Expense vs Income) */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-zinc-800/80 rounded-xl">
          <button
            type="button"
            onClick={() => handleTypeChange('expense')}
            className={`py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
              formik.values.type === 'expense'
                ? 'bg-rose-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('income')}
            className={`py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
              formik.values.type === 'income'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Income
          </button>
        </div>

        {/* Title */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
            Title / Description
          </label>
          <input
            type="text"
            name="title"
            value={formik.values.title}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            placeholder="e.g. Grocery Shopping, Monthly Salary..."
            className={`w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition ${
              formik.touched.title && formik.errors.title
                ? 'border-rose-500 focus:ring-rose-500/30'
                : 'border-slate-200 dark:border-zinc-700 focus:ring-emerald-500/30 focus:border-emerald-500'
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
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              Amount
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400 font-semibold">
                ₹
              </span>
              <input
                type="text"
                name="amount"
                value={formik.values.amount}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="0.00"
                className={`w-full pl-8 pr-3.5 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition ${
                  formik.touched.amount && formik.errors.amount
                    ? 'border-rose-500 focus:ring-rose-500/30'
                    : 'border-slate-200 dark:border-zinc-700 focus:ring-emerald-500/30 focus:border-emerald-500'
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
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              Date
            </label>
            <input
              type="date"
              name="date"
              value={formik.values.date}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className={`w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 transition cursor-pointer ${
                formik.touched.date && formik.errors.date
                  ? 'border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-200 dark:border-zinc-700 focus:ring-emerald-500/30 focus:border-emerald-500'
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
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              Category
            </label>
            <select
              name="category"
              value={formik.values.category}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition cursor-pointer"
            >
              {categories.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            {formik.touched.category && formik.errors.category ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                {formik.errors.category}
              </p>
            ) : null}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              Payment Method
            </label>
            <select
              name="paymentMethod"
              value={formik.values.paymentMethod}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition cursor-pointer"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm.value} value={pm.value}>
                  {pm.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
            Notes (Optional)
          </label>
          <textarea
            name="notes"
            value={formik.values.notes}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            rows={2}
            placeholder="Add extra remarks..."
            className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition resize-none"
          />
          {formik.touched.notes && formik.errors.notes ? (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
              {formik.errors.notes}
            </p>
          ) : null}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            disabled={formik.isSubmitting}
            className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={formik.isSubmitting}
            className="flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <Check className="h-4 w-4 stroke-[2.5]" />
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
}: TransactionModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-200">
      <TransactionForm
        key={editingExpense?._id || 'new-transaction'}
        editingExpense={editingExpense}
        onClose={onClose}
        onSave={onSave}
      />
    </div>
  );
}
