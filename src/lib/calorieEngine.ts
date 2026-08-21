export type Sex = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'high';

export interface UserBiometrics {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
}

export interface WeightGoal {
  targetWeightKg: number;
  /** Desired weekly loss rate in kg. If omitted, derive it via deriveWeeklyRateFromTimeframe first. */
  weeklyRateKg: number;
}

export interface MacroTargets {
  calories: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
}

export interface CalorieCalculationResult extends MacroTargets {
  bmr: number;
  tdee: number;
  appliedWeeklyRateKg: number;
  wasRateClamped: boolean;
}

export class InfeasibleTargetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InfeasibleTargetError';
  }
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  high: 1.725,
};

const SAFE_MIN_RATE_FRACTION = 0.005; // 0.5% of body weight per week
const SAFE_MAX_RATE_FRACTION = 0.01; // 1% of body weight per week
const KCAL_PER_KG_FAT = 7700;
const PROTEIN_G_PER_KG = 1.6;
const DEFAULT_FAT_FRACTION = 0.275; // midpoint of 25-30%
const MIN_FAT_FRACTION = 0.25;
const ABSOLUTE_MIN_CALORIES: Record<Sex, number> = {
  female: 1200,
  male: 1500,
};

export function calculateBMR(bio: UserBiometrics): number {
  const base = 10 * bio.weightKg + 6.25 * bio.heightCm - 5 * bio.age;
  return bio.sex === 'male' ? base + 5 : base - 161;
}

export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
  return bmr * ACTIVITY_MULTIPLIERS[activityLevel];
}

/** Derives a weekly loss rate from a desired timeframe, e.g. "lose 6kg in 8 weeks". */
export function deriveWeeklyRateFromTimeframe(
  currentWeightKg: number,
  targetWeightKg: number,
  weeks: number
): number {
  if (weeks <= 0) {
    throw new InfeasibleTargetError('Timeframe must be a positive number of weeks.');
  }
  if (targetWeightKg >= currentWeightKg) {
    throw new InfeasibleTargetError('Target weight must be below current weight.');
  }
  return (currentWeightKg - targetWeightKg) / weeks;
}

function clampWeeklyRate(currentWeightKg: number, desiredRateKg: number): { rate: number; clamped: boolean } {
  const minRate = currentWeightKg * SAFE_MIN_RATE_FRACTION;
  const maxRate = currentWeightKg * SAFE_MAX_RATE_FRACTION;
  const rate = Math.min(Math.max(desiredRateKg, minRate), maxRate);
  return { rate, clamped: rate !== desiredRateKg };
}

function calculateMacros(calories: number, weightKg: number): MacroTargets {
  const proteinG = PROTEIN_G_PER_KG * weightKg;
  const proteinKcal = proteinG * 4;

  for (const fatFraction of [DEFAULT_FAT_FRACTION, MIN_FAT_FRACTION]) {
    const fatKcal = calories * fatFraction;
    const carbsKcal = calories - proteinKcal - fatKcal;
    if (carbsKcal >= 0) {
      return {
        calories,
        proteinG,
        fatG: fatKcal / 9,
        carbsG: carbsKcal / 4,
      };
    }
  }

  throw new InfeasibleTargetError(
    'Calorie target is too low to cover minimum protein and fat requirements. ' +
      'Ease weight/rate constraints or dietary restrictions to generate a valid plan.'
  );
}

/**
 * Computes this week's calorie and macro targets from the user's current biometrics and goal.
 * Call this every week with the latest logged weight to get the adaptive recalculation
 * described in PRD 6.2 (rather than a static one-time calculation).
 */
export function calculateWeeklyTargets(bio: UserBiometrics, goal: WeightGoal): CalorieCalculationResult {
  if (goal.targetWeightKg >= bio.weightKg) {
    throw new InfeasibleTargetError('Target weight must be below current weight.');
  }

  const bmr = calculateBMR(bio);
  const tdee = calculateTDEE(bmr, bio.activityLevel);

  const { rate: clampedRate, clamped: wasRateClamped } = clampWeeklyRate(bio.weightKg, goal.weeklyRateKg);
  const dailyDeficit = (clampedRate * KCAL_PER_KG_FAT) / 7;

  const floor = ABSOLUTE_MIN_CALORIES[bio.sex];
  let calories = tdee - dailyDeficit;
  let appliedWeeklyRateKg = clampedRate;
  let hitFloor = false;

  if (calories < floor) {
    calories = floor;
    appliedWeeklyRateKg = ((tdee - floor) * 7) / KCAL_PER_KG_FAT;
    hitFloor = true;
  }

  const macros = calculateMacros(calories, bio.weightKg);

  return {
    ...macros,
    bmr,
    tdee,
    appliedWeeklyRateKg,
    wasRateClamped: wasRateClamped || hitFloor,
  };
}
