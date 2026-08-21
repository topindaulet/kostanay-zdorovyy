export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack1' | 'snack2';

export type ProductCategory =
  | 'protein'
  | 'grains'
  | 'vegetables'
  | 'fruits'
  | 'dairy'
  | 'nutsAndFats'
  | 'other';

/** Allergen/diet tags a product carries, used to filter recipes against user restrictions. */
export type AllergenTag = 'dairy' | 'gluten' | 'nuts' | 'egg' | 'fish' | 'meat';

export interface Macros {
  kcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  allergenTags: AllergenTag[];
  per100: Macros;
}

export interface RecipeIngredient {
  productId: string;
  grams: number;
}

export interface Recipe {
  id: string;
  name: string;
  slot: MealSlot;
  /** Tags this recipe satisfies, e.g. 'vegetarian', 'vegan'. A restriction is met only if the recipe carries it. */
  dietTags: string[];
  prepTimeMinutes: number;
  ingredients: RecipeIngredient[];
  perServing: Macros;
}

export interface DietaryProfile {
  allergies: AllergenTag[];
  dietaryRestrictions: string[];
  blacklistedProductIds: string[];
}

export interface MealSubstitution {
  originalProductId: string;
  substituteProductId: string;
}

export interface PlannedMeal {
  slot: MealSlot;
  recipeId: string;
  servings: number;
  /** Ingredient-level swaps applied to this specific meal instance (PRD 6.4). */
  substitutions?: MealSubstitution[];
}

export interface DayTotals {
  dayOfWeek: number;
  meals: PlannedMeal[];
  totals: Macros;
}

export interface WeekPlan {
  targetDaily: Macros;
  days: DayTotals[];
}
