import FOODS_DB from '../data/foods.json';

// Turns plain text like "4 egg, 2 roti, 1 katori dal aur 50g soya" into log entries.
// Runs fully offline against src/data/foods.json — no API, no key.

// Longer / more specific aliases first so "peanut butter" wins over "peanut".
const ALIASES = [
  ['peanut butter', 'pb'],
  ['chana masala', 'rajma'],
  ['boiled egg', 'egg'],
  ['egg bhurji', 'egg-bhurji'],
  ['scrambled egg', 'egg-bhurji'],
  ['fox nut', 'makhana'],
  ['bhurji', 'egg-bhurji'],
  ['omelette', 'egg-bhurji'],
  ['omelet', 'egg-bhurji'],
  ['paratha', 'paratha'],
  ['parantha', 'paratha'],
  ['soya', 'soy'],
  ['soy', 'soy'],
  ['nutrela', 'soy'],
  ['paneer', 'paneer'],
  ['dahi', 'curd'],
  ['curd', 'curd'],
  ['raita', 'curd'],
  ['yogurt', 'curd'],
  ['yoghurt', 'curd'],
  ['doodh', 'milk'],
  ['dudh', 'milk'],
  ['milk', 'milk'],
  ['daal', 'dal'],
  ['dal', 'dal'],
  ['rajma', 'rajma'],
  ['chole', 'rajma'],
  ['chhole', 'rajma'],
  ['chickpeas', 'chana'],
  ['chana', 'chana'],
  ['sprouts', 'sprouts'],
  ['sprout', 'sprouts'],
  ['chicken', 'chicken'],
  ['roti', 'roti'],
  ['chapati', 'roti'],
  ['chapatti', 'roti'],
  ['phulka', 'roti'],
  ['rice', 'rice'],
  ['chawal', 'rice'],
  ['poha', 'poha'],
  ['oats', 'oats'],
  ['bread', 'bread'],
  ['toast', 'bread'],
  ['banana', 'banana'],
  ['kela', 'banana'],
  ['apple', 'apple'],
  ['seb', 'apple'],
  ['vegetables', 'sabzi'],
  ['veggies', 'sabzi'],
  ['sabzi', 'sabzi'],
  ['sabji', 'sabzi'],
  ['subzi', 'sabzi'],
  ['salad', 'salad'],
  ['peanuts', 'peanuts'],
  ['peanut', 'peanuts'],
  ['moongfali', 'peanuts'],
  ['badam', 'almonds'],
  ['almonds', 'almonds'],
  ['almond', 'almonds'],
  ['makhana', 'makhana'],
  ['ghee', 'ghee'],
  ['oil', 'oil'],
  ['tel', 'oil'],
  ['eggs', 'egg'],
  ['egg', 'egg'],
  ['anda', 'egg'],
  ['ande', 'egg'],
];

// grams (or ml) that one "serving" in foods.json stands for, so "100g paneer" scales correctly.
const BASE_GRAMS = { paneer: 100, soy: 50, curd: 200, peanuts: 30, chicken: 100, chana: 100, oats: 40, makhana: 30, milk: 250 };

const NUMBER_WORDS = {
  half: 0.5, aadha: 0.5, adha: 0.5, ek: 1, one: 1, do: 2, two: 2, teen: 3, three: 3,
  char: 4, chaar: 4, four: 4, paanch: 5, panch: 5, five: 5, chhe: 6, six: 6,
};

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function findFood(chunk) {
  for (const [alias, id] of ALIASES) {
    if (new RegExp(`(^|[^a-z])${escapeRe(alias)}([^a-z]|$)`).test(chunk)) {
      return { alias, id };
    }
  }
  return null;
}

function findQuantity(chunk, foodId) {
  // "100g" / "250 ml" / "1.5kg"
  const unitMatch = chunk.match(/(\d+(?:\.\d+)?)\s*(kg|g|gm|gram|grams|ml|l)\b/);
  if (unitMatch && BASE_GRAMS[foodId]) {
    let amount = parseFloat(unitMatch[1]);
    const unit = unitMatch[2];
    if (unit === 'kg' || unit === 'l') amount *= 1000;
    return amount / BASE_GRAMS[foodId];
  }
  // "x2" / "×2"
  const times = chunk.match(/[x×]\s*(\d+(?:\.\d+)?)/);
  if (times) return parseFloat(times[1]);
  // leading or standalone number: "4 egg", "2.5 roti", "1 katori dal"
  const num = chunk.match(/(\d+(?:\.\d+)?)/);
  if (num) return parseFloat(num[1]);
  // number words: "do roti", "half katori"
  for (const word of chunk.split(/[^a-z]+/)) {
    if (word in NUMBER_WORDS) return NUMBER_WORDS[word];
  }
  return 1;
}

export function parseFoodText(text) {
  const chunks = String(text || '')
    .toLowerCase()
    .split(/,|;|\n|\+|&|\baur\b|\band\b|\bwith\b|\bplus\b/)
    .map((c) => c.trim())
    .filter(Boolean);

  const items = [];
  const unknown = [];

  for (const chunk of chunks) {
    const hit = findFood(chunk);
    if (!hit) {
      unknown.push(chunk);
      continue;
    }
    const food = FOODS_DB.find((f) => f.id === hit.id);
    let qty = findQuantity(chunk, hit.id);
    // "4 egg bhurji" means 4 eggs, one bhurji serving is 2 eggs
    if (hit.id === 'egg-bhurji' && /\b(egg|eggs|anda|ande)\b/.test(chunk)) qty = qty / 2;
    qty = Math.max(0.25, Math.round(qty * 100) / 100);

    items.push({
      foodId: hit.id,
      qty,
      name: qty === 1 ? food.name : `${food.name} ×${qty}`,
      kcal: Math.round(food.kcal * qty),
      protein: Math.round(food.protein * qty * 10) / 10,
    });
  }

  return { items, unknown };
}
