import { NextRequest, NextResponse } from 'next/server';
import {
  calculateWeeklyTargets,
  InfeasibleTargetError,
  type ActivityLevel,
  type Sex,
} from '@/lib/calorieEngine';

interface CalculateRequestBody {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  targetWeightKg: number;
  weeklyRateKg: number;
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as CalculateRequestBody;

  try {
    const result = calculateWeeklyTargets(
      {
        sex: body.sex,
        age: body.age,
        heightCm: body.heightCm,
        weightKg: body.weightKg,
        activityLevel: body.activityLevel,
      },
      {
        targetWeightKg: body.targetWeightKg,
        weeklyRateKg: body.weeklyRateKg,
      }
    );
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof InfeasibleTargetError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    throw error;
  }
}
