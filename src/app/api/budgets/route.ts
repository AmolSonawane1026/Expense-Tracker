import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Budget from '@/models/Budget';
import Expense from '@/models/Expense';
import User from '@/models/User';
import MonthlySalary from '@/models/MonthlySalary';
import mongoose from 'mongoose';
import { getAuthUser } from '@/lib/auth';
import { budgetCreateSchema } from '@/lib/validations';
import { getCycleRangeByKey, getCycleForDate } from '@/lib/salaryCycle';
import { resolveCycleSalary } from '@/lib/salaryResolver';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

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

    const cycleKey = request.nextUrl.searchParams.get('cycleKey');

    const [budgets, user, salaryDocs] = await Promise.all([
      Budget.find({ userId: authPayload.userId }).lean(),
      User.findById(authPayload.userId)
        .select('monthlySalary defaultSalaryEffectiveFrom salaryCreditDay')
        .lean(),
      MonthlySalary.find({ userId: authPayload.userId }).lean(),
    ]);

    const creditDay = user?.salaryCreditDay || 31;
    const defaultMonthlySalary = user?.monthlySalary || 0;
    const defaultSalaryEffectiveFrom = user?.defaultSalaryEffectiveFrom || '';
    const targetCycleKey =
      cycleKey && cycleKey !== 'all'
        ? cycleKey
        : cycleKey === 'all'
          ? 'all'
          : getCycleForDate(new Date(), creditDay);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dateFilter: Record<string, any> = {};
    if (targetCycleKey !== 'all') {
      const range = getCycleRangeByKey(targetCycleKey, creditDay);
      if (range) {
        dateFilter.date = { $gte: range.startDate, $lte: range.endDate };
      }
    }

    const cycleTransactions = await Expense.find({
      userId: authPayload.userId,
      ...dateFilter,
    }).lean();

    let totalIncome = 0;
    const spentByCategoryKey: Record<string, number> = {};

    for (const tx of cycleTransactions) {
      if (tx.type === 'income') {
        totalIncome += tx.amount || 0;
      } else if (tx.type === 'expense' && tx.status !== 'note') {
        const key = (tx.category || '').trim().toLowerCase();
        spentByCategoryKey[key] = (spentByCategoryKey[key] || 0) + (tx.amount || 0);
      }
    }

    const salaryInfo = resolveCycleSalary({
      cycleKey: targetCycleKey,
      creditDay,
      defaultMonthlySalary,
      defaultSalaryEffectiveFrom,
      salaryDocs,
      totalIncome,
    });

    const budgetedKeys = new Set<string>();
    let totalBudgetCap = 0;
    let totalBudgetSpent = 0;
    let budgetedCommitted = 0;

    const budgetsWithSpent = budgets.map((b) => {
      const key = (b.category || '').trim().toLowerCase();
      budgetedKeys.add(key);
      const spent = spentByCategoryKey[key] || 0;
      const percentage = b.monthlyLimit > 0 ? Math.round((spent / b.monthlyLimit) * 100) : 0;

      totalBudgetCap += b.monthlyLimit;
      totalBudgetSpent += spent;
      // A budgeted category reserves at least its cap, or actual spent if overspent
      budgetedCommitted += Math.max(b.monthlyLimit, spent);

      return {
        ...b,
        spent: Math.round(spent * 100) / 100,
        percentage,
      };
    });

    let unbudgetedSpent = 0;
    for (const [key, amount] of Object.entries(spentByCategoryKey)) {
      if (!budgetedKeys.has(key)) {
        unbudgetedSpent += amount;
      }
    }

    const totalCommitted = budgetedCommitted + unbudgetedSpent;
    const inHandSalary = salaryInfo.effectiveSalary;
    const remainingAfterBudgets =
      inHandSalary > 0 ? inHandSalary - totalCommitted : 0;
    const salaryAllocationRate =
      inHandSalary > 0 ? Math.round((totalCommitted / inHandSalary) * 100) : 0;

    return NextResponse.json({
      success: true,
      data: budgetsWithSpent,
      summary: {
        inHandSalary: Math.round(inHandSalary * 100) / 100,
        hasCycleSalary: salaryInfo.hasCycleSalary,
        isUsingDefaultSalary: salaryInfo.isUsingDefaultSalary,
        salaryCreditDay: creditDay,
        cycleKey: salaryInfo.resolvedCycleKey,
        cycleLabel: salaryInfo.resolvedCycleLabel,
        totalBudgetCap: Math.round(totalBudgetCap * 100) / 100,
        totalBudgetSpent: Math.round(totalBudgetSpent * 100) / 100,
        totalCapRemaining: Math.round((totalBudgetCap - totalBudgetSpent) * 100) / 100,
        unbudgetedSpent: Math.round(unbudgetedSpent * 100) / 100,
        totalCommitted: Math.round(totalCommitted * 100) / 100,
        remainingAfterBudgets: Math.round(remainingAfterBudgets * 100) / 100,
        salaryAllocationRate,
      },
    });
  } catch (error) {
    console.error('Error fetching budgets:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Server error',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const authPayload = await getAuthUser(request);
    if (!authPayload) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Please log in.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validated = budgetCreateSchema.safeParse(body);

    if (!validated.success) {
      const firstError = validated.error.issues[0]?.message || 'Invalid budget data';
      return NextResponse.json(
        { success: false, error: firstError },
        { status: 400 }
      );
    }

    const { category, subCategory, monthlyLimit } = validated.data;
    const trimmedCategory = category.trim();
    const isMiscellaneous = trimmedCategory.toLowerCase() === 'miscellaneous expense';
    const trimmedSub = isMiscellaneous && subCategory ? subCategory.trim() : '';

    await connectDB();

    // Match existing budget case-insensitively to prevent "Bike Saving" vs "bike saving" duplicates
    const existing = await Budget.findOne({
      userId: authPayload.userId,
      category: { $regex: new RegExp(`^${escapeRegex(trimmedCategory)}$`, 'i') },
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateQuery: Record<string, any> = {
      $set: {
        userId: authPayload.userId,
        category: trimmedCategory,
        monthlyLimit,
        ...(trimmedSub ? { subCategory: trimmedSub } : {}),
      },
    };
    if (!trimmedSub) {
      updateQuery.$unset = { subCategory: '' };
    }

    const budget = existing
      ? await Budget.findOneAndUpdate(
          { _id: existing._id, userId: authPayload.userId },
          updateQuery,
          { new: true, runValidators: true }
        )
      : await Budget.findOneAndUpdate(
          { userId: authPayload.userId, category: trimmedCategory },
          updateQuery,
          { upsert: true, new: true, runValidators: true }
        );

    return NextResponse.json({ success: true, data: budget }, { status: 201 });
  } catch (error) {
    console.error('Error saving budget:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Server error',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authPayload = await getAuthUser(request);
    if (!authPayload) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Please log in.' },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'Valid Budget ID is required' },
        { status: 400 }
      );
    }

    await connectDB();

    const deleted = await Budget.findOneAndDelete({
      _id: id,
      userId: authPayload.userId,
    });

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'Budget not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: 'Budget removed' });
  } catch (error) {
    console.error('Error deleting budget:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Server error',
      },
      { status: 500 }
    );
  }
}
