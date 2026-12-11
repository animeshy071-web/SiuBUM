import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Droplets, X, Plus, Wand2 } from 'lucide-react';
import { useNutrition } from '../hooks/useNutrition';
import { parseFoodText } from '../services/foodParse';

const pageVariants = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, y: -20, transition: { duration: 0.3, ease: 'easeIn' } },
};

function Card({ children, className = '', theme }) {
  return (
    <div
      className={`rounded-[2rem] p-5 border mb-4 ${className}`}
      style={{ background: theme.surface, borderColor: `${theme.textPrimary}12` }}
    >
      {children}
    </div>
  );
}

function Meter({ label, value, goal, unit, pct, theme, accent }) {
  const over = value > goal;
  return (
    <div className="flex-1">
      <p className="text-[10px] uppercase tracking-[0.25em] mb-1" style={{ color: theme.textSecondary }}>{label}</p>
      <p className="text-5xl leading-none" style={{ color: theme.textPrimary }}>
        {value}
        <span className="text-sm font-normal ml-1" style={{ color: theme.textSecondary }}>/ {goal}{unit}</span>
      </p>
      <div className="w-full h-1.5 mt-3 overflow-hidden" style={{ background: `${theme.textPrimary}12` }}>
        <motion.div
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="h-full"
          style={{ background: over && unit === ' kcal' ? '#f87171' : accent }}
        />
      </div>
    </div>
  );
}

