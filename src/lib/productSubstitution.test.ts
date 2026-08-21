import { describe, expect, it } from 'vitest';
import { generateWeekPlan } from './mealPlanGenerator';
import {
  applySubstitution,
  computeMealMacros,
  getAvailableSubstitutes,
  resolveMealIngredients,
} from './productSubstitution';
import { RECIPES_BY_ID } from './nutritionData';
import type { DietaryProfile, Macros, PlannedMeal } from './nutritionTypes';

const NO_RESTRICTIONS: DietaryProfile = { allergies: [], dietaryRestrictions: [], blacklistedProductIds: [] };
const TARGET: Macros = { kcal: 2000, proteinG: 150, fatG: 60, carbsG: 220 };

describe('getAvailableSubstitutes', () => {
  it('lists curated alternatives for a product', () => {
    const options = getAvailableSubstitutes('chicken_breast', NO_RESTRICTIONS);
    expect(options.map((p) => p.id).sort()).toEqual(['salmon', 'turkey_breast']);
  });

  it('excludes substitutes that trigger the user allergies', () => {
    const profile: DietaryProfile = { allergies: ['fish'], dietaryRestrictions: [], blacklistedProductIds: [] };
    const options = getAvailableSubstitutes('chicken_breast', profile);
    expect(options.map((p) => p.id)).toEqual(['turkey_breast']);
  });

  it('excludes blacklisted products', () => {
    const profile: DietaryProfile = { allergies: [], dietaryRestrictions: [], blacklistedProductIds: ['turkey_breast'] };
    const options = getAvailableSubstitutes('chicken_breast', profile);
    expect(options.map((p) => p.id)).toEqual(['salmon']);
  });

  it('returns an empty list for a product with no curated substitutes', () => {
    expect(getAvailableSubstitutes('honey', NO_RESTRICTIONS)).toEqual([]);
  });
});

describe('resolveMealIngredients / computeMealMacros', () => {
  it('leaves ingredients untouched when there is no substitution', () => {
    const meal: PlannedMeal = { slot: 'lunch', recipeId: 'grilled_chicken_buckwheat', servings: 1 };
    const recipe = RECIPES_BY_ID.get('grilled_chicken_buckwheat')!;
    expect(resolveMealIngredients(meal)).toEqual(recipe.ingredients);
    expect(computeMealMacros(meal).kcal).toBeCloseTo(recipe.perServing.kcal, 5);
  });

  it('replaces the ingredient and rescales grams to match the original calorie contribution', () => {
    const meal: PlannedMeal = {
      slot: 'lunch',
      recipeId: 'grilled_chicken_buckwheat',
      servings: 1,
      substitutions: [{ originalProductId: 'chicken_breast', substituteProductId: 'turkey_breast' }],
    };
    const ingredients = resolveMealIngredients(meal);
    const swapped = ingredients.find((i) => i.productId === 'turkey_breast')!;
    expect(swapped).toBeDefined();
    expect(ingredients.some((i) => i.productId === 'chicken_breast')).toBe(false);

    // 150g chicken breast (165 kcal/100g) ~= 183g turkey breast (135 kcal/100g) for equal calories.
    expect(swapped.grams).toBeCloseTo(183, 0);
  });

  it('scales substituted macros by servings', () => {
    const meal: PlannedMeal = {
      slot: 'lunch',
      recipeId: 'grilled_chicken_buckwheat',
      servings: 2,
      substitutions: [{ originalProductId: 'chicken_breast', substituteProductId: 'turkey_breast' }],
    };
    const macrosAt1 = computeMealMacros({ ...meal, servings: 1 });
    const macrosAt2 = computeMealMacros(meal);
    expect(macrosAt2.kcal).toBeCloseTo(macrosAt1.kcal * 2, 5);
  });
});

describe('applySubstitution', () => {
  it('applies a substitution to a single meal only', () => {
    const plan = generateWeekPlan(TARGET, NO_RESTRICTIONS, { seed: 42 });
    const dayWithChicken = plan.days.find((d) =>
      d.meals.some((m) => RECIPES_BY_ID.get(m.recipeId)!.ingredients.some((i) => i.productId === 'chicken_breast'))
    )!;
    const mealSlot = dayWithChicken.meals.find((m) =>
      RECIPES_BY_ID.get(m.recipeId)!.ingredients.some((i) => i.productId === 'chicken_breast')
    )!.slot;

    const { week: updated } = applySubstitution(plan, 'chicken_breast', 'turkey_breast', {
      scope: 'singleMeal',
      dayOfWeek: dayWithChicken.dayOfWeek,
      slot: mealSlot,
    });

    const updatedDay = updated.days.find((d) => d.dayOfWeek === dayWithChicken.dayOfWeek)!;
    const updatedMeal = updatedDay.meals.find((m) => m.slot === mealSlot)!;
    expect(updatedMeal.substitutions).toEqual([{ originalProductId: 'chicken_breast', substituteProductId: 'turkey_breast' }]);

    // Other days should be untouched.
    const otherDay = updated.days.find((d) => d.dayOfWeek !== dayWithChicken.dayOfWeek)!;
    const originalOtherDay = plan.days.find((d) => d.dayOfWeek === otherDay.dayOfWeek)!;
    expect(otherDay.meals.every((m) => !m.substitutions)).toBe(true);
    expect(otherDay.totals.kcal).toBeCloseTo(originalOtherDay.totals.kcal, 5);
  });

  it('applies a substitution to every meal using the product across the week when scope is "week"', () => {
    const plan = generateWeekPlan(TARGET, NO_RESTRICTIONS, { seed: 42 });
    const { week: updated } = applySubstitution(plan, 'chicken_breast', 'turkey_breast', { scope: 'week' });

    for (const day of updated.days) {
      for (const meal of day.meals) {
        const usesChicken = RECIPES_BY_ID.get(meal.recipeId)!.ingredients.some((i) => i.productId === 'chicken_breast');
        if (usesChicken) {
          expect(meal.substitutions).toEqual([{ originalProductId: 'chicken_breast', substituteProductId: 'turkey_breast' }]);
        }
      }
    }
  });

  it('flags days that fall outside the calorie tolerance after the swap', () => {
    const plan = generateWeekPlan(TARGET, NO_RESTRICTIONS, { seed: 42 });
    // almonds (579 kcal/100g) -> peanut_butter (588 kcal/100g) is close in calories and should stay in tolerance.
    const { daysOutOfTolerance } = applySubstitution(plan, 'almonds', 'peanut_butter', { scope: 'week' });
    expect(daysOutOfTolerance).toEqual([]);
  });
});
