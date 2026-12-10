import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import MonthlySalary from '@/models/MonthlySalary';
import { getAuthUser } from '@/lib/auth';
import { salaryUpdateSchema } from '@/lib/validations';
import { getCycleForDate } from '@/lib/salaryCycle';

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

    const user = await User.findById(authPayload.userId)
      .select('monthlySalary salaryCreditDay')
      .lean();
    const salaryCreditDay = user?.salaryCreditDay || 31;
    const defaultSalary = user?.monthlySalary || 0;

    const cycleKeyParam = request.nextUrl.searchParams.get('cycleKey');
    const activeCycleKey =
      cycleKeyParam && cycleKeyParam !== 'all'
        ? cycleKeyParam
        : getCycleForDate(new Date(), salaryCreditDay);

    const salaryDocs = await MonthlySalary.find({ userId: authPayload.userId }).lean();
    const cycleSalaries: Record<string, number> = {};
    for (const doc of salaryDocs) {
      cycleSalaries[doc.cycleKey] = doc.inHandSalary;
    }

    const hasCycleSalary = Object.prototype.hasOwnProperty.call(cycleSalaries, activeCycleKey);
    const inHandSalary = hasCycleSalary ? cycleSalaries[activeCycleKey] : defaultSalary;

    return NextResponse.json({
      success: true,
      monthlySalary: defaultSalary,
      inHandSalary,
      hasCycleSalary,
      cycleKey: activeCycleKey,
      salaryCreditDay,
      cycleSalaries,
    });
  } catch (error) {
    console.error('Error fetching user salary:', error);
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
    const parsed = salaryUpdateSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Invalid salary data';
      return NextResponse.json({ success: false, error: firstError }, { status: 400 });
    }

    const { inHandSalary, monthlySalary, salaryCreditDay, cycleKey, applyAsDefault } = parsed.data;
    const salaryValue = inHandSalary ?? monthlySalary ?? 0;

    await connectDB();

    const existingUser = await User.findById(authPayload.userId)
      .select('monthlySalary salaryCreditDay')
      .lean();

    const nextCreditDay = salaryCreditDay ?? existingUser?.salaryCreditDay ?? 31;

    if (cycleKey) {
      await MonthlySalary.findOneAndUpdate(
        { userId: authPayload.userId, cycleKey },
        { userId: authPayload.userId, cycleKey, inHandSalary: salaryValue },
        { upsert: true, new: true, runValidators: true }
      );
    }

    const userUpdates: Record<string, number> = {
      salaryCreditDay: nextCreditDay,
    };

    if (applyAsDefault || !cycleKey) {
      userUpdates.monthlySalary = salaryValue;
    }

    const updatedUser = await User.findByIdAndUpdate(
      authPayload.userId,
      { $set: userUpdates },
      { new: true }
    )
      .select('monthlySalary salaryCreditDay')
      .lean();

    const salaryDocs = await MonthlySalary.find({ userId: authPayload.userId }).lean();
    const cycleSalaries: Record<string, number> = {};
    for (const doc of salaryDocs) {
      cycleSalaries[doc.cycleKey] = doc.inHandSalary;
    }

    return NextResponse.json({
      success: true,
      message: cycleKey
        ? `In-hand salary updated for cycle ${cycleKey}`
        : 'Salary settings updated',
      monthlySalary: updatedUser?.monthlySalary || 0,
      inHandSalary: salaryValue,
      hasCycleSalary: Boolean(cycleKey),
      cycleKey: cycleKey || getCycleForDate(new Date(), nextCreditDay),
      salaryCreditDay: updatedUser?.salaryCreditDay || 31,
      cycleSalaries,
    });
  } catch (error) {
    console.error('Error updating user salary:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Server error',
      },
      { status: 500 }
    );
  }
}
