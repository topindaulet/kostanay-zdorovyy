import type { AllergenTag, Macros, Product, Recipe, RecipeIngredient } from './nutritionTypes';

export const PRODUCTS: Product[] = [
  { id: 'chicken_breast', name: 'Куриная грудка', category: 'protein', allergenTags: ['meat'], per100: { kcal: 165, proteinG: 31, fatG: 3.6, carbsG: 0 } },
  { id: 'turkey_breast', name: 'Индейка (грудка)', category: 'protein', allergenTags: ['meat'], per100: { kcal: 135, proteinG: 30, fatG: 1, carbsG: 0 } },
  { id: 'eggs', name: 'Яйцо куриное', category: 'protein', allergenTags: ['egg'], per100: { kcal: 155, proteinG: 13, fatG: 11, carbsG: 1.1 } },
  { id: 'salmon', name: 'Лосось', category: 'protein', allergenTags: ['fish'], per100: { kcal: 208, proteinG: 20, fatG: 13, carbsG: 0 } },
  { id: 'lentils', name: 'Чечевица (сух.)', category: 'grains', allergenTags: [], per100: { kcal: 353, proteinG: 25, fatG: 1, carbsG: 60 } },
  { id: 'greek_yogurt', name: 'Греческий йогурт', category: 'dairy', allergenTags: ['dairy'], per100: { kcal: 59, proteinG: 10, fatG: 0.4, carbsG: 3.6 } },
  { id: 'cottage_cheese', name: 'Творог 5%', category: 'dairy', allergenTags: ['dairy'], per100: { kcal: 121, proteinG: 18, fatG: 5, carbsG: 3 } },
  { id: 'milk', name: 'Молоко 2.5%', category: 'dairy', allergenTags: ['dairy'], per100: { kcal: 52, proteinG: 2.8, fatG: 2.5, carbsG: 4.7 } },
  { id: 'oats', name: 'Овсяные хлопья', category: 'grains', allergenTags: ['gluten'], per100: { kcal: 389, proteinG: 16.9, fatG: 6.9, carbsG: 66 } },
  { id: 'buckwheat', name: 'Гречка (сух.)', category: 'grains', allergenTags: [], per100: { kcal: 343, proteinG: 13.3, fatG: 3.4, carbsG: 62 } },
  { id: 'brown_rice', name: 'Бурый рис (сух.)', category: 'grains', allergenTags: [], per100: { kcal: 362, proteinG: 7.5, fatG: 2.7, carbsG: 76 } },
  { id: 'whole_wheat_bread', name: 'Цельнозерновой хлеб', category: 'grains', allergenTags: ['gluten'], per100: { kcal: 247, proteinG: 9, fatG: 3.4, carbsG: 41 } },
  { id: 'potato', name: 'Картофель', category: 'vegetables', allergenTags: [], per100: { kcal: 77, proteinG: 2, fatG: 0.1, carbsG: 17 } },
  { id: 'broccoli', name: 'Брокколи', category: 'vegetables', allergenTags: [], per100: { kcal: 34, proteinG: 2.8, fatG: 0.4, carbsG: 6.6 } },
  { id: 'tomato', name: 'Помидор', category: 'vegetables', allergenTags: [], per100: { kcal: 18, proteinG: 0.9, fatG: 0.2, carbsG: 3.9 } },
  { id: 'cucumber', name: 'Огурец', category: 'vegetables', allergenTags: [], per100: { kcal: 15, proteinG: 0.7, fatG: 0.1, carbsG: 3.6 } },
  { id: 'spinach', name: 'Шпинат', category: 'vegetables', allergenTags: [], per100: { kcal: 23, proteinG: 2.9, fatG: 0.4, carbsG: 3.6 } },
  { id: 'mixed_greens', name: 'Листовой салат', category: 'vegetables', allergenTags: [], per100: { kcal: 15, proteinG: 1.4, fatG: 0.2, carbsG: 2.9 } },
  { id: 'bell_pepper', name: 'Болгарский перец', category: 'vegetables', allergenTags: [], per100: { kcal: 31, proteinG: 1, fatG: 0.3, carbsG: 6 } },
  { id: 'banana', name: 'Банан', category: 'fruits', allergenTags: [], per100: { kcal: 89, proteinG: 1.1, fatG: 0.3, carbsG: 23 } },
  { id: 'apple', name: 'Яблоко', category: 'fruits', allergenTags: [], per100: { kcal: 52, proteinG: 0.3, fatG: 0.2, carbsG: 14 } },
  { id: 'berries_mix', name: 'Ягоды (смесь)', category: 'fruits', allergenTags: [], per100: { kcal: 43, proteinG: 0.7, fatG: 0.3, carbsG: 10 } },
  { id: 'almonds', name: 'Миндаль', category: 'nutsAndFats', allergenTags: ['nuts'], per100: { kcal: 579, proteinG: 21, fatG: 50, carbsG: 22 } },
  { id: 'olive_oil', name: 'Оливковое масло', category: 'nutsAndFats', allergenTags: [], per100: { kcal: 884, proteinG: 0, fatG: 100, carbsG: 0 } },
  { id: 'peanut_butter', name: 'Арахисовая паста', category: 'nutsAndFats', allergenTags: ['nuts'], per100: { kcal: 588, proteinG: 25, fatG: 50, carbsG: 20 } },
  { id: 'chia_seeds', name: 'Семена чиа', category: 'nutsAndFats', allergenTags: [], per100: { kcal: 486, proteinG: 17, fatG: 31, carbsG: 42 } },
  { id: 'honey', name: 'Мёд', category: 'other', allergenTags: [], per100: { kcal: 304, proteinG: 0.3, fatG: 0, carbsG: 82 } },
];

