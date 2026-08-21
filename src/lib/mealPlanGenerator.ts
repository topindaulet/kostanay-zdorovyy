import { addMacros, scaleMacros, ZERO_MACROS } from './macros';
import { isRecipeAllowedForProfile, RECIPES, RECIPES_BY_ID } from './nutritionData';
import type { DayTotals, DietaryProfile, Macros, MealSlot, PlannedMeal, Recipe, WeekPlan } from './nutritionTypes';

export class InfeasiblePlanError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InfeasiblePlanError';
  }
}

const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack1', 'snack2'];
const CALORIE_TOLERANCE = 0.05;
const SERVING_MULTIPLIERS = [0.75, 1, 1.25, 1.5];
const DEFAULT_ATTEMPTS_PER_DAY = 400;
const DEFAULT_MAX_REPEATS_PER_WEEK = 3;

/** Deterministic PRNG (mulberry32) so plan generation is reproducible and testable given a seed. */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickRandom<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

function deviationScore(totals: Macros, target: Macros): number {
  const kcalDev = Math.abs(totals.kcal - target.kcal) / target.kcal;
  const proteinDev = Math.abs(totals.proteinG - target.proteinG) / target.proteinG;
  const fatDev = Math.abs(totals.fatG - target.fatG) / target.fatG;
  const carbsDev = Math.abs(totals.carbsG - target.carbsG) / target.carbsG;
  return kcalDev * 2 + proteinDev + fatDev + carbsDev;
}

type SlotPool = Record<MealSlot, Recipe[]>;

function buildEligiblePool(profile: DietaryProfile): SlotPool {
  const pool: SlotPool = { breakfast: [], lunch: [], dinner: [], snack1: [], snack2: [] };
  for (const recipe of RECIPES) {
    if (isRecipeAllowedForProfile(recipe, profile)) {
      pool[recipe.slot].push(recipe);
    }
  }
  return pool;
}

function poolExcludingMaxedOut(pool: SlotPool, usageCount: Map<string, number>, maxRepeats: number): SlotPool {
  const filtered: SlotPool = { breakfast: [], lunch: [], dinner: [], snack1: [], snack2: [] };
  for (const slot of SLOTS) {
    filtered[slot] = pool[slot].filter((recipe) => (usageCount.get(recipe.id) ?? 0) < maxRepeats);
  }
  return filtered;
}

interface DayCandidate {
  meals: PlannedMeal[];
  totals: Macros;
}

function sampleDayCandidate(pool: SlotPool, rng: () => number): DayCandidate {
  const meals = SLOTS.map((slot) => {
    const recipe = pickRandom(pool[slot], rng);
    const servings = pickRandom(SERVING_MULTIPLIERS, rng);
    return { slot, recipeId: recipe.id, servings };
  });
  const totals = meals.reduce(
    (acc, meal) => addMacros(acc, scaleMacros(RECIPES_BY_ID.get(meal.recipeId)!.perServing, meal.servings)),
    ZERO_MACROS
  );
  return { meals, totals };
}

function generateDay(
  pool: SlotPool,
  target: Macros,
  rng: () => number,
  attempts: number = DEFAULT_ATTEMPTS_PER_DAY
): DayCandidate {
  for (const slot of SLOTS) {
    if (pool[slot].length === 0) {
      throw new InfeasiblePlanError(
        `Нет доступных блюд для приёма пищи "${slot}" с учётом текущих ограничений.`
      );
    }
  }

  let best: DayCandidate | null = null;
  let bestScore = Infinity;
  for (let i = 0; i < attempts; i++) {
    const candidate = sampleDayCandidate(pool, rng);
    const score = deviationScore(candidate.totals, target);
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return best!;
}

export interface GenerateWeekOptions {
  maxRepeatsPerWeek?: number;
  seed?: number;
}

export function generateWeekPlan(
  targetDaily: Macros,
  profile: DietaryProfile,
  options: GenerateWeekOptions = {}
): WeekPlan {
  const maxRepeats = options.maxRepeatsPerWeek ?? DEFAULT_MAX_REPEATS_PER_WEEK;
  const rng = createRng(options.seed ?? Date.now());
  const eligiblePool = buildEligiblePool(profile);

  for (const slot of SLOTS) {
    if (eligiblePool[slot].length === 0) {
      throw new InfeasiblePlanError(
        `Ни одно блюдо для приёма пищи "${slot}" не подходит под текущие ограничения (аллергии/чёрный список/диета). ` +
          'Смягчите ограничения, чтобы сгенерировать план.'
      );
    }
  }

  const usageCount = new Map<string, number>();
  const days: DayTotals[] = [];

  for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++) {
    const dayPool = poolExcludingMaxedOut(eligiblePool, usageCount, maxRepeats);
    for (const slot of SLOTS) {
      if (dayPool[slot].length === 0) {
        throw new InfeasiblePlanError(
          `Не хватает разнообразных блюд для приёма пищи "${slot}", чтобы не превысить лимит повторов (${maxRepeats}/неделю). ` +
            'Добавьте больше рецептов в базу или увеличьте допустимый лимит повторов.'
        );
      }
    }

    const day = generateDay(dayPool, targetDaily, rng);
    for (const meal of day.meals) {
      usageCount.set(meal.recipeId, (usageCount.get(meal.recipeId) ?? 0) + 1);
    }
    days.push({ dayOfWeek, meals: day.meals, totals: day.totals });
  }

  return { targetDaily, days };
}

/** Swaps one meal for a user-chosen alternative and recalculates that day's totals (PRD 6.3). */
export function replaceMealInDay(
  day: DayTotals,
  slot: MealSlot,
  newRecipeId: string,
  servings = 1
): DayTotals {
  if (!RECIPES_BY_ID.has(newRecipeId)) {
    throw new Error(`Unknown recipe id: ${newRecipeId}`);
  }
  const meals = day.meals.map((meal) =>
    meal.slot === slot ? { slot, recipeId: newRecipeId, servings } : meal
  );
  const totals = meals.reduce(
    (acc, meal) => addMacros(acc, scaleMacros(RECIPES_BY_ID.get(meal.recipeId)!.perServing, meal.servings)),
    ZERO_MACROS
  );
  return { ...day, meals, totals };
}

export function isWithinCalorieTolerance(totals: Macros, target: Macros): boolean {
  return Math.abs(totals.kcal - target.kcal) / target.kcal <= CALORIE_TOLERANCE;
}
