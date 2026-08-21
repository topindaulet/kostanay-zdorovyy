import { describe, expect, it } from 'vitest';
import {
  calculateBMR,
  calculateTDEE,
  calculateWeeklyTargets,
  deriveWeeklyRateFromTimeframe,
  InfeasibleTargetError,
} from './calorieEngine';

describe('calculateBMR', () => {
  it('matches Mifflin-St Jeor for men', () => {
    expect(
      calculateBMR({ sex: 'male', age: 35, heightCm: 180, weightKg: 90, activityLevel: 'sedentary' })
    ).toBeCloseTo(1855, 5);
  });

  it('matches Mifflin-St Jeor for women', () => {
    expect(
      calculateBMR({ sex: 'female', age: 30, heightCm: 160, weightKg: 55, activityLevel: 'sedentary' })
    ).toBeCloseTo(1239, 5);
  });
});

describe('calculateTDEE', () => {
  it('applies the activity multiplier', () => {
    expect(calculateTDEE(1855, 'sedentary')).toBeCloseTo(2226, 5);
    expect(calculateTDEE(1855, 'high')).toBeCloseTo(1855 * 1.725, 5);
  });
});

describe('deriveWeeklyRateFromTimeframe', () => {
  it('computes rate from current/target weight and weeks', () => {
    expect(deriveWeeklyRateFromTimeframe(90, 82, 8)).toBeCloseTo(1, 5);
  });

  it('rejects a target weight that is not a loss', () => {
    expect(() => deriveWeeklyRateFromTimeframe(70, 75, 8)).toThrow(InfeasibleTargetError);
  });
});

describe('calculateWeeklyTargets', () => {
  it('clamps an overly aggressive rate to the 1%/week safe maximum', () => {
    // BMR/TDEE high enough here that the absolute calorie floor doesn't also kick in,
    // isolating the rate-clamp behavior from the floor behavior tested below.
    const bio = { sex: 'male' as const, age: 30, heightCm: 190, weightKg: 120, activityLevel: 'moderate' as const };
    const result = calculateWeeklyTargets(bio, { targetWeightKg: 100, weeklyRateKg: 3 });
    const tdee = calculateTDEE(calculateBMR(bio), 'moderate');

    expect(result.wasRateClamped).toBe(true);
    expect(result.appliedWeeklyRateKg).toBeCloseTo(1.2, 5); // 1% of 120kg
    expect(result.calories).toBeCloseTo(tdee - (1.2 * 7700) / 7, 5);
  });

  it('enforces the absolute minimum calorie floor for a light person', () => {
    const bio = { sex: 'female' as const, age: 30, heightCm: 160, weightKg: 55, activityLevel: 'sedentary' as const };
    const result = calculateWeeklyTargets(bio, { targetWeightKg: 50, weeklyRateKg: 0.55 });

    expect(result.calories).toBeCloseTo(1200, 5);
    expect(result.wasRateClamped).toBe(true);
    expect(result.appliedWeeklyRateKg).toBeLessThan(0.55);
  });

  it('produces macros consistent with total calories', () => {
    const bio = { sex: 'male' as const, age: 40, heightCm: 175, weightKg: 100, activityLevel: 'moderate' as const };
    const result = calculateWeeklyTargets(bio, { targetWeightKg: 85, weeklyRateKg: 0.7 });

    const reconstructed = result.proteinG * 4 + result.fatG * 9 + result.carbsG * 4;
    expect(reconstructed).toBeCloseTo(result.calories, 1);
    expect(result.proteinG).toBeCloseTo(1.6 * 100, 5);
  });

  it('rejects a target weight that is not below current weight', () => {
    const bio = { sex: 'male' as const, age: 35, heightCm: 180, weightKg: 90, activityLevel: 'sedentary' as const };
    expect(() => calculateWeeklyTargets(bio, { targetWeightKg: 95, weeklyRateKg: 0.5 })).toThrow(
      InfeasibleTargetError
    );
  });

  it('throws when the deficit cannot cover minimum protein and fat needs', () => {
    const bio = { sex: 'female' as const, age: 30, heightCm: 150, weightKg: 200, activityLevel: 'sedentary' as const };
    expect(() => calculateWeeklyTargets(bio, { targetWeightKg: 190, weeklyRateKg: 2 })).toThrow(
      InfeasibleTargetError
    );
  });
});
