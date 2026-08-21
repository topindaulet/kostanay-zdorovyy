import { NextRequest, NextResponse } from 'next/server';
import { generateWeekPlan, InfeasiblePlanError } from '@/lib/mealPlanGenerator';
import { generateShoppingList } from '@/lib/shoppingListGenerator';
import type { AllergenTag, DietaryProfile, Macros } from '@/lib/nutritionTypes';

interface PlanRequestBody {
  target: Macros;
  allergies?: AllergenTag[];
  dietaryRestrictions?: string[];
  blacklistedProductIds?: string[];
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as PlanRequestBody;
  const profile: DietaryProfile = {
    allergies: body.allergies ?? [],
    dietaryRestrictions: body.dietaryRestrictions ?? [],
    blacklistedProductIds: body.blacklistedProductIds ?? [],
  };

  try {
    const week = generateWeekPlan(body.target, profile);
    const shoppingList = generateShoppingList(week);
    return NextResponse.json({ week, shoppingList });
  } catch (error) {
    if (error instanceof InfeasiblePlanError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    throw error;
  }
}
