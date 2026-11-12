'use client';

import React, { useState } from 'react';
import { useFormik } from 'formik';
import { EXPENSE_CATEGORIES } from '@/types/expense';
import { budgetYupSchema } from '@/lib/yupSchemas';
import { X, Target, Check } from 'lucide-react';

interface BudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (category: string, monthlyLimit: number) => Promise<void>;
}

export default function BudgetModal({ isOpen, onClose, onSave }: BudgetModalProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const formik = useFormik({
    initialValues: {
      category: EXPENSE_CATEGORIES[0].name,
      monthlyLimit: '',
    },
    validationSchema: budgetYupSchema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      setServerError(null);
      try {
        await onSave(values.category, parseFloat(values.monthlyLimit));
        resetForm();
        onClose();
      } catch (err) {
        setServerError(err instanceof Error ? err.message : 'Failed to save budget limit');
      } finally {
        setSubmitting(false);
      }
    },
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden transition-colors">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Target className="h-5 w-5 text-indigo-500" />
            Set Category Budget
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={formik.handleSubmit} noValidate className="p-6 space-y-4">
          {serverError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-600 dark:text-rose-400 font-medium">
              {serverError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              Select Category
            </label>
            <select
              name="category"
              value={formik.values.category}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition cursor-pointer"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              Monthly Spending Limit (₹)
            </label>
            <input
              type="text"
              name="monthlyLimit"
              value={formik.values.monthlyLimit}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder="e.g. 500"
              className={`w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition ${
                formik.touched.monthlyLimit && formik.errors.monthlyLimit
                  ? 'border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-200 dark:border-zinc-700 focus:ring-indigo-500/30 focus:border-indigo-500'
              }`}
            />
            {formik.touched.monthlyLimit && formik.errors.monthlyLimit ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                {formik.errors.monthlyLimit}
              </p>
            ) : null}
          </div>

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
              className="flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Check className="h-4 w-4 stroke-[2.5]" />
              <span>{formik.isSubmitting ? 'Saving...' : 'Set Budget'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
