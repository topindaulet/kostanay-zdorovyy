import { isWithinCalorieTolerance } from './mealPlanGenerator';
import { addMacros, scaleMacros, sumMacros, ZERO_MACROS } from './macros';
import { PRODUCTS_BY_ID, RECIPES_BY_ID } from './nutritionData';
import type {
  AllergenTag,
  DayTotals,
  DietaryProfile,
  Macros,
  MealSlot,
  PlannedMeal,
  Product,
  RecipeIngredient,
  WeekPlan,
} from './nutritionTypes';

/** Curated allowed swaps, mirroring PRD's ProductSubstitution entity (originalProduct -> replacementProduct). */
export const SUBSTITUTIONS: { originalProductId: string; substituteProductId: string }[] = [
  { originalProductId: 'chicken_breast', substituteProductId: 'turkey_breast' },
  { originalProductId: 'turkey_breast', substituteProductId: 'chicken_breast' },
  { originalProductId: 'chicken_breast', substituteProductId: 'salmon' },
  { originalProductId: 'salmon', substituteProductId: 'chicken_breast' },
  { originalProductId: 'buckwheat', substituteProductId: 'brown_rice' },
  { originalProductId: 'brown_rice', substituteProductId: 'buckwheat' },
  { originalProductId: 'cottage_cheese', substituteProductId: 'greek_yogurt' },
  { originalProductId: 'greek_yogurt', substituteProductId: 'cottage_cheese' },
  { originalProductId: 'banana', substituteProductId: 'apple' },
  { originalProductId: 'apple', substituteProductId: 'banana' },
  { originalProductId: 'almonds', substituteProductId: 'peanut_butter' },
  { originalProductId: 'peanut_butter', substituteProductId: 'almonds' },
];

/** Substitutes available for a product, filtered against the user's allergies and blacklist (PRD 6.4). */
export function getAvailableSubstitutes(productId: string, profile: DietaryProfile): Product[] {
  return SUBSTITUTIONS.filter((s) => s.originalProductId === productId)
    .map((s) => PRODUCTS_BY_ID.get(s.substituteProductId))
    .filter((product): product is Product => {
      if (!product) return false;
      if (profile.blacklistedProductIds.includes(product.id)) return false;
      return !product.allergenTags.some((tag: AllergenTag) => profile.allergies.includes(tag));
    });
}

/** Resolves a meal's effective ingredient list, applying any per-meal substitutions. */
export function resolveMealIngredients(meal: PlannedMeal): RecipeIngredient[] {
  const recipe = RECIPES_BY_ID.get(meal.recipeId);
  if (!recipe) throw new Error(`Unknown recipe id: ${meal.recipeId}`);
  if (!meal.substitutions?.length) return recipe.ingredients;

  return recipe.ingredients.map((ingredient) => {
    const substitution = meal.substitutions!.find((s) => s.originalProductId === ingredient.productId);
    if (!substitution) return ingredient;

    const originalProduct = PRODUCTS_BY_ID.get(ingredient.productId);
    const substituteProduct = PRODUCTS_BY_ID.get(substitution.substituteProductId);
    if (!originalProduct || !substituteProduct) return ingredient;

    // Scale the portion so the swap stays as close as possible to the original's calorie contribution.
    const adjustedGrams =
      substituteProduct.per100.kcal === 0
        ? ingredient.grams
        : (ingredient.grams * originalProduct.per100.kcal) / substituteProduct.per100.kcal;

    return { productId: substituteProduct.id, grams: Math.round(adjustedGrams) };
  });
}

export function computeMealMacros(meal: PlannedMeal): Macros {
  const ingredients = resolveMealIngredients(meal);
  const perServing = ingredients.reduce((acc, { productId, grams }) => {
    const product = PRODUCTS_BY_ID.get(productId);
    if (!product) return acc;
    return addMacros(acc, scaleMacros(product.per100, grams / 100));
  }, ZERO_MACROS);
  return scaleMacros(perServing, meal.servings);
}

function computeDayTotals(day: DayTotals): DayTotals {
  return { ...day, totals: sumMacros(day.meals.map(computeMealMacros)) };
}

export interface SubstitutionTarget {
  scope: 'singleMeal' | 'week';
  dayOfWeek?: number;
  slot?: MealSlot;
}

export interface ApplySubstitutionResult {
  week: WeekPlan;
  /** Days whose recalculated totals fell outside the ±5% calorie corridor after the swap (PRD 6.4). */
  daysOutOfTolerance: number[];
}

function mealUsesProduct(meal: PlannedMeal, productId: string): boolean {
  const recipe = RECIPES_BY_ID.get(meal.recipeId);
  return recipe ? recipe.ingredients.some((i) => i.productId === productId) : false;
}

function withSubstitution(meal: PlannedMeal, originalProductId: string, substituteProductId: string): PlannedMeal {
  const existing = meal.substitutions?.filter((s) => s.originalProductId !== originalProductId) ?? [];
  return { ...meal, substitutions: [...existing, { originalProductId, substituteProductId }] };
}

/**
 * Replaces one product with an alternative, either in a single meal or everywhere it appears
 * across the week (PRD 6.4), and recalculates affected day totals and calorie-tolerance status.
 */
export function applySubstitution(
  week: WeekPlan,
  originalProductId: string,
  substituteProductId: string,
  target: SubstitutionTarget
): ApplySubstitutionResult {
  if (target.scope === 'singleMeal' && (target.dayOfWeek === undefined || !target.slot)) {
    throw new Error('dayOfWeek and slot are required when scope is "singleMeal".');
  }

  const daysOutOfTolerance: number[] = [];
  const days = week.days.map((day) => {
    const meals = day.meals.map((meal) => {
      const shouldApply =
        target.scope === 'week'
          ? mealUsesProduct(meal, originalProductId)
          : day.dayOfWeek === target.dayOfWeek && meal.slot === target.slot && mealUsesProduct(meal, originalProductId);
      return shouldApply ? withSubstitution(meal, originalProductId, substituteProductId) : meal;
    });

    const updatedDay = computeDayTotals({ ...day, meals });
    if (!isWithinCalorieTolerance(updatedDay.totals, week.targetDaily)) {
      daysOutOfTolerance.push(day.dayOfWeek);
    }
    return updatedDay;
  });

  return { week: { ...week, days }, daysOutOfTolerance };
}
