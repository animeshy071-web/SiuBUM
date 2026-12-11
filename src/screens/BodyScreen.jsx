import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Footprints, Moon, Flame, Scale, Play, Square } from 'lucide-react';
import { storage } from '../services/storage';
import { getGoals, dateKey } from '../services/goals';
import { loadHistory } from '../services/foodLog';
import { getStepLog } from '../hooks/useStepCounter';

const pageVariants = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, y: -20, transition: { duration: 0.3, ease: 'easeIn' } },
};

function Card({ children, className = '', theme }) {
  return (
    <div className={`rounded-[2rem] p-5 border mb-4 ${className}`}
      style={{ background: theme.surface, borderColor: `${theme.textPrimary}12` }}>
      {children}
    </div>
  );
}

function Label({ icon: Icon, children, theme, color }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <Icon size={16} style={{ color }} />
      <span className="text-[10px] uppercase tracking-[0.25em]" style={{ color: theme.textSecondary }}>{children}</span>
    </div>
  );
}

// Tiny dependency-free line chart for weight/waist.
function Sparkline({ points, color, theme }) {
  if (points.length < 2) {
    return <p className="text-xs" style={{ color: theme.textSecondary }}>Graph ke liye kam se kam 2 entries chahiye.</p>;
  }
  const W = 300, H = 80, P = 6;
  const min = Math.min(...points), max = Math.max(...points);
  const span = max - min || 1;
  const xy = points.map((v, i) => [
    P + (i * (W - 2 * P)) / (points.length - 1),
    H - P - ((v - min) / span) * (H - 2 * P),
  ]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-20">
      <polyline points={xy.map((p) => p.join(',')).join(' ')} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      {xy.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === xy.length - 1 ? 3.5 : 2} fill={color} />)}
    </svg>
  );
}

