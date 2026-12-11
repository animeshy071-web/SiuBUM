import { storage } from './storage';

export const DEFAULT_GOALS = { water: 8, protein: 100, calories: 1800, steps: 10000, sleep: 7 };

// One-time migration: old builds shipped protein = 150 and had no calorie goal.
export function getGoals() {
  const stored = storage.getObject('siuHabitGoals', null);
  if (!stored) return { ...DEFAULT_GOALS };
  const migrated = storage.getString('siuGoalsV2', null);
  const merged = { ...DEFAULT_GOALS, ...stored };
  if (!migrated) {
    if (stored.protein === 150) merged.protein = DEFAULT_GOALS.protein;
    if (!stored.calories) merged.calories = DEFAULT_GOALS.calories;
    storage.setObject('siuHabitGoals', merged);
    storage.setString('siuGoalsV2', '1');
  }
  return merged;
}

export function saveGoals(goals) {
  storage.setObject('siuHabitGoals', goals);
  storage.setString('siuGoalsV2', '1');
}

export const dateKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
