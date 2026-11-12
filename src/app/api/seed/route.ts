import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Expense from '@/models/Expense';
import Budget from '@/models/Budget';

export async function POST() {
  try {
    await connectDB();

    // Check if there are already items
    const count = await Expense.countDocuments();
    if (count > 0) {
      // Clear existing sample if requested or return notice
      await Expense.deleteMany({});
      await Budget.deleteMany({});
    }

    const now = new Date();
    const daysAgo = (days: number) => {
      const d = new Date(now);
      d.setDate(d.getDate() - days);
      return d;
    };

    const sampleExpenses = [
      // Incomes
      {
        title: 'Monthly Software Engineer Salary',
        amount: 85000,
        type: 'income',
        category: 'Salary',
        paymentMethod: 'bank_transfer',
        date: daysAgo(3),
        notes: 'Direct deposit company payroll',
      },
      {
        title: 'Freelance Web Design Project',
        amount: 22000,
        type: 'income',
        category: 'Freelance & Side Gig',
        paymentMethod: 'upi',
        date: daysAgo(12),
        notes: 'Landing page client milestone',
      },
      {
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
        title: 'Apartment Monthly Rent',
        amount: 24000,
        type: 'expense',
        category: 'Housing & Rent',
        paymentMethod: 'bank_transfer',
        date: daysAgo(2),
        notes: 'Rent transfer for current month',
      },
      {
        title: 'Supermarket Grocery Haul',
        amount: 4850,
        type: 'expense',
        category: 'Groceries',
        paymentMethod: 'upi',
        date: daysAgo(1),
        notes: 'Weekly fresh fruits, veggies and dairy',
      },
      {
        title: 'Weekend Dinner with Friends',
        amount: 2600,
        type: 'expense',
        category: 'Food & Dining',
        paymentMethod: 'credit_card',
        date: daysAgo(4),
        notes: 'Italian restaurant downtown',
      },
      {
        title: 'Electricity & High-speed Internet Bill',
        amount: 3200,
        type: 'expense',
        category: 'Utilities & Bills',
        paymentMethod: 'upi',
        date: daysAgo(6),
        notes: 'Monthly fiber broadband + electricity bill',
      },
      {
        title: 'Fuel Petrol Refill',
        amount: 2500,
        type: 'expense',
        category: 'Transportation',
        paymentMethod: 'credit_card',
        date: daysAgo(8),
        notes: 'Full tank fuel',
      },
      {
        title: 'Streaming Subscriptions (Netflix, Spotify)',
        amount: 1199,
        type: 'expense',
        category: 'Entertainment',
        paymentMethod: 'credit_card',
        date: daysAgo(10),
        notes: 'Family auto-renewal',
      },
      {
        title: 'Pharmacy & Health Vitamins',
        amount: 1450,
        type: 'expense',
        category: 'Healthcare & Medical',
        paymentMethod: 'upi',
        date: daysAgo(14),
        notes: 'Supplements & prescription check',
      },
      {
        title: 'Online Tech Book & Course',
        amount: 1999,
        type: 'expense',
        category: 'Education & Courses',
        paymentMethod: 'credit_card',
        date: daysAgo(18),
        notes: 'Cloud architecture masterclass',
      },
      {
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
      { category: 'Housing & Rent', monthlyLimit: 25000 },
      { category: 'Food & Dining', monthlyLimit: 8000 },
      { category: 'Groceries', monthlyLimit: 10000 },
      { category: 'Transportation', monthlyLimit: 5000 },
      { category: 'Utilities & Bills', monthlyLimit: 4000 },
      { category: 'Entertainment', monthlyLimit: 3000 },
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

