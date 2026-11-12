import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Budget from '@/models/Budget';
import Expense from '@/models/Expense';
import mongoose from 'mongoose';

export async function GET() {
  try {
    await connectDB();

    const budgets = await Budget.find().lean();

    // Calculate current month start and end
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Get expenses in current month
    const monthExpenses = await Expense.find({
      type: 'expense',
      date: { $gte: startOfMonth, $lte: endOfMonth },
    }).lean();

    const spentByCategory: Record<string, number> = {};
    for (const exp of monthExpenses) {
      spentByCategory[exp.category] = (spentByCategory[exp.category] || 0) + exp.amount;
    }

    const budgetsWithSpent = budgets.map((b) => {
      const spent = spentByCategory[b.category] || 0;
      const percentage = b.monthlyLimit > 0 ? Math.round((spent / b.monthlyLimit) * 100) : 0;
      return {
        ...b,
        spent: Math.round(spent * 100) / 100,
        percentage,
      };
    });

    return NextResponse.json({
      success: true,
      data: budgetsWithSpent,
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
    await connectDB();

    const body = await request.json();
    const { category, monthlyLimit } = body;

    if (!category || !monthlyLimit) {
      return NextResponse.json(
        { success: false, error: 'Category and monthlyLimit are required' },
        { status: 400 }
      );
    }

    const limitNum = parseFloat(monthlyLimit);
    if (isNaN(limitNum) || limitNum <= 0) {
      return NextResponse.json(
        { success: false, error: 'Monthly limit must be greater than zero' },
        { status: 400 }
      );
    }

    // Upsert budget for category
    const budget = await Budget.findOneAndUpdate(
      { category: category.trim() },
      { category: category.trim(), monthlyLimit: limitNum },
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
    await connectDB();
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'Valid Budget ID is required' },
        { status: 400 }
      );
    }

    await Budget.findByIdAndDelete(id);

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

