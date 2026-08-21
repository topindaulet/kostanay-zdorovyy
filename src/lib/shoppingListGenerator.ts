import { CATEGORY_LABELS, PRODUCTS_BY_ID } from './nutritionData';
import { resolveMealIngredients } from './productSubstitution';
import type { ProductCategory, WeekPlan } from './nutritionTypes';

export interface ShoppingListItem {
  productId: string;
  name: string;
  category: ProductCategory;
  grams: number;
  alreadyAtHome: boolean;
}

export interface ShoppingListCategory {
  category: ProductCategory;
  label: string;
  items: ShoppingListItem[];
}

export interface ShoppingList {
  categories: ShoppingListCategory[];
}

const CATEGORY_ORDER: ProductCategory[] = [
  'protein',
  'grains',
  'vegetables',
  'fruits',
  'dairy',
  'nutsAndFats',
  'other',
];

export function generateShoppingList(week: WeekPlan): ShoppingList {
  const gramsByProduct = new Map<string, number>();

  for (const day of week.days) {
    for (const meal of day.meals) {
      for (const ingredient of resolveMealIngredients(meal)) {
        const grams = ingredient.grams * meal.servings;
        gramsByProduct.set(ingredient.productId, (gramsByProduct.get(ingredient.productId) ?? 0) + grams);
      }
    }
  }

  const itemsByCategory = new Map<ProductCategory, ShoppingListItem[]>();
  for (const [productId, grams] of gramsByProduct) {
    const product = PRODUCTS_BY_ID.get(productId);
    if (!product) continue;
    const item: ShoppingListItem = {
      productId,
      name: product.name,
      category: product.category,
      grams: Math.round(grams / 5) * 5,
      alreadyAtHome: false,
    };
    const bucket = itemsByCategory.get(product.category) ?? [];
    bucket.push(item);
    itemsByCategory.set(product.category, bucket);
  }

  const categories: ShoppingListCategory[] = CATEGORY_ORDER.filter((category) => itemsByCategory.has(category)).map(
    (category) => ({
      category,
      label: CATEGORY_LABELS[category],
      items: itemsByCategory.get(category)!.sort((a, b) => a.name.localeCompare(b.name, 'ru')),
    })
  );

  return { categories };
}

/** Marks the given products as already owned, per PRD 6.5 ("отметить продукты, которые уже есть дома"). */
export function markItemsAtHome(list: ShoppingList, productIds: readonly string[]): ShoppingList {
  const owned = new Set(productIds);
  return {
    categories: list.categories.map((category) => ({
      ...category,
      items: category.items.map((item) => (owned.has(item.productId) ? { ...item, alreadyAtHome: true } : item)),
    })),
  };
}

export function formatGrams(grams: number): string {
  return grams >= 1000 ? `${(grams / 1000).toFixed(grams % 1000 === 0 ? 0 : 1)} кг` : `${grams} г`;
}
