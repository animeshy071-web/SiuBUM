import React, { useState } from 'react';
import { Dumbbell, Home, Play, ChevronDown, ChevronUp, ShieldAlert, Check } from 'lucide-react';
import { storage } from '../services/storage';
import { dateKey } from '../services/goals';
import { PLAN_DAYS, PLAN_HEALTH_NOTE, PLAN_RULES, DAY_ORDER, DAY_SHORT } from '../data/pplPlan';

const KEY = 'siuWarmupDone';

export default function PlanCard({ theme, accent, onStartPlan }) {
  const today = new Date().getDay();
  const [day, setDay] = useState(today);
  const [showNote, setShowNote] = useState(false);
  const [showList, setShowList] = useState(false);
  const [done, setDone] = useState(() => storage.getObject(KEY, {})[dateKey()] || []);

  const plan = PLAN_DAYS[day];
  const isToday = day === today;

  const toggle = (id) => {
    const next = done.includes(id) ? done.filter(x => x !== id) : [...done, id];
    setDone(next);
    const all = storage.getObject(KEY, {});
    // keep only the last 14 days
    const keep = Object.fromEntries(Object.entries({ ...all, [dateKey()]: next }).sort().slice(-14));
    storage.setObject(KEY, keep);
  };

  const Check_ = ({ id, label }) => {
    const on = done.includes(`${plan.key}:${id}`);
    return (
      <button
        onClick={() => toggle(`${plan.key}:${id}`)}
        className="flex items-start gap-3 w-full text-left py-1.5"
        style={{ opacity: on ? 0.55 : 1 }}
      >
        <span
          className="mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 border"
          style={{ background: on ? accent : 'transparent', borderColor: on ? accent : `${theme.textPrimary}30`, color: theme.background }}
        >
          {on && <Check size={12} strokeWidth={3} />}
        </span>
        <span className="text-sm leading-snug" style={{ color: theme.textPrimary, textDecoration: on ? 'line-through' : 'none' }}>{label}</span>
      </button>
    );
  };

  const label = (txt, Icon) => (
    <div className="flex items-center gap-2 mt-4 mb-1">
      <Icon size={14} style={{ color: accent }} />
      <span className="text-[10px] font-semibold uppercase tracking-[0.25em]" style={{ color: theme.textSecondary }}>{txt}</span>
    </div>
  );

  return (
    <div className="rounded-[2rem] p-5 border mb-4" style={{ background: theme.surface, borderColor: `${accent}40` }}>
      <div className="flex items-center gap-2 mb-3">
        <Dumbbell size={16} style={{ color: accent }} />
        <span className="text-[10px] font-semibold uppercase tracking-[0.25em]" style={{ color: theme.textSecondary }}>
          {isToday ? "Today's plan" : `${DAY_SHORT[day]} plan`}
        </span>
      </div>

      <div className="flex gap-1.5 mb-4 overflow-x-auto">
        {DAY_ORDER.map(d => (
          <button
            key={d}
            onClick={() => setDay(d)}
            className="px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest shrink-0"
            style={{
              background: d === day ? accent : `${theme.textPrimary}10`,
              color: d === day ? theme.background : theme.textSecondary,
              outline: d === today && d !== day ? `1px solid ${accent}60` : 'none',
            }}
          >
            {DAY_SHORT[d]}
          </button>
        ))}
      </div>

      <h3 className="text-2xl font-semibold italic uppercase leading-none" style={{ color: theme.textPrimary }}>{plan.title}</h3>
      <p className="text-xs mt-1" style={{ color: theme.textSecondary }}>{plan.emphasis}</p>

      {plan.rest ? (
        <p className="text-sm mt-4" style={{ color: theme.textSecondary }}>{plan.note}</p>
      ) : (
        <>
          {label('At home · 4–5 min', Home)}
          {plan.homeWarmup.map((t, i) => <Check_ key={`h${i}`} id={`h${i}`} label={t} />)}
          {label('At the gym · ~5 min', Dumbbell)}
          {plan.gymWarmup.map((t, i) => <Check_ key={`g${i}`} id={`g${i}`} label={t} />)}

          <button
            onClick={() => setShowList(s => !s)}
            className="flex items-center gap-1.5 mt-4 text-[10px] font-semibold uppercase tracking-widest"
            style={{ color: theme.textSecondary }}
          >
            {showList ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            {plan.exercises.length} exercises
          </button>
          {showList && (
            <div className="mt-2 flex flex-col gap-1.5">
              {plan.exercises.map(e => (
                <div key={e.name} className="flex justify-between gap-3 text-sm" style={{ color: theme.textPrimary }}>
                  <span>{e.name}</span>
                  <span className="font-mono text-xs shrink-0" style={{ color: theme.textSecondary }}>
                    {parseInt(e.sets, 10)}×{e.repRange}{e.note && !/sets/.test(e.note) ? ` ${e.note}` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={() => onStartPlan(plan.exercises)}
            className="w-full mt-5 py-4 rounded-2xl font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-2 active:scale-95 transition-all"
            style={{ background: accent, color: theme.background }}
          >
            <Play size={14} /> Start {plan.title}
          </button>
        </>
      )}

      <button
        onClick={() => setShowNote(s => !s)}
        className="flex items-center gap-1.5 mt-4 text-[10px] font-semibold uppercase tracking-widest"
        style={{ color: '#fbbf24' }}
      >
        <ShieldAlert size={12} /> Health note &amp; rules
        {showNote ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
      </button>
      {showNote && (
        <div className="mt-2 text-xs leading-relaxed" style={{ color: theme.textSecondary }}>
          <p className="mb-2">{PLAN_HEALTH_NOTE}</p>
          <ul className="list-disc pl-4 flex flex-col gap-1">
            {PLAN_RULES.map(r => <li key={r}>{r}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
