import { describe, expect, it } from 'vitest';
import { generateWeekPlan, InfeasiblePlanError, isWithinCalorieTolerance, replaceMealInDay } from './mealPlanGenerator';
import { RECIPES_BY_ID } from './nutritionData';
import type { DietaryProfile, Macros } from './nutritionTypes';

const NO_RESTRICTIONS: DietaryProfile = { allergies: [], dietaryRestrictions: [], blacklistedProductIds: [] };
const TARGET: Macros = { kcal: 2000, proteinG: 150, fatG: 60, carbsG: 220 };

describe('generateWeekPlan', () => {
  it('produces 7 days with 5 meals each and totals within calorie tolerance', () => {
    const plan = generateWeekPlan(TARGET, NO_RESTRICTIONS, { seed: 42 });

    expect(plan.days).toHaveLength(7);
    for (const day of plan.days) {
      expect(day.meals).toHaveLength(5);
      expect(isWithinCalorieTolerance(day.totals, TARGET)).toBe(true);
    }
  });

  it('never repeats a recipe more than maxRepeatsPerWeek times', () => {
    const plan = generateWeekPlan(TARGET, NO_RESTRICTIONS, { seed: 7, maxRepeatsPerWeek: 3 });

    const usage = new Map<string, number>();
    for (const day of plan.days) {
      for (const meal of day.meals) {
        usage.set(meal.recipeId, (usage.get(meal.recipeId) ?? 0) + 1);
      }
    }
    for (const count of usage.values()) {
      expect(count).toBeLessThanOrEqual(3);
    }
  });

  it('excludes recipes containing an allergen', () => {
    const profile: DietaryProfile = { allergies: ['dairy'], dietaryRestrictions: [], blacklistedProductIds: [] };
    const plan = generateWeekPlan(TARGET, profile, { seed: 1 });

    for (const day of plan.days) {
      for (const meal of day.meals) {
        const recipe = RECIPES_BY_ID.get(meal.recipeId)!;
        expect(recipe.ingredients.some((i) => i.productId === 'milk' || i.productId === 'greek_yogurt' || i.productId === 'cottage_cheese')).toBe(
          false
        );
      }
    }
  });

  it('only picks vegetarian-tagged recipes when the user is vegetarian', () => {
    // Only one lunch recipe in the seed data is vegetarian, so it must be allowed to repeat all week.
    const profile: DietaryProfile = { allergies: [], dietaryRestrictions: ['vegetarian'], blacklistedProductIds: [] };
    const plan = generateWeekPlan(TARGET, profile, { seed: 3, maxRepeatsPerWeek: 7 });

    for (const day of plan.days) {
      for (const meal of day.meals) {
        const recipe = RECIPES_BY_ID.get(meal.recipeId)!;
        expect(recipe.dietTags).toContain('vegetarian');
      }
    }
  });

  it('throws InfeasiblePlanError when restrictions eliminate an entire slot', () => {
    const profile: DietaryProfile = {
      allergies: ['fish'],
      dietaryRestrictions: [],
      blacklistedProductIds: ['salmon', 'chicken_breast', 'turkey_breast', 'lentils', 'cottage_cheese'],
    };
    expect(() => generateWeekPlan(TARGET, profile, { seed: 1 })).toThrow(InfeasiblePlanError);
  });
});

describe('replaceMealInDay', () => {
  it('swaps a meal and recalculates the day totals', () => {
    const plan = generateWeekPlan(TARGET, NO_RESTRICTIONS, { seed: 42 });
    const day = plan.days[0];
    const originalBreakfast = day.meals.find((m) => m.slot === 'breakfast')!.recipeId;
    const alternative = ['oatmeal_banana', 'egg_scramble_veggies', 'greek_yogurt_berries', 'cottage_cheese_toast'].find(
      (id) => id !== originalBreakfast
    )!;

    const updated = replaceMealInDay(day, 'breakfast', alternative, 1);

    expect(updated.meals.find((m) => m.slot === 'breakfast')!.recipeId).toBe(alternative);
    const expectedTotals = updated.meals.reduce(
      (acc, m) => {
        const r = RECIPES_BY_ID.get(m.recipeId)!;
        return {
          kcal: acc.kcal + r.perServing.kcal * m.servings,
          proteinG: acc.proteinG + r.perServing.proteinG * m.servings,
          fatG: acc.fatG + r.perServing.fatG * m.servings,
          carbsG: acc.carbsG + r.perServing.carbsG * m.servings,
        };
      },
      { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 }
    );
    expect(updated.totals.kcal).toBeCloseTo(expectedTotals.kcal, 5);
  });
});
