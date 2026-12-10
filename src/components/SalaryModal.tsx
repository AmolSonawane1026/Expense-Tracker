'use client';

import React, { useState, useMemo } from 'react';
import { useFormik } from 'formik';
import { salaryYupSchema } from '@/lib/yupSchemas';
import { getAvailableSalaryCycles, getCycleForDate } from '@/lib/salaryCycle';
import {
  resolveEffectiveFromCycle,
  resolveForwardDefaultForCycle,
  type SalaryCycleEntry,
} from '@/lib/salaryResolver';
import { CustomSelect, OptionType } from '@/components/ui/CustomSelect';
import { X, Check, IndianRupee, CalendarDays } from 'lucide-react';

interface SalaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCycle: string;
  defaultSalary: number;
  defaultSalaryEffectiveFrom?: string;
  currentCreditDay: number;
  cycleSalaries: Record<string, number>;
  cycleSalaryEntries?: SalaryCycleEntry[];
  onSaveSalary: (payload: {
    cycleKey: string;
    inHandSalary: number;
    salaryCreditDay: number;
    applyAsDefault: boolean;
  }) => Promise<void>;
}

interface SalaryFormProps {
  onClose: () => void;
  initialCycleKey: string;
  defaultSalary: number;
  defaultSalaryEffectiveFrom: string;
  currentCreditDay: number;
  cycleSalaries: Record<string, number>;
  cycleSalaryEntries: SalaryCycleEntry[];
  onSaveSalary: SalaryModalProps['onSaveSalary'];
}

function getOrdinalSuffix(day: number): string {
  if (day >= 11 && day <= 13) return 'th';
  switch (day % 10) {
    case 1:
      return 'st';
    case 2:
      return 'nd';
    case 3:
      return 'rd';
    default:
      return 'th';
  }
}

function formatDayLabel(day: number): string {
  if (day === 31) return 'Last day of every month (28th/29th/30th/31st)';
  const base = `${day}${getOrdinalSuffix(day)} of every month`;
  if (day === 1) return `${base} (First Day)`;
  return base;
}