export const PRODUCTS_BY_ID: ReadonlyMap<string, Product> = new Map(PRODUCTS.map((p) => [p.id, p]));

interface RecipeSeed {
  id: string;
  name: string;
  slot: Recipe['slot'];
  dietTags: string[];
  prepTimeMinutes: number;
  ingredients: RecipeIngredient[];
}

function sumMacros(ingredients: RecipeIngredient[]): Macros {
  return ingredients.reduce<Macros>(
    (acc, { productId, grams }) => {
      const product = PRODUCTS_BY_ID.get(productId);
      if (!product) throw new Error(`Unknown product id in recipe seed: ${productId}`);
      const factor = grams / 100;
      return {
        kcal: acc.kcal + product.per100.kcal * factor,
        proteinG: acc.proteinG + product.per100.proteinG * factor,
        fatG: acc.fatG + product.per100.fatG * factor,
        carbsG: acc.carbsG + product.per100.carbsG * factor,
      };
    },
    { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 }
  );
}

const RECIPE_SEEDS: RecipeSeed[] = [
  {
    id: 'oatmeal_banana',
    name: 'Овсянка с бананом и мёдом',
    slot: 'breakfast',
    dietTags: ['vegetarian'],
    prepTimeMinutes: 10,
    ingredients: [
      { productId: 'oats', grams: 60 },
      { productId: 'milk', grams: 200 },
      { productId: 'banana', grams: 100 },
      { productId: 'honey', grams: 10 },
    ],
  },
  {
    id: 'egg_scramble_veggies',
    name: 'Яичница с овощами',
    slot: 'breakfast',
    dietTags: ['vegetarian'],
    prepTimeMinutes: 12,
    ingredients: [
      { productId: 'eggs', grams: 120 },
      { productId: 'tomato', grams: 80 },
      { productId: 'spinach', grams: 40 },
      { productId: 'olive_oil', grams: 5 },
    ],
  },
  {
    id: 'greek_yogurt_berries',
    name: 'Греческий йогурт с ягодами и чиа',
    slot: 'breakfast',
    dietTags: ['vegetarian'],
    prepTimeMinutes: 5,
    ingredients: [
      { productId: 'greek_yogurt', grams: 200 },
      { productId: 'berries_mix', grams: 100 },
      { productId: 'chia_seeds', grams: 15 },
    ],
  },
  {
    id: 'cottage_cheese_toast',
    name: 'Творог с цельнозерновым тостом',
    slot: 'breakfast',
    dietTags: ['vegetarian'],
    prepTimeMinutes: 8,
    ingredients: [
      { productId: 'cottage_cheese', grams: 150 },
      { productId: 'whole_wheat_bread', grams: 60 },
      { productId: 'apple', grams: 100 },
    ],
  },
  {
    id: 'oats_water_apple',
    name: 'Овсянка на воде с яблоком и миндалём',
    slot: 'breakfast',
    dietTags: ['vegetarian', 'vegan'],
    prepTimeMinutes: 10,
    ingredients: [
      { productId: 'oats', grams: 60 },
      { productId: 'apple', grams: 100 },
      { productId: 'almonds', grams: 10 },
      { productId: 'honey', grams: 8 },
    ],
  },
  {
    id: 'egg_toast',
    name: 'Яйцо с цельнозерновым тостом',
    slot: 'breakfast',
    dietTags: ['vegetarian'],
    prepTimeMinutes: 10,
    ingredients: [
      { productId: 'eggs', grams: 100 },
      { productId: 'whole_wheat_bread', grams: 50 },
      { productId: 'tomato', grams: 60 },
    ],
  },
  {
    id: 'grilled_chicken_buckwheat',
    name: 'Куриная грудка гриль с гречкой',
    slot: 'lunch',
    dietTags: [],
    prepTimeMinutes: 30,
    ingredients: [
      { productId: 'chicken_breast', grams: 150 },
      { productId: 'buckwheat', grams: 70 },
      { productId: 'broccoli', grams: 120 },
      { productId: 'olive_oil', grams: 8 },
    ],
  },
  {
    id: 'turkey_rice_bowl',
    name: 'Боул с индейкой и бурым рисом',
    slot: 'lunch',
    dietTags: [],
    prepTimeMinutes: 25,
    ingredients: [
      { productId: 'turkey_breast', grams: 150 },
      { productId: 'brown_rice', grams: 70 },
      { productId: 'bell_pepper', grams: 100 },
      { productId: 'cucumber', grams: 80 },
    ],
  },
  {
    id: 'lentil_veggie_stew',
    name: 'Овощное рагу с чечевицей',
    slot: 'lunch',
    dietTags: ['vegetarian', 'vegan'],
    prepTimeMinutes: 35,
    ingredients: [
      { productId: 'lentils', grams: 90 },
      { productId: 'tomato', grams: 150 },
      { productId: 'bell_pepper', grams: 100 },
      { productId: 'olive_oil', grams: 10 },
    ],
  },
  {
    id: 'salmon_potato',
    name: 'Лосось с печёным картофелем',
    slot: 'dinner',
    dietTags: [],
    prepTimeMinutes: 35,
    ingredients: [
      { productId: 'salmon', grams: 150 },
      { productId: 'potato', grams: 200 },
      { productId: 'broccoli', grams: 100 },
      { productId: 'olive_oil', grams: 6 },
    ],
  },
  {
    id: 'chicken_veggie_stirfry',
    name: 'Куриная грудка с овощами вок',
    slot: 'dinner',
    dietTags: [],
    prepTimeMinutes: 20,
    ingredients: [
      { productId: 'chicken_breast', grams: 150 },
      { productId: 'bell_pepper', grams: 100 },
      { productId: 'broccoli', grams: 120 },
      { productId: 'olive_oil', grams: 8 },
    ],
  },
  {
    id: 'lentil_salad',
    name: 'Салат с чечевицей и овощами',
    slot: 'dinner',
    dietTags: ['vegetarian', 'vegan'],
    prepTimeMinutes: 20,
    ingredients: [
      { productId: 'lentils', grams: 80 },
      { productId: 'mixed_greens', grams: 60 },
      { productId: 'cucumber', grams: 100 },
      { productId: 'tomato', grams: 100 },
      { productId: 'olive_oil', grams: 8 },
    ],
  },
  {
    id: 'cottage_cheese_veggie_bowl',
    name: 'Творог с овощами',
    slot: 'dinner',
    dietTags: ['vegetarian'],
    prepTimeMinutes: 10,
    ingredients: [
      { productId: 'cottage_cheese', grams: 180 },
      { productId: 'cucumber', grams: 100 },
      { productId: 'tomato', grams: 100 },
    ],
  },
  {
    id: 'apple_almonds',
    name: 'Яблоко с миндалём',
    slot: 'snack1',
    dietTags: ['vegetarian', 'vegan'],
    prepTimeMinutes: 2,
    ingredients: [
      { productId: 'apple', grams: 150 },
      { productId: 'almonds', grams: 20 },
    ],
  },
  {
    id: 'yogurt_berries_snack',
    name: 'Йогурт с ягодами',
    slot: 'snack1',
    dietTags: ['vegetarian'],
    prepTimeMinutes: 3,
    ingredients: [
      { productId: 'greek_yogurt', grams: 150 },
      { productId: 'berries_mix', grams: 60 },
    ],
  },
  {
    id: 'banana_peanut_butter',
    name: 'Банан с арахисовой пастой',
    slot: 'snack2',
    dietTags: ['vegetarian', 'vegan'],
    prepTimeMinutes: 2,
    ingredients: [
      { productId: 'banana', grams: 120 },
      { productId: 'peanut_butter', grams: 20 },
    ],
  },
  {
    id: 'apple_peanut_butter_snack',
    name: 'Яблоко с арахисовой пастой',
    slot: 'snack1',
    dietTags: ['vegetarian', 'vegan'],
    prepTimeMinutes: 2,
    ingredients: [
      { productId: 'apple', grams: 130 },
      { productId: 'peanut_butter', grams: 15 },
    ],
  },
  {
    id: 'banana_chia',
    name: 'Банан с семенами чиа',
    slot: 'snack1',
    dietTags: ['vegetarian', 'vegan'],
    prepTimeMinutes: 3,
    ingredients: [
      { productId: 'banana', grams: 100 },
      { productId: 'chia_seeds', grams: 15 },
      { productId: 'honey', grams: 5 },
    ],
  },
  {
    id: 'banana_almonds',
    name: 'Банан с миндалём',
    slot: 'snack2',
    dietTags: ['vegetarian', 'vegan'],
    prepTimeMinutes: 2,
    ingredients: [
      { productId: 'banana', grams: 100 },
      { productId: 'almonds', grams: 15 },
    ],
  },
  {
    id: 'apple_chia',
    name: 'Яблоко с семенами чиа',
    slot: 'snack2',
    dietTags: ['vegetarian', 'vegan'],
    prepTimeMinutes: 3,
    ingredients: [
      { productId: 'apple', grams: 100 },
      { productId: 'chia_seeds', grams: 15 },
      { productId: 'honey', grams: 5 },
    ],
  },
  {
    id: 'chia_pudding',
    name: 'Чиа-пудинг на молоке',
    slot: 'snack2',
    dietTags: ['vegetarian'],
    prepTimeMinutes: 5,
    ingredients: [
      { productId: 'chia_seeds', grams: 25 },
      { productId: 'milk', grams: 150 },
      { productId: 'honey', grams: 8 },
    ],
  },
];

