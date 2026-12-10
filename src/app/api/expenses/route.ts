import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Expense from '@/models/Expense';
import User from '@/models/User';
import { getAuthUser } from '@/lib/auth';
import { expenseCreateSchema } from '@/lib/validations';
import { getCycleRangeByKey } from '@/lib/salaryCycle';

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
    const search = searchParams.get('search');
    const type = searchParams.get('type');
    const status = searchParams.get('status');
    const category = searchParams.get('category');
    const cycleKey = searchParams.get('cycleKey'); // e.g. "2026-11" or "all"
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const sort = searchParams.get('sort') || 'date_desc';
    const limit = parseInt(searchParams.get('limit') || '200', 10);

    // Strictly scope query to the authenticated user
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {
      userId: authPayload.userId,
    };

    if (type && type !== 'all') {
      filter.type = type;
    }

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (category && category !== 'all') {
      filter.category = category;
    }

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) {
        filter.date.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    } else if (cycleKey && cycleKey !== 'all') {
      const user = await User.findById(authPayload.userId).select('salaryCreditDay').lean();
      const creditDay = user?.salaryCreditDay || 31;
      const range = getCycleRangeByKey(cycleKey, creditDay);
      if (range) {
        filter.date = { $gte: range.startDate, $lte: range.endDate };
      }
    }

    if (search && search.trim()) {
      filter.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { notes: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    let sortOptions: Record<string, 1 | -1> = { date: -1 };
    if (sort === 'date_asc') sortOptions = { date: 1 };
    else if (sort === 'date_desc') sortOptions = { date: -1 };
    else if (sort === 'amount_desc') sortOptions = { amount: -1 };
    else if (sort === 'amount_asc') sortOptions = { amount: 1 };

    const expenses = await Expense.find(filter)
      .sort(sortOptions)
      .limit(limit)
      .lean();

    return NextResponse.json({
      success: true,
      count: expenses.length,
      data: expenses,
    });
  } catch (error) {
    console.error('Error fetching expenses:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch expenses',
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
    const validated = expenseCreateSchema.safeParse(body);

    if (!validated.success) {
      const firstError = validated.error.issues[0]?.message || 'Invalid expense data';
      return NextResponse.json(
        { success: false, error: firstError },
        { status: 400 }
      );
    }

    const { title, amount, type, category, paymentMethod, status, date, notes } = validated.data;

    await connectDB();

    const expense = await Expense.create({
      userId: authPayload.userId,
      title: title.trim(),
      amount,
      type,
      category: category.trim(),
      paymentMethod,
      status: status || 'paid',
      date: date ? new Date(date) : new Date(),
      notes: notes ? notes.trim() : undefined,
    });

    return NextResponse.json(
      {
        success: true,
        data: expense,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating expense:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create expense',
      },
      { status: 500 }
    );
  }
}