function SalaryForm({
  onClose,
  initialCycleKey,
  defaultSalary,
  defaultSalaryEffectiveFrom,
  currentCreditDay,
  cycleSalaries,
  cycleSalaryEntries,
  onSaveSalary,
}: SalaryFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const resolvedEntries = useMemo<SalaryCycleEntry[]>(() => {
    if (cycleSalaryEntries.length > 0) return cycleSalaryEntries;
    return Object.entries(cycleSalaries).map(([cycleKey, inHandSalary]) => ({
      cycleKey,
      inHandSalary,
    }));
  }, [cycleSalaryEntries, cycleSalaries]);

  const effectiveFromCycle = useMemo(
    () =>
      resolveEffectiveFromCycle(
        defaultSalaryEffectiveFrom,
        defaultSalary,
        resolvedEntries,
        currentCreditDay || 31
      ),
    [defaultSalaryEffectiveFrom, defaultSalary, resolvedEntries, currentCreditDay]
  );

  const getInitialSalaryForCycle = (cycleKey: string): string => {
    if (Object.prototype.hasOwnProperty.call(cycleSalaries, cycleKey)) {
      return cycleSalaries[cycleKey].toString();
    }
    const forward = resolveForwardDefaultForCycle(
      cycleKey,
      resolvedEntries,
      defaultSalary,
      effectiveFromCycle
    );
    return forward > 0 ? forward.toString() : '';
  };

  const initialAmount = useMemo(
    () => getInitialSalaryForCycle(initialCycleKey),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cycleSalaries, resolvedEntries, initialCycleKey, defaultSalary, effectiveFromCycle]
  );

  const formik = useFormik({
    initialValues: {
      cycleKey: initialCycleKey,
      inHandSalary: initialAmount,
      salaryCreditDay: currentCreditDay || 31,
      applyAsDefault: false,
    },
    validationSchema: salaryYupSchema,
    onSubmit: async (values, { setSubmitting }) => {
      setServerError(null);
      try {
        await onSaveSalary({
          cycleKey: values.cycleKey,
          inHandSalary: parseFloat(values.inHandSalary),
          salaryCreditDay: Number(values.salaryCreditDay),
          applyAsDefault: values.applyAsDefault,
        });
        onClose();
      } catch (err) {
        setServerError(err instanceof Error ? err.message : 'Failed to update in-hand salary');
      } finally {
        setSubmitting(false);
      }
    },
  });

  const cycles = useMemo(
    () => getAvailableSalaryCycles(formik.values.salaryCreditDay),
    [formik.values.salaryCreditDay]
  );

  const dayOptions: OptionType[] = useMemo(
    () =>
      Array.from({ length: 31 }, (_, i) => i + 1).map((d) => ({
        value: d.toString(),
        label: formatDayLabel(d),
      })),
    []
  );

  const hasSavedCycleValue = Object.prototype.hasOwnProperty.call(
    cycleSalaries,
    formik.values.cycleKey
  );

  return (
    <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#262A33] rounded-xl w-full max-w-md max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-neutral-200 dark:border-[#22262E] shrink-0">
        <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
          <IndianRupee className="h-4 w-4 text-neutral-500 dark:text-neutral-400" />
          Set Monthly In-Hand Salary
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

        {/* Month / Cycle Selector */}
        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1 flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5 text-neutral-400" />
            Salary Month / Cycle
          </label>
          <CustomSelect
            id="salary-cycle-modal-select"
            options={cycles.map((c) => {
              const saved = Object.prototype.hasOwnProperty.call(cycleSalaries, c.cycleKey);
              return {
                value: c.cycleKey,
                label: saved ? `${c.label} (Set)` : c.label,
              };
            })}
            value={(() => {
              const found = cycles.find((c) => c.cycleKey === formik.values.cycleKey);
              return {
                value: formik.values.cycleKey,
                label: found ? found.label : formik.values.cycleKey,
              };
            })()}
            onChange={(selected) => {
              if (!selected) return;
              const nextCycle = (selected as OptionType).value;
              formik.setFieldValue('cycleKey', nextCycle);
              formik.setFieldValue('inHandSalary', getInitialSalaryForCycle(nextCycle));
            }}
            isClearable={false}
          />
          <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            {hasSavedCycleValue
              ? 'Custom in-hand salary is already saved for this cycle.'
              : 'Expenses and remaining balance for this cycle will align to this amount.'}
          </p>
        </div>

        {/* In-Hand Salary Amount */}
        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            In-Hand Salary (₹)
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-neutral-400 font-medium">
              ₹
            </span>
            <input
              type="text"
              name="inHandSalary"
              value={formik.values.inHandSalary}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder="e.g. 72000"
              className={`w-full h-9 pl-7 pr-3 rounded-lg bg-white dark:bg-[#181B20] border text-sm tabular-nums text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 ${
                formik.touched.inHandSalary && formik.errors.inHandSalary
                  ? 'border-rose-500 focus:ring-rose-500/20'
                  : 'border-neutral-200 dark:border-[#262A33] focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500'
              }`}
            />
          </div>
          {formik.touched.inHandSalary && formik.errors.inHandSalary ? (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
              {formik.errors.inHandSalary}
            </p>
          ) : null}
        </div>

        {/* Salary Credit Day */}
        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Salary Credit Day of the Month
          </label>
          <CustomSelect
            id="salary-credit-day-select"
            options={dayOptions}
            value={{
              value: formik.values.salaryCreditDay.toString(),
              label: formatDayLabel(formik.values.salaryCreditDay),
            }}
            onChange={(selected) => {
              if (selected) {
                formik.setFieldValue(
                  'salaryCreditDay',
                  parseInt((selected as OptionType).value, 10)
                );
              }
            }}
            isClearable={false}
          />
          <p className="mt-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
            Monthly cycle runs from the 1st to the last date of each month. Your salary is credited on the last day of the month.
          </p>
        </div>

        {/* Apply as default option */}
        <label className="flex items-start gap-2.5 p-3 rounded-lg bg-neutral-50 dark:bg-[#16191F] border border-neutral-200/80 dark:border-[#232730] cursor-pointer">
          <input
            type="checkbox"
            name="applyAsDefault"
            checked={formik.values.applyAsDefault}
            onChange={formik.handleChange}
            className="mt-0.5 h-4 w-4 rounded border-neutral-300 dark:border-neutral-600 accent-neutral-900 dark:accent-neutral-100 cursor-pointer"
          />
          <span className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
            Also apply as default monthly in-hand salary from this month to upcoming months
          </span>
        </label>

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
            <span>{formik.isSubmitting ? 'Saving...' : 'Save In-Hand Salary'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default function SalaryModal({
  isOpen,
  onClose,
  selectedCycle,
  defaultSalary,
  defaultSalaryEffectiveFrom = '',
  currentCreditDay,
  cycleSalaries,
  cycleSalaryEntries = [],
  onSaveSalary,
}: SalaryModalProps) {
  if (!isOpen) return null;

  const initialCycleKey =
    selectedCycle && selectedCycle !== 'all'
      ? selectedCycle
      : getCycleForDate(new Date(), currentCreditDay || 31);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs">
      <SalaryForm
        key={`${initialCycleKey}-${currentCreditDay}`}
        onClose={onClose}
        initialCycleKey={initialCycleKey}
        defaultSalary={defaultSalary}
        defaultSalaryEffectiveFrom={defaultSalaryEffectiveFrom}
        currentCreditDay={currentCreditDay}
        cycleSalaries={cycleSalaries}
        cycleSalaryEntries={cycleSalaryEntries}
        onSaveSalary={onSaveSalary}
      />
    </div>
  );
}