export const RECIPES: Recipe[] = RECIPE_SEEDS.map((seed) => ({
  id: seed.id,
  name: seed.name,
  slot: seed.slot,
  dietTags: seed.dietTags,
  prepTimeMinutes: seed.prepTimeMinutes,
  ingredients: seed.ingredients,
  perServing: sumMacros(seed.ingredients),
}));

export const RECIPES_BY_ID: ReadonlyMap<string, Recipe> = new Map(RECIPES.map((r) => [r.id, r]));

export const CATEGORY_LABELS: Record<Product['category'], string> = {
  protein: 'Белковые продукты',
  grains: 'Крупы и гарниры',
  vegetables: 'Овощи и зелень',
  fruits: 'Фрукты и ягоды',
  dairy: 'Молочные продукты',
  nutsAndFats: 'Орехи, семена и жиры',
  other: 'Прочее',
};

export function isRecipeAllowedForProfile(
  recipe: Recipe,
  profile: { allergies: AllergenTag[]; dietaryRestrictions: string[]; blacklistedProductIds: string[] }
): boolean {
  for (const ingredient of recipe.ingredients) {
    if (profile.blacklistedProductIds.includes(ingredient.productId)) return false;
    const product = PRODUCTS_BY_ID.get(ingredient.productId);
    if (product && product.allergenTags.some((tag) => profile.allergies.includes(tag))) return false;
  }
  return profile.dietaryRestrictions.every((restriction) => recipe.dietTags.includes(restriction));
}
