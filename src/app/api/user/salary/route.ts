import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import MonthlySalary from '@/models/MonthlySalary';
import { getAuthUser } from '@/lib/auth';
import { salaryUpdateSchema } from '@/lib/validations';
import { getCycleForDate } from '@/lib/salaryCycle';
import { resolveCycleSalary } from '@/lib/salaryResolver';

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
      .select('monthlySalary defaultSalaryEffectiveFrom salaryCreditDay')
      .lean();
    const salaryCreditDay = user?.salaryCreditDay || 31;
    const defaultSalary = user?.monthlySalary || 0;

    const cycleKeyParam = request.nextUrl.searchParams.get('cycleKey');
    const activeCycleKey =
      cycleKeyParam && cycleKeyParam !== 'all'
        ? cycleKeyParam
        : getCycleForDate(new Date(), salaryCreditDay);

    const salaryDocs = await MonthlySalary.find({ userId: authPayload.userId }).lean();
    const resolved = resolveCycleSalary({
      cycleKey: activeCycleKey,
      creditDay: salaryCreditDay,
      defaultMonthlySalary: defaultSalary,
      defaultSalaryEffectiveFrom: user?.defaultSalaryEffectiveFrom || '',
      salaryDocs,
    });

    const cycleSalaryEntries = salaryDocs.map((d) => ({
      cycleKey: d.cycleKey,
      inHandSalary: d.inHandSalary,
      applyToUpcoming: Boolean(d.applyToUpcoming),
    }));

    return NextResponse.json({
      success: true,
      monthlySalary: defaultSalary,
      defaultSalaryEffectiveFrom: resolved.defaultSalaryEffectiveFrom,
      inHandSalary: resolved.configuredSalary,
      hasCycleSalary: resolved.hasCycleSalary,
      cycleKey: activeCycleKey,
      salaryCreditDay,
      cycleSalaries: resolved.salaryByCycle,
      cycleSalaryEntries,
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
      .select('monthlySalary defaultSalaryEffectiveFrom salaryCreditDay')
      .lean();

    const nextCreditDay = salaryCreditDay ?? existingUser?.salaryCreditDay ?? 31;
    const validCycleKey =
      cycleKey && /^\d{4}-\d{2}$/.test(cycleKey) ? cycleKey : undefined;

    if (validCycleKey) {
      await MonthlySalary.findOneAndUpdate(
        { userId: authPayload.userId, cycleKey: validCycleKey },
        {
          userId: authPayload.userId,
          cycleKey: validCycleKey,
          inHandSalary: salaryValue,
          applyToUpcoming: Boolean(applyAsDefault),
        },
        { upsert: true, new: true, runValidators: true }
      );
    }

    const userUpdates: Record<string, string | number> = {
      salaryCreditDay: nextCreditDay,
    };

    if (applyAsDefault || !validCycleKey) {
      userUpdates.monthlySalary = salaryValue;
      userUpdates.defaultSalaryEffectiveFrom =
        validCycleKey || getCycleForDate(new Date(), nextCreditDay);
    }

    const updatedUser = await User.findByIdAndUpdate(
      authPayload.userId,
      { $set: userUpdates },
      { new: true }
    )
      .select('monthlySalary defaultSalaryEffectiveFrom salaryCreditDay')
      .lean();

    const salaryDocs = await MonthlySalary.find({ userId: authPayload.userId }).lean();
    const resolved = resolveCycleSalary({
      cycleKey: validCycleKey || getCycleForDate(new Date(), nextCreditDay),
      creditDay: updatedUser?.salaryCreditDay || 31,
      defaultMonthlySalary: updatedUser?.monthlySalary || 0,
      defaultSalaryEffectiveFrom: updatedUser?.defaultSalaryEffectiveFrom || '',
      salaryDocs,
    });

    const cycleSalaryEntries = salaryDocs.map((d) => ({
      cycleKey: d.cycleKey,
      inHandSalary: d.inHandSalary,
      applyToUpcoming: Boolean(d.applyToUpcoming),
    }));

    return NextResponse.json({
      success: true,
      message: validCycleKey
        ? `In-hand salary updated for cycle ${validCycleKey}`
        : 'Salary settings updated',
      monthlySalary: updatedUser?.monthlySalary || 0,
      defaultSalaryEffectiveFrom: resolved.defaultSalaryEffectiveFrom,
      inHandSalary: salaryValue,
      hasCycleSalary: Boolean(validCycleKey),
      cycleKey: validCycleKey || getCycleForDate(new Date(), nextCreditDay),
      salaryCreditDay: updatedUser?.salaryCreditDay || 31,
      cycleSalaries: resolved.salaryByCycle,
      cycleSalaryEntries,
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
