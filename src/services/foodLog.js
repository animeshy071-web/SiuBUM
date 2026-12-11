import { storage } from './storage';
import { dateKey } from './goals';

// Food log is stored per day: { date: 'YYYY-MM-DD', entries: [...] }
// History keeps one { kcal, protein } summary per day for the trend views.

export function loadTodayEntries() {
  const log = storage.getObject('siuFoodLog', null);
  if (log && log.date === dateKey() && Array.isArray(log.entries)) return log.entries;
  return [];
}

export function totalsOf(entries) {
  return entries.reduce(
    (acc, e) => ({ kcal: acc.kcal + (e.kcal || 0), protein: acc.protein + (e.protein || 0) }),
    { kcal: 0, protein: 0 }
  );
}

export function saveTodayEntries(entries) {
  const today = dateKey();
  storage.setObject('siuFoodLog', { date: today, entries });
  const t = totalsOf(entries);
  const history = storage.getObject('siuFoodHistory', {});
  history[today] = { kcal: Math.round(t.kcal), protein: Math.round(t.protein) };
  storage.setObject('siuFoodHistory', history);
  // Legacy keys other screens still read
  storage.setString('siuProteinTotal', String(Math.round(t.protein)));
  storage.setString('siuCalTotal', String(Math.round(t.kcal)));
}

export function loadHistory() {
  return storage.getObject('siuFoodHistory', {});
}
