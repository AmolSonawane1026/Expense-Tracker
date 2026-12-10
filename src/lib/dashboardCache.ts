import { AnalyticsSummary, BudgetSummary, IBudget, IExpense } from '@/types/expense';
import type { SalaryCycleEntry } from '@/lib/salaryResolver';

export interface SalarySettingsCache {
  monthlySalary: number;
  defaultSalaryEffectiveFrom?: string;
  inHandSalary: number;
  hasCycleSalary: boolean;
  salaryCreditDay: number;
  cycleSalaries: Record<string, number>;
  cycleSalaryEntries?: SalaryCycleEntry[];
}

export interface DashboardSnapshot {
  transactions: IExpense[];
  analytics: AnalyticsSummary;
  budgets: IBudget[];
  budgetSummary?: BudgetSummary;
  salarySettings: SalarySettingsCache;
}

export interface BudgetsSnapshot {
  budgets: IBudget[];
  budgetSummary?: BudgetSummary;
  salarySettings: SalarySettingsCache;
}

let cachedSelectedCycle: string | null = null;
const dashboardSnapshots = new Map<string, DashboardSnapshot>();
const budgetsSnapshots = new Map<string, BudgetsSnapshot>();

export function getCachedSelectedCycle(): string | null {
  return cachedSelectedCycle;
}

export function setCachedSelectedCycle(cycleKey: string): void {
  cachedSelectedCycle = cycleKey;
}

export function getDashboardSnapshot(key: string): DashboardSnapshot | undefined {
  return dashboardSnapshots.get(key);
}

export function setDashboardSnapshot(key: string, data: DashboardSnapshot): void {
  dashboardSnapshots.set(key, data);
}

export function getBudgetsSnapshot(cycleKey: string): BudgetsSnapshot | undefined {
  return budgetsSnapshots.get(cycleKey);
}

export function setBudgetsSnapshot(cycleKey: string, data: BudgetsSnapshot): void {
  budgetsSnapshots.set(cycleKey, data);
}

export function invalidateDataCache(): void {
  dashboardSnapshots.clear();
  budgetsSnapshots.clear();
}

export function clearAllClientCache(): void {
  cachedSelectedCycle = null;
  dashboardSnapshots.clear();
  budgetsSnapshots.clear();
}
