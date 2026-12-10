import type { IMonthlySalaryDocument } from '@/models/MonthlySalary';
import { getCycleForDate, getCycleRangeByKey } from '@/lib/salaryCycle';

export type SalaryCycleEntry = Pick<
  IMonthlySalaryDocument,
  'cycleKey' | 'inHandSalary' | 'applyToUpcoming'
>;

export interface ResolvedSalaryInfo {
  defaultMonthlySalary: number;
  defaultSalaryEffectiveFrom: string;
  configuredSalary: number;
  effectiveSalary: number;
  hasCycleSalary: boolean;
  isUsingDefaultSalary: boolean;
  resolvedCycleKey: string;
  resolvedCycleLabel: string;
  salaryByCycle: Record<string, number>;
}

const CYCLE_KEY_REGEX = /^\d{4}-\d{2}$/;

/**
 * Determine the earliest effective YYYY-MM cycle for a legacy default salary
 * when `defaultSalaryEffectiveFrom` has not been recorded yet.
 */
export function resolveEffectiveFromCycle(
  defaultSalaryEffectiveFrom: string | undefined,
  defaultMonthlySalary: number,
  salaryDocs: SalaryCycleEntry[],
  creditDay: number
): string {
  if (defaultSalaryEffectiveFrom && CYCLE_KEY_REGEX.test(defaultSalaryEffectiveFrom)) {
    return defaultSalaryEffectiveFrom;
  }
  if (defaultMonthlySalary <= 0) {
    return '';
  }

  const validCycleKeys = salaryDocs
    .map((d) => d.cycleKey)
    .filter((k) => CYCLE_KEY_REGEX.test(k))
    .sort();

  if (validCycleKeys.length > 0) {
    const matchingKeys = salaryDocs
      .filter((d) => d.inHandSalary === defaultMonthlySalary && CYCLE_KEY_REGEX.test(d.cycleKey))
      .map((d) => d.cycleKey)
      .sort();
    return matchingKeys.length > 0 ? matchingKeys[0] : validCycleKeys[0];
  }

  return getCycleForDate(new Date(), creditDay);
}

/**
 * Resolve forward-only inherited salary for a given YYYY-MM cycle.
 * Salaries only apply from their set cycle onward to upcoming cycles,
 * never retroactively to earlier months.
 */
export function resolveForwardDefaultForCycle(
  targetCycleKey: string,
  salaryDocs: SalaryCycleEntry[],
  defaultMonthlySalary: number,
  effectiveFromCycle: string
): number {
  if (!CYCLE_KEY_REGEX.test(targetCycleKey)) {
    return 0;
  }

  // 1. Prefer the latest explicitly marked `applyToUpcoming` entry <= targetCycleKey
  const carryForwardCandidates = salaryDocs
    .filter(
      (d) =>
        d.applyToUpcoming &&
        CYCLE_KEY_REGEX.test(d.cycleKey) &&
        d.cycleKey <= targetCycleKey
    )
    .sort((a, b) => a.cycleKey.localeCompare(b.cycleKey));

  if (carryForwardCandidates.length > 0) {
    return carryForwardCandidates[carryForwardCandidates.length - 1].inHandSalary;
  }

  // 2. Fallback to user's defaultMonthlySalary only on or after effectiveFromCycle
  if (
    defaultMonthlySalary > 0 &&
    effectiveFromCycle &&
    CYCLE_KEY_REGEX.test(effectiveFromCycle) &&
    targetCycleKey >= effectiveFromCycle
  ) {
    return defaultMonthlySalary;
  }

  return 0;
}

export function resolveCycleSalary({
  cycleKey,
  creditDay,
  defaultMonthlySalary,
  defaultSalaryEffectiveFrom,
  salaryDocs,
  totalIncome = 0,
}: {
  cycleKey: string | null | undefined;
  creditDay: number;
  defaultMonthlySalary: number;
  defaultSalaryEffectiveFrom?: string;
  salaryDocs: SalaryCycleEntry[];
  totalIncome?: number;
}): ResolvedSalaryInfo {
  const salaryByCycle: Record<string, number> = {};
  for (const doc of salaryDocs) {
    salaryByCycle[doc.cycleKey] = doc.inHandSalary;
  }

  const effectiveFromCycle = resolveEffectiveFromCycle(
    defaultSalaryEffectiveFrom,
    defaultMonthlySalary,
    salaryDocs,
    creditDay
  );

  const cycleRange = getCycleRangeByKey(cycleKey || '', creditDay);

  let hasCycleSalary = false;
  let isUsingDefaultSalary = false;
  let configuredSalary = 0;
  let resolvedCycleKey = cycleKey || getCycleForDate(new Date(), creditDay);
  let resolvedCycleLabel = 'All Cycles (Lifetime)';

  const resolveSingleCycle = (targetKey: string) => {
    hasCycleSalary = Object.prototype.hasOwnProperty.call(salaryByCycle, targetKey);
    if (hasCycleSalary) {
      configuredSalary = salaryByCycle[targetKey];
    } else {
      const inherited = resolveForwardDefaultForCycle(
        targetKey,
        salaryDocs,
        defaultMonthlySalary,
        effectiveFromCycle
      );
      if (inherited > 0) {
        configuredSalary = inherited;
        isUsingDefaultSalary = true;
      }
    }
  };

  if (cycleRange) {
    resolvedCycleKey = cycleRange.cycleKey;
    resolvedCycleLabel = cycleRange.label;
    resolveSingleCycle(cycleRange.cycleKey);
  } else if (cycleKey === 'all') {
    resolvedCycleKey = 'all';
    if (salaryDocs.length > 0) {
      hasCycleSalary = true;
      configuredSalary = salaryDocs.reduce((sum, doc) => sum + doc.inHandSalary, 0);
    } else if (defaultMonthlySalary > 0) {
      configuredSalary = defaultMonthlySalary;
      isUsingDefaultSalary = true;
    }
  } else {
    const fallbackRange = getCycleRangeByKey(resolvedCycleKey, creditDay);
    if (fallbackRange) {
      resolvedCycleLabel = fallbackRange.label;
    }
    resolveSingleCycle(resolvedCycleKey);
  }

  const effectiveSalary =
    hasCycleSalary || configuredSalary > 0 ? configuredSalary : totalIncome;

  return {
    defaultMonthlySalary,
    defaultSalaryEffectiveFrom: effectiveFromCycle,
    configuredSalary,
    effectiveSalary,
    hasCycleSalary,
    isUsingDefaultSalary,
    resolvedCycleKey,
    resolvedCycleLabel,
    salaryByCycle,
  };
}