const streak = (check) => {
  let n = 0;
  const d = new Date();
  if (!check(dateKey(d))) d.setDate(d.getDate() - 1); // today not done yet doesn't break it
  while (check(dateKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
};

export default function BodyScreen({ theme, accent, stepCounter }) {
  const goals = getGoals();
  const sk = dateKey();
  const { steps, active, supported, native, error, start, stop, addManual } = stepCounter;

  // ── Sleep (kept in the shared habits store) ─────────────────────────
  const [allHabits, setAllHabits] = useState(() => storage.getObject('siuRoutineHabits', {}));
  useEffect(() => { storage.setObject('siuRoutineHabits', allHabits); }, [allHabits]);
  const sleep = allHabits[sk]?.sleep || 0;
  const changeSleep = (delta) =>
    setAllHabits((prev) => {
      const cur = prev[sk] || {};
      return { ...prev, [sk]: { ...cur, sleep: Math.max(0, (cur.sleep || 0) + delta) } };
    });

  // ── Weight / waist log ─────────────────────────────────────────────
  const [bodyLog, setBodyLog] = useState(() => storage.getObject('siuBodyLog', []));
  useEffect(() => { storage.setObject('siuBodyLog', bodyLog); }, [bodyLog]);
  const todayEntry = bodyLog.find((e) => e.date === sk);
  const [weight, setWeight] = useState(todayEntry?.weight ?? '');
  const [waist, setWaist] = useState(todayEntry?.waist ?? '');

  const saveBody = () => {
    const w = parseFloat(weight), wa = parseFloat(waist);
    if (!w && !wa) return;
    setBodyLog((prev) => {
      const rest = prev.filter((e) => e.date !== sk);
      return [...rest, { date: sk, weight: w || null, waist: wa || null }].sort((a, b) => a.date.localeCompare(b.date));
    });
  };

  const weights = bodyLog.filter((e) => e.weight).map((e) => e.weight).slice(-12);
  const waists = bodyLog.filter((e) => e.waist).map((e) => e.waist).slice(-12);
  const delta = (arr) => (arr.length > 1 ? Math.round((arr[arr.length - 1] - arr[0]) * 10) / 10 : null);

  // ── Streaks & weekly averages ──────────────────────────────────────
  const stats = useMemo(() => {
    const food = loadHistory();
    const stepLog = getStepLog();
    const done = storage.getObject('siuWorkoutDone', {});
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - i); return dateKey(d);
    });
    const logged = last7.filter((k) => food[k]?.kcal > 0);
    return {
      workout: streak((k) => !!done[k]),
      protein: streak((k) => (food[k]?.protein || 0) >= goals.protein),
      // today is still in progress, so only finished days count for the limit streak
      calories: streak((k) => k !== sk && food[k]?.kcal > 0 && food[k].kcal <= goals.calories),
      steps: streak((k) => (stepLog[k] || 0) >= goals.steps),
      avgKcal: logged.length ? Math.round(logged.reduce((a, k) => a + food[k].kcal, 0) / logged.length) : null,
      avgProtein: logged.length ? Math.round(logged.reduce((a, k) => a + food[k].protein, 0) / logged.length) : null,
    };
    // steps in deps so the steps streak refreshes as you walk
  }, [goals.protein, goals.calories, goals.steps, steps, sk]); // eslint-disable-line react-hooks/exhaustive-deps

  const stepPct = Math.min((steps / goals.steps) * 100, 100);
  const field = { background: `${theme.background}80`, borderColor: `${theme.textPrimary}18`, color: theme.textPrimary };

  return (
    <motion.div key="body-screen" variants={pageVariants} initial="initial" animate="animate" exit="exit"
      className="min-h-screen p-6 pt-20 pb-28 max-w-5xl mx-auto">
      <div className="mb-6">
        <p className="text-[10px] uppercase tracking-[0.35em] mb-1" style={{ color: theme.textSecondary }}>Track the cut</p>
        <h2 className="text-5xl uppercase leading-none" style={{ color: theme.textPrimary }}>Body</h2>
      </div>

      {/* ── Steps ── */}
      <Card theme={theme}>
        <Label icon={Footprints} theme={theme} color="#4ade80">Steps</Label>
        <div className="flex items-end justify-between mb-3">
          <p className="text-6xl leading-none" style={{ color: theme.textPrimary }}>
            {steps.toLocaleString('en-IN')}
            <span className="text-sm ml-2" style={{ color: theme.textSecondary }}>/ {goals.steps.toLocaleString('en-IN')}</span>
          </p>
          {active && (
            <span className="flex items-center gap-2 text-[10px] uppercase tracking-widest" style={{ color: accent }}>
              <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: accent }} /> Live
            </span>
          )}
        </div>
        <div className="w-full h-1.5 mb-4 overflow-hidden" style={{ background: `${theme.textPrimary}12` }}>
          <motion.div animate={{ width: `${stepPct}%` }} className="h-full" style={{ background: stepPct >= 100 ? accent : '#4ade80' }} />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button onClick={active ? stop : start} disabled={!supported}
            className="col-span-3 py-3 rounded-2xl font-bold uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-40"
            style={active ? { border: `1px solid ${accent}`, color: accent } : { background: accent, color: theme.background }}>
            {active ? <><Square size={13} /> Tracking band karo</> : <><Play size={13} /> Phone se count karo</>}
          </button>
          {[-500, 500, 1000].map((n) => (
            <button key={n} onClick={() => addManual(n)}
              className="py-2 rounded-xl border text-xs font-semibold active:scale-95"
              style={{ borderColor: `${theme.textPrimary}15`, color: n < 0 ? theme.textSecondary : theme.textPrimary }}>
              {n > 0 ? `+${n}` : n}
            </button>
          ))}
        </div>
        {error && <p className="text-xs mt-3" style={{ color: '#fbbf24' }}>{error}</p>}
        <p className="text-[10px] mt-3 leading-relaxed" style={{ color: theme.textSecondary }}>
          {native
            ? 'Phone ka step sensor din bhar ginta hai, app band ho tab bhi. Ek baar "Phone se count karo" dabao aur permission allow karo.'
            : 'Browser me count tabhi hota hai jab app khula ho aur screen on ho. Pura din count ke liye Android app install karo.'}
        </p>
      </Card>

      {/* ── Weight & waist ── */}
      <Card theme={theme}>
        <Label icon={Scale} theme={theme} color={accent}>Weight & waist (hafte me 1-2 baar)</Label>
        <div className="grid grid-cols-3 gap-2 mb-4">
          <input type="number" inputMode="decimal" placeholder="kg" value={weight} onChange={(e) => setWeight(e.target.value)}
            className="p-3 rounded-xl border outline-none text-sm" style={field} />
          <input type="number" inputMode="decimal" placeholder="waist cm" value={waist} onChange={(e) => setWaist(e.target.value)}
            className="p-3 rounded-xl border outline-none text-sm" style={field} />
          <button onClick={saveBody} className="rounded-xl font-bold uppercase text-xs"
            style={{ background: accent, color: theme.background }}>{todayEntry ? 'Update' : 'Save'}</button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-widest mb-1" style={{ color: theme.textSecondary }}>
              Weight {delta(weights) !== null && <b style={{ color: delta(weights) <= 0 ? accent : '#f87171' }}>{delta(weights) > 0 ? '+' : ''}{delta(weights)} kg</b>}
            </p>
            <Sparkline points={weights} color={accent} theme={theme} />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest mb-1" style={{ color: theme.textSecondary }}>
              Waist {delta(waists) !== null && <b style={{ color: delta(waists) <= 0 ? accent : '#f87171' }}>{delta(waists) > 0 ? '+' : ''}{delta(waists)} cm</b>}
            </p>
            <Sparkline points={waists} color="#38bdf8" theme={theme} />
          </div>
        </div>
      </Card>

      {/* ── Sleep ── */}
      <Card theme={theme}>
        <Label icon={Moon} theme={theme} color="#a78bfa">Sleep</Label>
        <div className="flex items-center gap-3">
          <button onClick={() => changeSleep(-0.5)} className="w-9 h-9 rounded-lg border font-bold"
            style={{ borderColor: `${theme.textPrimary}12`, color: theme.textSecondary }}>−</button>
          <p className="flex-1 text-center text-3xl" style={{ color: sleep >= goals.sleep ? accent : theme.textPrimary }}>
            {sleep} <span className="text-sm" style={{ color: theme.textSecondary }}>/ {goals.sleep} hrs</span>
          </p>
          <button onClick={() => changeSleep(0.5)} className="w-9 h-9 rounded-lg border font-bold"
            style={{ borderColor: `${accent}30`, color: accent }}>+</button>
        </div>
      </Card>

      {/* ── Streaks ── */}
      <Card theme={theme}>
        <Label icon={Flame} theme={theme} color={accent}>Streaks</Label>
        <div className="grid grid-cols-4 gap-2 mb-4">
          {[
            ['Workout', stats.workout], ['Protein', stats.protein],
            ['Cal limit', stats.calories], ['Steps', stats.steps],
          ].map(([label, n]) => (
            <div key={label} className="text-center rounded-xl p-3" style={{ background: `${theme.background}80` }}>
              <p className="text-3xl leading-none" style={{ color: n > 0 ? accent : theme.textSecondary }}>{n}</p>
              <p className="text-[8px] uppercase tracking-widest mt-1" style={{ color: theme.textSecondary }}>{label}</p>
            </div>
          ))}
        </div>
        <p className="text-xs" style={{ color: theme.textSecondary }}>
          {stats.avgKcal !== null
            ? <>Pichle 7 din ka average: <b style={{ color: theme.textPrimary }}>{stats.avgKcal} kcal</b>, <b style={{ color: theme.textPrimary }}>{stats.avgProtein}g protein</b></>
            : 'Khana log karna shuru karo, yaha weekly average dikhega.'}
        </p>
      </Card>
    </motion.div>
  );
}
