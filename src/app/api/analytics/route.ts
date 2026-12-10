import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Expense from '@/models/Expense';
import User from '@/models/User';
import MonthlySalary from '@/models/MonthlySalary';
import { getAuthUser } from '@/lib/auth';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PaymentMethod } from '@/types/expense';
import { getSalaryCycleRange, getCycleRangeByKey, getCycleForDate } from '@/lib/salaryCycle';

export async function GET(request: NextRequest) {
  try {
    const authPayload = await getAuthUser(request);
    if (!authPayload) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Please log in.' },
        { status: 401 }
      );
    }

    await connectDB();

    const searchParams = request.nextUrl.searchParams;
    const cycleKey = searchParams.get('cycleKey'); // e.g. "2026-12" or "all"

    const [user, salaryDocs] = await Promise.all([
      User.findById(authPayload.userId).select('monthlySalary salaryCreditDay').lean(),
      MonthlySalary.find({ userId: authPayload.userId }).lean(),
    ]);

    const defaultMonthlySalary = user?.monthlySalary || 0;
    const creditDay = user?.salaryCreditDay || 31;

    const salaryByCycle: Record<string, number> = {};
    for (const doc of salaryDocs) {
      salaryByCycle[doc.cycleKey] = doc.inHandSalary;
    }

    const cycleRange = getCycleRangeByKey(cycleKey || '', creditDay);

    // Build filter for cycle date range if provided
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = { userId: authPayload.userId };
    if (cycleRange) {
      filter.date = { $gte: cycleRange.startDate, $lte: cycleRange.endDate };
    }

    const expenses = await Expense.find(filter).lean();

    let totalIncome = 0;
    let totalExpense = 0;
    let totalPaid = 0;
    let totalPending = 0;
    let totalNotes = 0;

    const categoryMap: Record<string, { amount: number; count: number }> = {};
    const paymentMap: Record<string, number> = {};

    for (const item of expenses) {
      const amount = item.amount || 0;
      const type = item.type;
      const category = item.category || 'Other';
      const paymentMethod = item.paymentMethod || 'other';
      const status = item.status || 'paid';

      if (type === 'income') {
        totalIncome += amount;
      } else {
        if (status === 'paid') {
          totalPaid += amount;
          totalExpense += amount;
        } else if (status === 'pending') {
          totalPending += amount;
          totalExpense += amount;
        } else if (status === 'note') {
          totalNotes += amount;
        }

        // Only include active outflows (paid + pending) in category & payment breakdown
        // so percentages align accurately with totalExpense against in-hand salary.
        if (status !== 'note') {
          if (!categoryMap[category]) {
            categoryMap[category] = { amount: 0, count: 0 };
          }
          categoryMap[category].amount += amount;
          categoryMap[category].count += 1;

          paymentMap[paymentMethod] = (paymentMap[paymentMethod] || 0) + amount;
        }
      }
    }

    // Resolve effective In-Hand Salary for this cycle or lifetime view
    let hasCycleSalary = false;
    let isUsingDefaultSalary = false;
    let configuredSalary = 0;
    let resolvedCycleKey = cycleKey || getCycleForDate(new Date(), creditDay);
    let resolvedCycleLabel = 'All Cycles (Lifetime)';

    if (cycleRange) {
      resolvedCycleKey = cycleRange.cycleKey;
      resolvedCycleLabel = cycleRange.label;
      hasCycleSalary = Object.prototype.hasOwnProperty.call(salaryByCycle, cycleRange.cycleKey);
      if (hasCycleSalary) {
        configuredSalary = salaryByCycle[cycleRange.cycleKey];
      } else if (defaultMonthlySalary > 0) {
        configuredSalary = defaultMonthlySalary;
        isUsingDefaultSalary = true;
      }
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
      hasCycleSalary = Object.prototype.hasOwnProperty.call(salaryByCycle, resolvedCycleKey);
      if (hasCycleSalary) {
        configuredSalary = salaryByCycle[resolvedCycleKey];
      } else if (defaultMonthlySalary > 0) {
        configuredSalary = defaultMonthlySalary;
        isUsingDefaultSalary = true;
      }
    }

    const effectiveSalary =
      hasCycleSalary || configuredSalary > 0 ? configuredSalary : totalIncome;
    const remainingSalary = effectiveSalary - totalPaid - totalPending;
    const totalBalance = effectiveSalary - totalExpense;
    const utilizationRate =
      effectiveSalary > 0 ? Math.round((totalExpense / effectiveSalary) * 100) : 0;
    const savingsRate =
      effectiveSalary > 0
        ? Math.max(0, Math.round(((effectiveSalary - totalExpense) / effectiveSalary) * 100))
        : 0;

    // Color mapping
    const colorMap: Record<string, string> = {};
    EXPENSE_CATEGORIES.forEach((c) => (colorMap[c.name] = c.color));
    INCOME_CATEGORIES.forEach((c) => (colorMap[c.name] = c.color));

    const dynamicPalette = [
      '#6366f1', '#f59e0b', '#10b981', '#3b82f6', '#ec4899',
      '#8b5cf6', '#06b6d4', '#eab308', '#f97316', '#14b8a6', '#d946ef',
    ];

    const categoryBreakdown = Object.entries(categoryMap)
      .map(([category, data], idx) => ({
        category,
        amount: Math.round(data.amount * 100) / 100,
        count: data.count,
        percentage: totalExpense > 0 ? Math.round((data.amount / totalExpense) * 100) : 0,
        color: colorMap[category] || dynamicPalette[idx % dynamicPalette.length],
      }))
      .sort((a, b) => b.amount - a.amount);

    const paymentDistribution = Object.entries(paymentMap)
      .map(([method, amount]) => ({
        method: method as PaymentMethod,
        amount: Math.round(amount * 100) / 100,
        percentage: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    // Compute 6 salary cycles ending at the selected cycle (or current cycle when "all")
    const anchorKey =
      cycleRange?.cycleKey || getCycleForDate(new Date(), creditDay);
    const [anchorY, anchorM] = anchorKey.split('-').map((n) => parseInt(n, 10));
    const recentCycles = [];
    for (let offset = -5; offset <= 0; offset++) {
      const d = new Date(anchorY, anchorM - 1 + offset, 1);
      recentCycles.push(getSalaryCycleRange(d.getFullYear(), d.getMonth() + 1, creditDay));
    }

    const cycleRangeStart = recentCycles[0]?.startDate;
    const cycleRangeEnd = recentCycles[recentCycles.length - 1]?.endDate;

    const trendExpenses = await Expense.find({
      userId: authPayload.userId,
      date: { $gte: cycleRangeStart, $lte: cycleRangeEnd },
    }).lean();

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyTrends = recentCycles.map((cycle) => {
      const cycleItems = trendExpenses.filter((e) => {
        const itemDate = new Date(e.date);
        return itemDate >= cycle.startDate && itemDate <= cycle.endDate;
      });

      let expSum = 0;
      let incSum = 0;

      for (const item of cycleItems) {
        if (item.type === 'expense' && item.status !== 'note') {
          expSum += item.amount || 0;
        } else if (item.type === 'income') {
          incSum += item.amount || 0;
        }
      }

      const cycleSalary = Object.prototype.hasOwnProperty.call(salaryByCycle, cycle.cycleKey)
        ? salaryByCycle[cycle.cycleKey]
        : defaultMonthlySalary > 0
          ? defaultMonthlySalary
          : incSum;

      const [y, m] = cycle.cycleKey.split('-');
      const shortName = `${monthNames[parseInt(m, 10) - 1]} '${y.slice(2)}`;

      return {
        month: shortName,
        income: Math.round(cycleSalary * 100) / 100,
        expense: Math.round(expSum * 100) / 100,
        net: Math.round((cycleSalary - expSum) * 100) / 100,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        grossSalary: Math.round(defaultMonthlySalary * 100) / 100,
        inHandSalary: Math.round(effectiveSalary * 100) / 100,
        hasCycleSalary,
        isUsingDefaultSalary,
        salaryCreditDay: creditDay,
        cycleKey: resolvedCycleKey,
        cycleLabel: resolvedCycleLabel,
        totalPaid: Math.round(totalPaid * 100) / 100,
        totalPending: Math.round(totalPending * 100) / 100,
        totalNotes: Math.round(totalNotes * 100) / 100,
        remainingSalary: Math.round(remainingSalary * 100) / 100,
        totalBalance: Math.round(totalBalance * 100) / 100,
        totalIncome: Math.round(totalIncome * 100) / 100,
        totalExpense: Math.round(totalExpense * 100) / 100,
        savingsRate,
        utilizationRate,
        transactionCount: expenses.length,
        categoryBreakdown,
        monthlyTrends,
        paymentDistribution,
      },
    });
  } catch (error) {
    console.error('Error computing salary cycle analytics:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Server error',
      },
      { status: 500 }
    );
  }
}
