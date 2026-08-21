import type { Macros } from './nutritionTypes';

export const ZERO_MACROS: Macros = { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 };

export function addMacros(a: Macros, b: Macros): Macros {
  return {
    kcal: a.kcal + b.kcal,
    proteinG: a.proteinG + b.proteinG,
    fatG: a.fatG + b.fatG,
    carbsG: a.carbsG + b.carbsG,
  };
}

export function scaleMacros(macros: Macros, factor: number): Macros {
  return {
    kcal: macros.kcal * factor,
    proteinG: macros.proteinG * factor,
    fatG: macros.fatG * factor,
    carbsG: macros.carbsG * factor,
  };
}

export function sumMacros(items: Macros[]): Macros {
  return items.reduce(addMacros, ZERO_MACROS);
}
