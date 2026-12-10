'use client';

import React, { useState } from 'react';
import { useFormik } from 'formik';
import { EXPENSE_CATEGORIES, IBudget } from '@/types/expense';
import { budgetYupSchema } from '@/lib/yupSchemas';
import { formatCurrency } from '@/lib/utils';
import { CustomSelect, OptionType } from '@/components/ui/CustomSelect';
import { X, Target, Check, AlertTriangle } from 'lucide-react';

interface BudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingBudget?: IBudget | null;
  inHandSalary?: number;
  currentTotalBudgetCap?: number;
  onSave: (category: string, monthlyLimit: number, subCategory?: string) => Promise<void>;
}

interface BudgetFormProps {
  onClose: () => void;
  editingBudget: IBudget | null;
  inHandSalary: number;
  currentTotalBudgetCap: number;
  onSave: (category: string, monthlyLimit: number, subCategory?: string) => Promise<void>;
}

function isStandardCategory(category: string): boolean {
  return EXPENSE_CATEGORIES.some(
    (c) => c.name.toLowerCase() === category.trim().toLowerCase()
  );
}

function BudgetForm({
  onClose,
  editingBudget,
  inHandSalary,
  currentTotalBudgetCap,
  onSave,
}: BudgetFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const initialCategory = editingBudget?.category || (EXPENSE_CATEGORIES[0].name as string);
  const [entryMode, setEntryMode] = useState<'select' | 'write'>(() =>
    editingBudget && !isStandardCategory(editingBudget.category) ? 'write' : 'select'
  );

  const formik = useFormik({
    initialValues: {
      category: initialCategory,
      subCategory: editingBudget?.subCategory || '',
      monthlyLimit: editingBudget ? editingBudget.monthlyLimit.toString() : '',
    },
    validationSchema: budgetYupSchema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      setServerError(null);
      try {
        const trimmedCategory = values.category.trim();
        const isMisc = trimmedCategory.toLowerCase() === 'miscellaneous expense';
        const trimmedSub =
          isMisc && values.subCategory.trim() ? values.subCategory.trim() : undefined;

        await onSave(trimmedCategory, parseFloat(values.monthlyLimit), trimmedSub);
        resetForm();
        setEntryMode('select');
        onClose();
      } catch (err) {
        setServerError(err instanceof Error ? err.message : 'Failed to save budget limit');
      } finally {
        setSubmitting(false);
      }
    },
  });

  const enteredLimit = parseFloat(formik.values.monthlyLimit);
  const baseOtherCaps = Math.max(
    0,
    currentTotalBudgetCap - (editingBudget ? editingBudget.monthlyLimit : 0)
  );
  const projectedTotalCap =
    baseOtherCaps + (!isNaN(enteredLimit) && enteredLimit > 0 ? enteredLimit : 0);
  const projectedRemaining = inHandSalary > 0 ? inHandSalary - projectedTotalCap : 0;
  const availableBeforeThis = inHandSalary > 0 ? inHandSalary - baseOtherCaps : 0;
  const isMiscellaneous =
    formik.values.category.trim().toLowerCase() === 'miscellaneous expense';

  const handleModeChange = (mode: 'select' | 'write') => {
    setEntryMode(mode);
    if (mode === 'write') {
      formik.setFieldValue('category', '');
      formik.setFieldValue('subCategory', '');
      formik.setFieldTouched('category', false);
    } else {
      formik.setFieldValue('category', EXPENSE_CATEGORIES[0].name);
      formik.setFieldValue('subCategory', '');
      formik.setFieldTouched('category', false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#262A33] rounded-xl w-full max-w-md max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-neutral-200 dark:border-[#22262E] shrink-0">
        <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
          <Target className="h-4 w-4 text-neutral-500 dark:text-neutral-400" />
          {editingBudget ? 'Edit Category Budget' : 'Set Category Budget'}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#1E222A] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={formik.handleSubmit} noValidate className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
        {serverError && (
          <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-400 font-medium">
            {serverError}
          </div>
        )}

        {/* Mode Toggle: Select from Dropdown vs Write Custom Expense */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300">
              Budget Category / Expense
            </label>
            <div className="inline-flex rounded-md bg-neutral-100 dark:bg-[#181B20] border border-neutral-200/80 dark:border-[#262A33] p-0.5 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => handleModeChange('select')}
                className={`px-2 py-0.5 rounded cursor-pointer ${
                  entryMode === 'select'
                    ? 'bg-white dark:bg-[#262A33] text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`}
              >
                Choose List
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('write')}
                className={`px-2 py-0.5 rounded cursor-pointer ${
                  entryMode === 'write'
                    ? 'bg-white dark:bg-[#262A33] text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`}
              >
                Write Expense
              </button>
            </div>
          </div>

          {entryMode === 'select' ? (
            <CustomSelect<OptionType>
              id="budget-category-select"
              options={EXPENSE_CATEGORIES.map((c) => ({ value: c.name, label: c.name }))}
              value={
                formik.values.category
                  ? { value: formik.values.category, label: formik.values.category }
                  : null
              }
              onChange={(selected) => {
                const val = selected ? selected.value : '';
                formik.setFieldValue('category', val);
                if (val.trim().toLowerCase() !== 'miscellaneous expense') {
                  formik.setFieldValue('subCategory', '');
                }
              }}
              hasError={Boolean(formik.touched.category && formik.errors.category)}
              placeholder="Select category..."
              isClearable={false}
            />
          ) : (
            <input
              type="text"
              name="category"
              value={formik.values.category}
              onChange={(e) => {
                formik.handleChange(e);
                if (e.target.value.trim().toLowerCase() !== 'miscellaneous expense') {
                  formik.setFieldValue('subCategory', '');
                }
              }}
              onBlur={formik.handleBlur}
              placeholder="Write custom expense name (e.g. Pet Care, Gym)..."
              className={`w-full h-9 px-3 rounded-lg bg-white dark:bg-[#181B20] border text-sm text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 ${
                formik.touched.category && formik.errors.category
                  ? 'border-rose-500 focus:ring-rose-500/20'
                  : 'border-neutral-200 dark:border-[#262A33] focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500'
              }`}
            />
          )}

          {formik.touched.category && formik.errors.category ? (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
              {formik.errors.category}
            </p>
          ) : null}
        </div>

        {/* Sub-option when Miscellaneous Expense is selected/entered */}
        {isMiscellaneous && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                What is this Miscellaneous Expense?
              </label>
              <span className="text-[11px] text-neutral-400 dark:text-neutral-500">
                Sub-detail
              </span>
            </div>
            <input
              type="text"
              name="subCategory"
              value={formik.values.subCategory}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder="e.g. Gifts, home repairs, sudden purchases..."
              className={`w-full h-9 px-3 rounded-lg bg-white dark:bg-[#181B20] border text-sm text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 ${
                formik.touched.subCategory && formik.errors.subCategory
                  ? 'border-rose-500 focus:ring-rose-500/20'
                  : 'border-neutral-200 dark:border-[#262A33] focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500'
              }`}
            />
            {formik.touched.subCategory && formik.errors.subCategory ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                {formik.errors.subCategory}
              </p>
            ) : null}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Monthly Spending Limit (₹)
          </label>
          <input
            type="text"
            name="monthlyLimit"
            value={formik.values.monthlyLimit}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            placeholder="e.g. 15000"
            className={`w-full h-9 px-3 rounded-lg bg-white dark:bg-[#181B20] border text-sm tabular-nums text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 ${
              formik.touched.monthlyLimit && formik.errors.monthlyLimit
                ? 'border-rose-500 focus:ring-rose-500/20'
                : 'border-neutral-200 dark:border-[#262A33] focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500'
            }`}
          />
          {formik.touched.monthlyLimit && formik.errors.monthlyLimit ? (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
              {formik.errors.monthlyLimit}
            </p>
          ) : null}

          {inHandSalary > 0 && (
            <div className="mt-2 p-2.5 rounded-lg bg-neutral-50 dark:bg-[#16191F] border border-neutral-200/80 dark:border-[#232730] text-[11px] tabular-nums space-y-1">
              <div className="flex items-center justify-between text-neutral-600 dark:text-neutral-300">
                <span>Available from In-Hand Salary:</span>
                <strong className="font-semibold text-neutral-900 dark:text-neutral-100">
                  {formatCurrency(availableBeforeThis)}
                </strong>
              </div>
              {!isNaN(enteredLimit) && enteredLimit > 0 && (
                <div
                  className={`flex items-center justify-between ${
                    projectedRemaining < 0
                      ? 'text-rose-600 dark:text-rose-400 font-medium'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    {projectedRemaining < 0 && <AlertTriangle className="h-3 w-3" />}
                    Remaining after this budget:
                  </span>
                  <strong className="font-semibold">
                    {formatCurrency(projectedRemaining)}
                  </strong>
                </div>
              )}
            </div>
          )}
        </div>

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
            <span>
              {formik.isSubmitting
                ? 'Saving...'
                : editingBudget
                  ? 'Update Budget'
                  : 'Set Budget'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default function BudgetModal({
  isOpen,
  onClose,
  editingBudget = null,
  inHandSalary = 0,
  currentTotalBudgetCap = 0,
  onSave,
}: BudgetModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs">
      <BudgetForm
        key={editingBudget?._id || 'new-budget'}
        onClose={onClose}
        editingBudget={editingBudget}
        inHandSalary={inHandSalary}
        currentTotalBudgetCap={currentTotalBudgetCap}
        onSave={onSave}
      />
    </div>
  );
}
