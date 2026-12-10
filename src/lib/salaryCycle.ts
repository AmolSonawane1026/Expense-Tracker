export interface SalaryCycleRange {
  startDate: Date;
  endDate: Date;
  label: string; // e.g. "Dec 2026 (Dec 1 - Dec 31)"
  cycleKey: string; // e.g. "2026-12"
}

/**
 * Calculates the exact start and end date of a monthly cycle.
 * Every monthly cycle runs from the 1st date of the month through the last date of the month.
 */
export function getSalaryCycleRange(
  year: number,
  month: number, // 1 to 12
  _creditDay: number = 31
): SalaryCycleRange {
  void _creditDay;
  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const cycleKey = `${year}-${String(month).padStart(2, '0')}`;
  const lastDayOfMonth = new Date(year, month, 0).getDate();

  const startDate = new Date(year, month - 1, 1, 0, 0, 0, 0);
  const endDate = new Date(year, month - 1, lastDayOfMonth, 23, 59, 59, 999);
  const label = `${monthNames[month - 1]} ${year} (${monthNames[month - 1]} 1 - ${monthNames[month - 1]} ${lastDayOfMonth})`;

  return {
    startDate,
    endDate,
    label,
    cycleKey,
  };
}

/**
 * Parses a "YYYY-MM" cycleKey into a SalaryCycleRange, or returns null if invalid.
 */
export function getCycleRangeByKey(
  cycleKey: string,
  _creditDay: number = 31
): SalaryCycleRange | null {
  if (!cycleKey || cycleKey === 'all') return null;
  const match = /^(\d{4})-(\d{2})$/.exec(cycleKey);
  if (!match) return null;
  const y = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  if (isNaN(y) || isNaN(m) || m < 1 || m > 12) return null;
  return getSalaryCycleRange(y, m, _creditDay);
}

/**
 * Generates the list of available monthly cycles for the cycle dropdown (past 12 months + upcoming 2 months).
 */
export function getAvailableSalaryCycles(_creditDay: number = 31): SalaryCycleRange[] {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // 1 to 12

  const cycles: SalaryCycleRange[] = [];

  for (let offset = -12; offset <= 2; offset++) {
    const d = new Date(currentYear, currentMonth - 1 + offset, 1);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    cycles.push(getSalaryCycleRange(y, m, _creditDay));
  }

  // Reverse so newest is first
  return cycles.reverse();
}

/**
 * Determine which monthly cycle a given date falls into (1st to last date of that month).
 */
export function getCycleForDate(date: Date, _creditDay: number = 31): string {
  void _creditDay;
  const d = new Date(date);
  const month = d.getMonth() + 1;
  const year = d.getFullYear();

  return `${year}-${String(month).padStart(2, '0')}`;
}