export default function NutritionScreen({ theme, accent }) {
  const {
    entries, addFood, addCustom, removeEntry, resetLog,
    updateWater, waterVal, waterPct,
    proteinTotal, kcalTotal, proteinPct, kcalPct,
    habitGoals, FOODS_DB,
  } = useNutrition();

  const [text, setText] = useState('');
  const [preview, setPreview] = useState(null);
  const [showCustom, setShowCustom] = useState(false);
  const [custom, setCustom] = useState({ name: '', kcal: '', protein: '' });

  const field = {
    background: `${theme.background}80`,
    borderColor: `${theme.textPrimary}18`,
    color: theme.textPrimary,
  };

  const understand = () => {
    if (!text.trim()) return;
    setPreview(parseFoodText(text));
  };

  const confirmPreview = () => {
    preview.items.forEach((it) => addFood(it.foodId, it.qty));
    setPreview(null);
    setText('');
  };

  const dropPreviewItem = (i) =>
    setPreview((p) => ({ ...p, items: p.items.filter((_, idx) => idx !== i) }));

  const previewTotals = preview
    ? preview.items.reduce((a, it) => ({ kcal: a.kcal + it.kcal, protein: a.protein + it.protein }), { kcal: 0, protein: 0 })
    : null;

  const submitCustom = () => {
    if (!custom.kcal && !custom.protein) return;
    addCustom(custom);
    setCustom({ name: '', kcal: '', protein: '' });
    setShowCustom(false);
  };

  const quick = FOODS_DB.slice(0, 14);
  const leftKcal = habitGoals.calories - kcalTotal;

  return (
    <motion.div
      key="nutrition-screen"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="min-h-screen p-6 pt-20 pb-28 max-w-5xl mx-auto"
    >
      <div className="mb-6">
        <p className="text-[10px] uppercase tracking-[0.35em] mb-1" style={{ color: theme.textSecondary }}>Fuel Up</p>
        <h2 className="text-5xl uppercase leading-none" style={{ color: theme.textPrimary }}>Nutrition</h2>
      </div>

      {/* ── Meters ── */}
      <Card theme={theme}>
        <div className="flex gap-6">
          <Meter label="Calories" value={kcalTotal} goal={habitGoals.calories} unit=" kcal" pct={kcalPct} theme={theme} accent={accent} />
          <Meter label="Protein" value={proteinTotal} goal={habitGoals.protein} unit="g" pct={proteinPct} theme={theme} accent={accent} />
        </div>
        <p className="text-xs mt-4" style={{ color: leftKcal < 0 ? '#f87171' : theme.textSecondary }}>
          {leftKcal >= 0 ? `${leftKcal} kcal bache hain aaj ke liye` : `${Math.abs(leftKcal)} kcal limit se upar`}
        </p>
      </Card>

      {/* ── Type what you ate ── */}
      <Card theme={theme}>
        <p className="text-[10px] uppercase tracking-[0.25em] mb-3" style={{ color: theme.textSecondary }}>
          Kya khaya? Seedha likh do
        </p>
        <textarea
          value={text}
          onChange={(e) => { setText(e.target.value); setPreview(null); }}
          rows={2}
          placeholder="4 egg, 3 roti, 1 katori dal, 50g soya, 200g dahi"
          className="w-full p-4 rounded-2xl border outline-none text-sm resize-none mb-3"
          style={field}
        />
        <button
          onClick={understand}
          disabled={!text.trim()}
          className="w-full py-3 rounded-2xl font-bold uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-40"
          style={{ background: accent, color: theme.background }}
        >
          <Wand2 size={14} /> Samjho
        </button>

        {preview && (
          <div className="mt-4 pt-4 border-t" style={{ borderColor: `${theme.textPrimary}10` }}>
            {preview.items.length > 0 ? (
              <>
                <div className="space-y-2 mb-3">
                  {preview.items.map((it, i) => (
                    <div key={i} className="flex items-center justify-between text-sm rounded-xl px-3 py-2"
                      style={{ background: `${theme.background}60`, color: theme.textPrimary }}>
                      <span>{it.name}</span>
                      <span className="flex items-center gap-3">
                        <span style={{ color: theme.textSecondary }}>{it.kcal} kcal · {it.protein}g</span>
                        <button onClick={() => dropPreviewItem(i)} style={{ color: theme.textSecondary }}>
                          <X size={14} />
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-xs mb-3" style={{ color: theme.textSecondary }}>
                  Total: <b style={{ color: accent }}>{Math.round(previewTotals.kcal)} kcal</b> ·{' '}
                  <b style={{ color: accent }}>{Math.round(previewTotals.protein * 10) / 10}g protein</b>
                </p>
                <button onClick={confirmPreview}
                  className="w-full py-3 rounded-2xl border font-bold uppercase tracking-[0.2em] text-xs transition-all active:scale-95"
                  style={{ borderColor: accent, color: accent }}>
                  Log me add karo
                </button>
              </>
            ) : (
              <p className="text-sm" style={{ color: theme.textSecondary }}>Kuch samajh nahi aaya, neeche list se chuno ya manual add karo.</p>
            )}
            {preview.unknown.length > 0 && (
              <p className="text-xs mt-3" style={{ color: '#fbbf24' }}>
                Nahi samjha: {preview.unknown.join(', ')}. Isko manual add kar sakte ho.
              </p>
            )}
          </div>
        )}
      </Card>

      {/* ── Quick add ── */}
      <Card theme={theme}>
        <p className="text-[10px] uppercase tracking-[0.25em] mb-3" style={{ color: theme.textSecondary }}>Quick add (1 tap = 1 serving)</p>
        <div className="flex flex-wrap gap-2">
          {quick.map((f) => (
            <button key={f.id} onClick={() => addFood(f.id)}
              className="px-3 py-2 rounded-full border text-xs font-medium transition-all active:scale-95"
              style={{ borderColor: `${theme.textPrimary}18`, color: theme.textPrimary, background: `${theme.textPrimary}05` }}>
              {f.name} <span style={{ color: accent }}>{f.kcal}</span>
            </button>
          ))}
          <button onClick={() => setShowCustom((s) => !s)}
            className="px-3 py-2 rounded-full border text-xs font-medium flex items-center gap-1"
            style={{ borderColor: accent, color: accent }}>
            <Plus size={12} /> Manual
          </button>
        </div>

        {showCustom && (
          <div className="mt-4 grid grid-cols-3 gap-2">
            <input placeholder="Naam" value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })}
              className="col-span-3 p-3 rounded-xl border outline-none text-sm" style={field} />
            <input type="number" placeholder="kcal" value={custom.kcal} onChange={(e) => setCustom({ ...custom, kcal: e.target.value })}
              className="p-3 rounded-xl border outline-none text-sm" style={field} />
            <input type="number" placeholder="protein g" value={custom.protein} onChange={(e) => setCustom({ ...custom, protein: e.target.value })}
              className="p-3 rounded-xl border outline-none text-sm" style={field} />
            <button onClick={submitCustom} className="rounded-xl font-bold uppercase text-xs"
              style={{ background: accent, color: theme.background }}>Add</button>
          </div>
        )}
      </Card>

      {/* ── Today's log ── */}
      {entries.length > 0 && (
        <Card theme={theme}>
          <div className="flex items-center justify-between mb-3">
            <p className="text-[10px] uppercase tracking-[0.25em]" style={{ color: theme.textSecondary }}>Aaj ka log</p>
            <button onClick={resetLog} className="text-[9px] uppercase tracking-widest opacity-60 hover:opacity-100"
              style={{ color: theme.textSecondary }}>Reset</button>
          </div>
          <div className="space-y-2">
            {entries.map((e) => (
              <div key={e.uid} className="flex items-center justify-between text-sm py-2 border-b last:border-0"
                style={{ borderColor: `${theme.textPrimary}08`, color: theme.textPrimary }}>
                <span>{e.name}</span>
                <span className="flex items-center gap-3">
                  <span style={{ color: theme.textSecondary }}>{e.kcal} kcal</span>
                  <b style={{ color: accent }}>{e.protein}g</b>
                  <button onClick={() => removeEntry(e.uid)} style={{ color: theme.textSecondary }}><X size={14} /></button>
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ── Water ── */}
      <Card theme={theme}>
        <div className="flex items-center gap-2 mb-4">
          <Droplets size={16} style={{ color: '#38bdf8' }} />
          <span className="text-[10px] uppercase tracking-[0.25em]" style={{ color: theme.textSecondary }}>Water</span>
          <span className="ml-auto text-xs font-semibold" style={{ color: waterPct >= 100 ? accent : theme.textSecondary }}>
            {waterVal} / {habitGoals.water} glass {waterPct >= 100 && '✓'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => updateWater(-1)}
            className="w-9 h-9 rounded-lg border text-sm font-bold active:scale-90"
            style={{ borderColor: `${theme.textPrimary}12`, color: theme.textSecondary }}>−</button>
          <div className="flex-1 h-2 overflow-hidden" style={{ background: `${theme.textPrimary}12` }}>
            <motion.div animate={{ width: `${waterPct}%` }} className="h-full"
              style={{ background: waterPct >= 100 ? accent : '#38bdf8' }} />
          </div>
          <button onClick={() => updateWater(1)}
            className="w-9 h-9 rounded-lg border text-sm font-bold active:scale-90"
            style={{ borderColor: `${accent}30`, color: accent }}>+</button>
        </div>
      </Card>
    </motion.div>
  );
}
