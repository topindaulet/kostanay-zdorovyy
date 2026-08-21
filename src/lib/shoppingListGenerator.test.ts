import { describe, expect, it } from 'vitest';
import { generateWeekPlan } from './mealPlanGenerator';
import { formatGrams, generateShoppingList, markItemsAtHome } from './shoppingListGenerator';
import { RECIPES_BY_ID } from './nutritionData';
import type { DietaryProfile, Macros } from './nutritionTypes';

const NO_RESTRICTIONS: DietaryProfile = { allergies: [], dietaryRestrictions: [], blacklistedProductIds: [] };
const TARGET: Macros = { kcal: 2000, proteinG: 150, fatG: 60, carbsG: 220 };

describe('generateShoppingList', () => {
  it('aggregates ingredient grams across the whole week for a repeated recipe', () => {
    const plan = generateWeekPlan(TARGET, NO_RESTRICTIONS, { seed: 42 });
    const list = generateShoppingList(plan);

    let expectedGramsByProduct = new Map<string, number>();
    for (const day of plan.days) {
      for (const meal of day.meals) {
        const recipe = RECIPES_BY_ID.get(meal.recipeId)!;
        for (const ingredient of recipe.ingredients) {
          const grams = ingredient.grams * meal.servings;
          expectedGramsByProduct.set(
            ingredient.productId,
            (expectedGramsByProduct.get(ingredient.productId) ?? 0) + grams
          );
        }
      }
    }

    const allItems = list.categories.flatMap((c) => c.items);
    expect(allItems.length).toBe(expectedGramsByProduct.size);
    for (const item of allItems) {
      const expected = expectedGramsByProduct.get(item.productId)!;
      // Aggregated grams are rounded to the nearest 5g for display.
      expect(Math.abs(item.grams - expected)).toBeLessThanOrEqual(2.5);
    }
  });

  it('groups items under the PRD-defined purchase categories', () => {
    const plan = generateWeekPlan(TARGET, NO_RESTRICTIONS, { seed: 42 });
    const list = generateShoppingList(plan);

    for (const category of list.categories) {
      expect(category.items.length).toBeGreaterThan(0);
      for (const item of category.items) {
        expect(item.category).toBe(category.category);
      }
    }
  });

  it('defaults every item to not already at home', () => {
    const plan = generateWeekPlan(TARGET, NO_RESTRICTIONS, { seed: 42 });
    const list = generateShoppingList(plan);
    expect(list.categories.flatMap((c) => c.items).every((i) => !i.alreadyAtHome)).toBe(true);
  });
});

describe('markItemsAtHome', () => {
  it('flags only the specified products as already at home', () => {
    const plan = generateWeekPlan(TARGET, NO_RESTRICTIONS, { seed: 42 });
    const list = generateShoppingList(plan);
    const someProductId = list.categories[0].items[0].productId;

    const updated = markItemsAtHome(list, [someProductId]);
    const flaggedItems = updated.categories.flatMap((c) => c.items).filter((i) => i.alreadyAtHome);

    expect(flaggedItems).toHaveLength(1);
    expect(flaggedItems[0].productId).toBe(someProductId);
  });
});

describe('formatGrams', () => {
  it('formats sub-kilogram quantities in grams', () => {
    expect(formatGrams(450)).toBe('450 г');
  });

  it('formats kilogram-and-above quantities in kg', () => {
    expect(formatGrams(1000)).toBe('1 кг');
    expect(formatGrams(1250)).toBe('1.3 кг');
  });
});
