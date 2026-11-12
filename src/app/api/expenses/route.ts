import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Expense from '@/models/Expense';

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get('search');
    const type = searchParams.get('type');
    const category = searchParams.get('category');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const sort = searchParams.get('sort') || 'date_desc';
    const limit = parseInt(searchParams.get('limit') || '200', 10);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {};

    if (type && type !== 'all') {
      filter.type = type;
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
        // Set to end of the day
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }

    if (search && search.trim()) {
      filter.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { notes: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    // Determine sort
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
    await connectDB();

    const body = await request.json();
    const { title, amount, type, category, paymentMethod, date, notes } = body;

    if (!title || !amount || !category) {
      return NextResponse.json(
        {
          success: false,
          error: 'Title, amount, and category are required fields.',
        },
        { status: 400 }
      );
    }

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Amount must be a positive number.',
        },
        { status: 400 }
      );
    }

    const expense = await Expense.create({
      title: title.trim(),
      amount: numericAmount,
      type: type || 'expense',
      category: category.trim(),
      paymentMethod: paymentMethod || 'upi',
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

