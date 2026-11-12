import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Expense from '@/models/Expense';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '@/types/expense';

export async function GET() {
  try {
    await connectDB();

    const expenses = await Expense.find().lean();

    let totalIncome = 0;
    let totalExpense = 0;
    const categoryMap: Record<string, { amount: number; count: number }> = {};
    const paymentMap: Record<string, number> = {};

    // Grouping by Month (YYYY-MM)
    const monthlyMap: Record<string, { income: number; expense: number }> = {};

    // Prepare last 6 months keys
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.toLocaleString('default', { month: 'short' })} ${d.getFullYear().toString().slice(-2)}`;
      monthlyMap[key] = { income: 0, expense: 0 };
    }

    // Color map for categories
    const colorMap: Record<string, string> = {};
    EXPENSE_CATEGORIES.forEach((c) => (colorMap[c.name] = c.color));
    INCOME_CATEGORIES.forEach((c) => (colorMap[c.name] = c.color));

    for (const item of expenses) {
      const amount = item.amount || 0;
      const type = item.type;
      const category = item.category || 'Other';
      const paymentMethod = item.paymentMethod || 'other';

      if (type === 'income') {
        totalIncome += amount;
      } else {
        totalExpense += amount;

        // Category breakdown (for expenses)
        if (!categoryMap[category]) {
          categoryMap[category] = { amount: 0, count: 0 };
        }
        categoryMap[category].amount += amount;
        categoryMap[category].count += 1;

        // Payment method breakdown
        paymentMap[paymentMethod] = (paymentMap[paymentMethod] || 0) + amount;
      }

      // Monthly aggregation
      const itemDate = new Date(item.date);
      const monthKey = `${itemDate.toLocaleString('default', { month: 'short' })} ${itemDate.getFullYear().toString().slice(-2)}`;
      if (monthlyMap[monthKey]) {
        if (type === 'income') {
          monthlyMap[monthKey].income += amount;
        } else {
          monthlyMap[monthKey].expense += amount;
        }
      }
    }

    const totalBalance = totalIncome - totalExpense;
    const savingsRate = totalIncome > 0 ? Math.max(0, Math.round(((totalIncome - totalExpense) / totalIncome) * 100)) : 0;

    // Convert category map to array sorted by amount descending
    const categoryBreakdown = Object.entries(categoryMap)
      .map(([category, data]) => ({
        category,
        amount: Math.round(data.amount * 100) / 100,
        count: data.count,
        percentage: totalExpense > 0 ? Math.round((data.amount / totalExpense) * 100) : 0,
        color: colorMap[category] || '#94a3b8',
      }))
      .sort((a, b) => b.amount - a.amount);

    // Monthly trends array
    const monthlyTrends = Object.entries(monthlyMap).map(([month, data]) => ({
      month,
      income: Math.round(data.income),
      expense: Math.round(data.expense),
      net: Math.round(data.income - data.expense),
    }));

    // Payment distribution array
    const paymentDistribution = Object.entries(paymentMap).map(([method, amount]) => ({
      method,
      amount: Math.round(amount),
      percentage: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
    }));

    return NextResponse.json({
      success: true,
      data: {
        totalBalance: Math.round(totalBalance * 100) / 100,
        totalIncome: Math.round(totalIncome * 100) / 100,
        totalExpense: Math.round(totalExpense * 100) / 100,
        savingsRate,
        transactionCount: expenses.length,
        categoryBreakdown,
        monthlyTrends,
        paymentDistribution,
      },
    });
  } catch (error) {
    console.error('Error computing analytics:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Server error',
      },
      { status: 500 }
    );
  }
}

