import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Budget from '@/models/Budget';
import Expense from '@/models/Expense';
import mongoose from 'mongoose';
import { getAuthUser } from '@/lib/auth';
import { budgetCreateSchema } from '@/lib/validations';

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

    const budgets = await Budget.find({ userId: authPayload.userId }).lean();

    // Calculate current month start and end
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Get expenses in current month scoped to user
    const monthExpenses = await Expense.find({
      userId: authPayload.userId,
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

    const { category, monthlyLimit } = validated.data;

    await connectDB();

    // Upsert budget for category for this specific user
    const budget = await Budget.findOneAndUpdate(
      { userId: authPayload.userId, category: category.trim() },
      { userId: authPayload.userId, category: category.trim(), monthlyLimit },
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
