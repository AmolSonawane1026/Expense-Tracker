import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Expense from '@/models/Expense';
import Budget from '@/models/Budget';
import { getAuthUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const authPayload = await getAuthUser(request);
    if (!authPayload) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Please log in.' },
        { status: 401 }
      );
    }

    await connectDB();

    // Clear existing sample for this user
    await Expense.deleteMany({ userId: authPayload.userId });
    await Budget.deleteMany({ userId: authPayload.userId });

    const now = new Date();
    const daysAgo = (days: number) => {
      const d = new Date(now);
      d.setDate(d.getDate() - days);
      return d;
    };

    const sampleExpenses = [
      // Incomes
      {
        userId: authPayload.userId,
        title: 'Monthly Software Engineer Salary',
        amount: 85000,
        type: 'income',
        category: 'Salary',
        paymentMethod: 'bank_transfer',
        date: daysAgo(3),
        notes: 'Direct deposit company payroll',
      },
      {
        userId: authPayload.userId,
        title: 'Freelance Web Design Project',
        amount: 22000,
        type: 'income',
        category: 'Freelance & Side Gig',
        paymentMethod: 'upi',
        date: daysAgo(12),
        notes: 'Landing page client milestone',
      },
      {
        userId: authPayload.userId,
        title: 'Mutual Fund Dividend',
        amount: 3400,
        type: 'income',
        category: 'Investments & Dividends',
        paymentMethod: 'bank_transfer',
        date: daysAgo(20),
        notes: 'Quarterly payout',
      },

      // Expenses
      {
        userId: authPayload.userId,
        title: 'Apartment Monthly Rent',
        amount: 24000,
        type: 'expense',
        category: 'Housing & Rent',
        paymentMethod: 'bank_transfer',
        date: daysAgo(2),
        notes: 'Rent transfer for current month',
      },
      {
        userId: authPayload.userId,
        title: 'Supermarket Grocery Haul',
        amount: 4850,
        type: 'expense',
        category: 'Groceries',
        paymentMethod: 'upi',
        date: daysAgo(1),
        notes: 'Weekly fresh fruits, veggies and dairy',
      },
      {
        userId: authPayload.userId,
        title: 'Weekend Dinner with Friends',
        amount: 2600,
        type: 'expense',
        category: 'Food & Dining',
        paymentMethod: 'credit_card',
        date: daysAgo(4),
        notes: 'Italian restaurant downtown',
      },
      {
        userId: authPayload.userId,
        title: 'Electricity & Internet Bill',
        amount: 3200,
        type: 'expense',
        category: 'Utilities & Bills',
        paymentMethod: 'upi',
        date: daysAgo(6),
        notes: 'Monthly fiber broadband + electricity bill',
      },
      {
        userId: authPayload.userId,
        title: 'Fuel Petrol Refill',
        amount: 2500,
        type: 'expense',
        category: 'Transportation',
        paymentMethod: 'credit_card',
        date: daysAgo(8),
        notes: 'Full tank fuel',
      },
      {
        userId: authPayload.userId,
        title: 'Streaming Subscriptions',
        amount: 1199,
        type: 'expense',
        category: 'Entertainment',
        paymentMethod: 'credit_card',
        date: daysAgo(10),
        notes: 'Family auto-renewal',
      },
      {
        userId: authPayload.userId,
        title: 'Pharmacy & Vitamins',
        amount: 1450,
        type: 'expense',
        category: 'Healthcare & Medical',
        paymentMethod: 'upi',
        date: daysAgo(14),
        notes: 'Supplements & prescription check',
      },
      {
        userId: authPayload.userId,
        title: 'Online Tech Book & Course',
        amount: 1999,
        type: 'expense',
        category: 'Education & Courses',
        paymentMethod: 'credit_card',
        date: daysAgo(18),
        notes: 'Cloud architecture masterclass',
      },
      {
        userId: authPayload.userId,
        title: 'New Running Shoes',
        amount: 4500,
        type: 'expense',
        category: 'Shopping & Apparel',
        paymentMethod: 'credit_card',
        date: daysAgo(22),
        notes: 'Sports athletic footwear',
      },
    ];

    await Expense.insertMany(sampleExpenses);

    const sampleBudgets = [
      { userId: authPayload.userId, category: 'Housing & Rent', monthlyLimit: 25000 },
      { userId: authPayload.userId, category: 'Food & Dining', monthlyLimit: 8000 },
      { userId: authPayload.userId, category: 'Groceries', monthlyLimit: 10000 },
      { userId: authPayload.userId, category: 'Transportation', monthlyLimit: 5000 },
      { userId: authPayload.userId, category: 'Utilities & Bills', monthlyLimit: 4000 },
      { userId: authPayload.userId, category: 'Entertainment', monthlyLimit: 3000 },
    ];

    await Budget.insertMany(sampleBudgets);

    return NextResponse.json({
      success: true,
      message: 'Demo expenses and budgets seeded successfully!',
      count: sampleExpenses.length,
    });
  } catch (error) {
    console.error('Error seeding data:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Server error seeding data',
      },
      { status: 500 }
    );
  }
}
