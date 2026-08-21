'use client';

import { useState, type FormEvent } from 'react';
import type { ActivityLevel, CalorieCalculationResult, Sex } from '@/lib/calorieEngine';
import { RECIPES_BY_ID } from '@/lib/nutritionData';
import type { AllergenTag, MealSlot, WeekPlan } from '@/lib/nutritionTypes';
import type { ShoppingList } from '@/lib/shoppingListGenerator';
import { formatGrams } from '@/lib/shoppingListGenerator';

const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: 'Малоподвижный',
  light: 'Лёгкая активность',
  moderate: 'Умеренная активность',
  high: 'Высокая активность',
};

const ALLERGEN_LABELS: Record<AllergenTag, string> = {
  dairy: 'Молочное',
  gluten: 'Глютен',
  nuts: 'Орехи',
  egg: 'Яйца',
  fish: 'Рыба',
  meat: 'Мясо',
};

const SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: 'Завтрак',
  lunch: 'Обед',
  dinner: 'Ужин',
  snack1: 'Перекус 1',
  snack2: 'Перекус 2',
};

const DAY_LABELS = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];

interface PlanResponse {
  week: WeekPlan;
  shoppingList: ShoppingList;
}

export default function Home() {
  const [result, setResult] = useState<CalorieCalculationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [allergies, setAllergies] = useState<AllergenTag[]>([]);
  const [vegetarian, setVegetarian] = useState(false);
  const [plan, setPlan] = useState<PlanResponse | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setResult(null);
    setPlan(null);
    setPlanError(null);
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const body = {
      sex: formData.get('sex') as Sex,
      age: Number(formData.get('age')),
      heightCm: Number(formData.get('heightCm')),
      weightKg: Number(formData.get('weightKg')),
      activityLevel: formData.get('activityLevel') as ActivityLevel,
      targetWeightKg: Number(formData.get('targetWeightKg')),
      weeklyRateKg: Number(formData.get('weeklyRateKg')),
    };

    try {
      const response = await fetch('/api/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? 'Не удалось рассчитать план.');
      } else {
        setResult(data);
      }
    } catch {
      setError('Не удалось связаться с сервером.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGeneratePlan() {
    if (!result) return;
    setPlanError(null);
    setPlan(null);
    setIsGeneratingPlan(true);

    try {
      const response = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target: {
            kcal: result.calories,
            proteinG: result.proteinG,
            fatG: result.fatG,
            carbsG: result.carbsG,
          },
          allergies,
          dietaryRestrictions: vegetarian ? ['vegetarian'] : [],
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setPlanError(data.error ?? 'Не удалось сгенерировать план.');
      } else {
        setPlan(data);
      }
    } catch {
      setPlanError('Не удалось связаться с сервером.');
    } finally {
      setIsGeneratingPlan(false);
    }
  }

  function toggleAllergy(tag: AllergenTag) {
    setAllergies((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  }

  return (
    <main>
      <h1>Расчёт калорийности и БЖУ</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Пол
          <select name="sex" defaultValue="female" required>
            <option value="female">Женский</option>
            <option value="male">Мужской</option>
          </select>
        </label>
        <label>
          Возраст
          <input name="age" type="number" min={14} max={100} defaultValue={30} required />
        </label>
        <label>
          Рост, см
          <input name="heightCm" type="number" min={100} max={250} defaultValue={165} required />
        </label>
        <label>
          Текущий вес, кг
          <input name="weightKg" type="number" step="0.1" min={30} max={300} defaultValue={75} required />
        </label>
        <label>
          Целевой вес, кг
          <input name="targetWeightKg" type="number" step="0.1" min={30} max={300} defaultValue={65} required />
        </label>
        <label>
          Желаемый темп, кг/неделю
          <input name="weeklyRateKg" type="number" step="0.05" min={0.1} max={2} defaultValue={0.5} required />
        </label>
        <label>
          Уровень активности
          <select name="activityLevel" defaultValue="light" required>
            {Object.entries(ACTIVITY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Считаю...' : 'Рассчитать'}
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {result && (
        <div className="result">
          <dl>
            <dt>BMR</dt>
            <dd>{Math.round(result.bmr)} ккал</dd>
            <dt>TDEE</dt>
            <dd>{Math.round(result.tdee)} ккал</dd>
            <dt>Целевая калорийность</dt>
            <dd>{Math.round(result.calories)} ккал</dd>
            <dt>Белки</dt>
            <dd>{Math.round(result.proteinG)} г</dd>
            <dt>Жиры</dt>
            <dd>{Math.round(result.fatG)} г</dd>
            <dt>Углеводы</dt>
            <dd>{Math.round(result.carbsG)} г</dd>
            <dt>Применённый темп</dt>
            <dd>{result.appliedWeeklyRateKg.toFixed(2)} кг/нед</dd>
          </dl>
          {result.wasRateClamped && (
            <p className="warning">
              Желаемый темп был скорректирован до безопасного диапазона (0.5–1% массы тела в неделю).
            </p>
          )}

          <div className="plan-controls">
            <p className="field-title">Аллергии и ограничения</p>
            <div className="checkbox-row">
              {(Object.entries(ALLERGEN_LABELS) as [AllergenTag, string][]).map(([tag, label]) => (
                <label key={tag} className="checkbox">
                  <input type="checkbox" checked={allergies.includes(tag)} onChange={() => toggleAllergy(tag)} />
                  {label}
                </label>
              ))}
              <label className="checkbox">
                <input type="checkbox" checked={vegetarian} onChange={(e) => setVegetarian(e.target.checked)} />
                Вегетарианство
              </label>
            </div>
            <button type="button" onClick={handleGeneratePlan} disabled={isGeneratingPlan}>
              {isGeneratingPlan ? 'Генерирую...' : 'Сгенерировать план на неделю'}
            </button>
          </div>
        </div>
      )}

      {planError && <p className="error">{planError}</p>}

      {plan && (
        <div className="result">
          <h2>План питания на неделю</h2>
          {plan.week.days.map((day) => (
            <div key={day.dayOfWeek} className="plan-day">
              <h3>{DAY_LABELS[day.dayOfWeek]}</h3>
              <ul>
                {day.meals.map((meal) => (
                  <li key={meal.slot}>
                    <strong>{SLOT_LABELS[meal.slot]}:</strong> {RECIPES_BY_ID.get(meal.recipeId)?.name}
                    {meal.servings !== 1 && ` (×${meal.servings})`}
                  </li>
                ))}
              </ul>
              <p className="day-totals">
                {Math.round(day.totals.kcal)} ккал · Б {Math.round(day.totals.proteinG)} г · Ж{' '}
                {Math.round(day.totals.fatG)} г · У {Math.round(day.totals.carbsG)} г
              </p>
            </div>
          ))}

          <h2>Список покупок</h2>
          {plan.shoppingList.categories.map((category) => (
            <div key={category.category} className="shopping-category">
              <h3>{category.label}</h3>
              <ul>
                {category.items.map((item) => (
                  <li key={item.productId}>
                    {item.name} — {formatGrams(item.grams)}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
