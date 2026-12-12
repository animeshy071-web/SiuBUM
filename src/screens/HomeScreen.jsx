import React from 'react';
import { motion } from 'framer-motion';
import { Dumbbell, Beef, CheckCircle2, GraduationCap, Footprints } from 'lucide-react';

const pageVariants = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, y: -20, transition: { duration: 0.3, ease: 'easeIn' } },
};

import PlanCard from '../components/PlanCard';
import { storage } from '../services/storage';
import { getGoals } from '../services/goals';
import { loadTodayEntries, totalsOf } from '../services/foodLog';
import { getTodaySteps } from '../hooks/useStepCounter';

const lsGet = (key, fallback = null) => storage.getObject(key, fallback);

const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function Card({ children, onClick, className = '', theme }) {
  return (
    <div
      onClick={onClick}
      className={`rounded-[2rem] p-5 border mb-4 ${onClick ? 'cursor-pointer active:scale-[0.98] transition-transform' : ''} ${className}`}
      style={{ background: theme.surface, borderColor: `${theme.textPrimary}08` }}
    >
      {children}
    </div>
  );
}

export default function HomeScreen({ theme, accent, name, onNavigate, onStartPlan }) {
  // Read current data from localStorage for dashboard display
  const tk = todayKey();
  const allTasks = lsGet('siuRoutineTasks', {});
  const todayTasks = allTasks[tk] || [];
  const nextTask = todayTasks.find(t => !t.done) || null;
  const completedTasks = todayTasks.filter(t => t.done).length;

  const allWorkouts = lsGet('siuRoutineWorkout', {});
  const todayWorkout = allWorkouts[tk] || null;

  // Totals come from today's food log, so they reset at midnight
  // (the old siuProteinTotal counter never reset).
  const todayTotals = totalsOf(loadTodayEntries());
  const proteinTotal = Math.round(todayTotals.protein);
  const kcalTotal = Math.round(todayTotals.kcal);
  const habitGoals = getGoals();
  const stepsToday = getTodaySteps();

  const lectures = lsGet('siuCollegeLectures', []);
  const todayDayName = DAY_NAMES[new Date().getDay()];
  const now = new Date();
  const nowTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const nextLecture = lectures
    .filter(l => l.day === todayDayName)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
    .find(l => l.startTime > nowTimeStr) || null;


  return (
    <motion.div
      key="home-screen"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="min-h-screen p-6 pt-20 pb-28 max-w-5xl mx-auto"
    >
      {/* ── Header ── */}
      <div className="mb-8 mt-4">
        <p
          className="text-[10px] font-normal uppercase tracking-[0.35em] mb-1"
          style={{ color: theme.textSecondary }}
        >
          Dashboard
        </p>
        <h2
          className="text-4xl font-semibold italic tracking-tight uppercase leading-none"
          style={{ color: theme.textPrimary }}
        >
          Yo, {name || 'Beast'}
        </h2>
      </div>

      <PlanCard theme={theme} accent={accent} onStartPlan={onStartPlan} />

      {/* ── Today's Workout ── */}
      <Card theme={theme} onClick={() => onNavigate('workout')}>
        <div className="flex items-center gap-2 mb-3">
          <Dumbbell size={16} style={{ color: accent }} />
          <span className="text-[10px] font-semibold uppercase tracking-[0.25em]" style={{ color: theme.textSecondary }}>
            Today's Workout
          </span>
        </div>
        {todayWorkout ? (
          <p className="text-lg font-semibold" style={{ color: theme.textPrimary }}>{todayWorkout}</p>
        ) : (
          <p className="text-sm" style={{ color: theme.textSecondary }}>Rest Day — No workout planned</p>
        )}
      </Card>

      {/* ── Fuel: calories + protein ── */}
      <Card theme={theme} onClick={() => onNavigate('nutrition')}>
        <div className="flex items-center gap-2 mb-3">
          <Beef size={16} style={{ color: accent }} />
          <span className="text-[10px] font-semibold uppercase tracking-[0.25em]" style={{ color: theme.textSecondary }}>
            Today's fuel
          </span>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: 'kcal', value: kcalTotal, goal: habitGoals.calories, warnOver: true },
            { label: 'protein g', value: proteinTotal, goal: habitGoals.protein, warnOver: false },
          ].map((m) => {
            const pct = Math.min((m.value / m.goal) * 100, 100);
            const over = m.warnOver && m.value > m.goal;
            return (
              <div key={m.label}>
                <p className="text-3xl" style={{ color: theme.textPrimary }}>
                  {m.value}
                  <span className="text-xs ml-1" style={{ color: theme.textSecondary }}>/ {m.goal} {m.label}</span>
                </p>
                <div className="w-full h-1.5 mt-2 overflow-hidden" style={{ background: `${theme.textPrimary}12` }}>
                  <div className="h-full transition-all" style={{ width: `${pct}%`, background: over ? '#f87171' : theme.progressBar }} />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* ── Steps ── */}
      <Card theme={theme} onClick={() => onNavigate('body')}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Footprints size={16} style={{ color: '#4ade80' }} />
            <span className="text-[10px] font-semibold uppercase tracking-[0.25em]" style={{ color: theme.textSecondary }}>Steps</span>
          </div>
          <p className="text-2xl" style={{ color: stepsToday >= habitGoals.steps ? accent : theme.textPrimary }}>
            {stepsToday.toLocaleString('en-IN')}
            <span className="text-xs ml-1" style={{ color: theme.textSecondary }}>/ {habitGoals.steps.toLocaleString('en-IN')}</span>
          </p>
        </div>
      </Card>

      {/* ── Next Task ── */}
      <Card theme={theme} onClick={() => onNavigate('routine')}>
        <div className="flex items-center gap-2 mb-3">
          <CheckCircle2 size={16} style={{ color: accent }} />
          <span className="text-[10px] font-semibold uppercase tracking-[0.25em]" style={{ color: theme.textSecondary }}>
            Next Task
          </span>
          {todayTasks.length > 0 && (
            <span className="text-[9px] px-2 py-0.5 rounded-full font-medium"
              style={{ background: `${accent}15`, color: accent }}>
              {completedTasks}/{todayTasks.length}
            </span>
          )}
        </div>
        {nextTask ? (
          <div>
            <p className="text-sm font-medium" style={{ color: theme.textPrimary }}>{nextTask.title}</p>
            {nextTask.time && (
              <p className="text-[10px] uppercase tracking-widest mt-1" style={{ color: theme.textSecondary }}>
                ⏰ {nextTask.time}
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm" style={{ color: theme.textSecondary }}>
            {todayTasks.length > 0 ? 'All tasks completed ✓' : 'No tasks for today'}
          </p>
        )}
      </Card>

      {/* ── Next Lecture ── */}
      <Card theme={theme} onClick={() => onNavigate('college')}>
        <div className="flex items-center gap-2 mb-3">
          <GraduationCap size={16} style={{ color: accent }} />
          <span className="text-[10px] font-semibold uppercase tracking-[0.25em]" style={{ color: theme.textSecondary }}>
            Next Lecture
          </span>
        </div>
        {nextLecture ? (
          <div>
            <p className="text-lg font-semibold" style={{ color: theme.textPrimary }}>{nextLecture.subject}</p>
            <p className="text-[10px] uppercase tracking-widest mt-1" style={{ color: theme.textSecondary }}>
              {nextLecture.startTime} – {nextLecture.endTime} · {nextLecture.room || 'No room'}
            </p>
          </div>
        ) : (
          <p className="text-sm" style={{ color: theme.textSecondary }}>No upcoming lectures today</p>
        )}
      </Card>
    </motion.div>
  );
}
