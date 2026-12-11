import { useState, useEffect, useMemo } from 'react';
import { storage } from '../services/storage';
import { getGoals, dateKey } from '../services/goals';
import { loadTodayEntries, saveTodayEntries, totalsOf, loadHistory } from '../services/foodLog';
import FOODS_DB from '../data/foods.json';

let uid = 0;
const makeEntry = (data) => ({ uid: `${Date.now()}-${uid++}`, ...data });

export function useNutrition() {
  const [entries, setEntries] = useState(() => loadTodayEntries());
  const [allHabits, setAllHabits] = useState(() => storage.getObject('siuRoutineHabits', {}));
  const habitGoals = getGoals();
  const sk = dateKey();
  const habits = allHabits[sk] || { water: 0, protein: 0, steps: 0, sleep: 0 };

  useEffect(() => { saveTodayEntries(entries); }, [entries]);
  useEffect(() => { storage.setObject('siuRoutineHabits', allHabits); }, [allHabits]);

  const totals = useMemo(() => totalsOf(entries), [entries]);

  const addFood = (foodId, qty = 1) => {
    const food = FOODS_DB.find((f) => f.id === foodId);
    if (!food) return;
    setEntries((prev) => [
      ...prev,
      makeEntry({
        name: qty === 1 ? food.name : `${food.name} ×${qty}`,
        protein: Math.round(food.protein * qty * 10) / 10,
        kcal: Math.round(food.kcal * qty),
      }),
    ]);
  };

  const addCustom = ({ name, protein, kcal, source = 'manual' }) => {
    setEntries((prev) => [
      ...prev,
      makeEntry({
        name: name || 'Custom food',
        protein: Math.max(0, Number(protein) || 0),
        kcal: Math.max(0, Number(kcal) || 0),
        source,
      }),
    ]);
  };

  const removeEntry = (entryUid) => setEntries((prev) => prev.filter((e) => e.uid !== entryUid));
  const resetLog = () => setEntries([]);

  const updateWater = (delta) => {
    setAllHabits((prev) => {
      const current = prev[sk] || { water: 0, protein: 0, steps: 0, sleep: 0 };
      const newVal = Math.max(0, (current.water || 0) + delta);
      return { ...prev, [sk]: { ...current, water: newVal } };
    });
  };

  const waterVal = habits.water || 0;
  const pct = (v, goal) => Math.min((v / goal) * 100, 100);

  return {
    entries,
    addFood,
    addCustom,
    removeEntry,
    resetLog,
    updateWater,
    waterVal,
    waterPct: pct(waterVal, habitGoals.water),
    proteinTotal: Math.round(totals.protein),
    kcalTotal: Math.round(totals.kcal),
    proteinPct: pct(totals.protein, habitGoals.protein),
    kcalPct: pct(totals.kcal, habitGoals.calories),
    history: loadHistory(),
    habitGoals,
    FOODS_DB,
  };
}
