import { useState, useEffect } from 'react';
import { updateExercisePerf } from '../performanceStore';

export function useActiveWorkout(workoutSession, sessionConfig, onFinish) {
  const defaultRest = sessionConfig?.restTime ?? 60;
  const [currentExIndex, setCurrentExIndex] = useState(0);

  const [exercises, setExercises] = useState(() =>
    workoutSession.map((ex, i) => {
      const cfg = sessionConfig?.exercises?.[i];
      const numSets = cfg?.sets ?? parseInt(ex.sets?.split('×')[0] || '3');
      const targetReps = cfg?.targetReps ?? parseInt(ex.sets?.split('×')[1] || '10');
      const prefilledWeight = cfg?.weight ? String(cfg.weight) : '';
      return {
        ...ex,
        targetReps,
        setsData: Array.from({ length: numSets }, () => ({
          reps: '',
          weight: prefilledWeight,
          done: false,
        })),
      };
    })
  );

  const [restRemaining, setRestRemaining] = useState(0);
  const [showHistory, setShowHistory] = useState(false);

  const resting = restRemaining > 0;
  useEffect(() => {
    if (!resting) return;
    const timer = setInterval(() => {
      setRestRemaining(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resting]);

  // Immutable updates: the old version mutated nested set objects inside the
  // state updater, so React StrictMode's double-invoke flipped "done" twice
  // (tap did nothing) and the rest timer was started from inside the updater.
  const toggleSet = (setIndex) => {
    const ex = exercises[currentExIndex];
    const restTime = ex.rest ?? defaultRest; // preset plans carry their own rest
    const wasDone = ex.setsData[setIndex].done;
    setExercises(prev => prev.map((e, i) => i !== currentExIndex ? e : {
      ...e,
      setsData: e.setsData.map((st, j) => j === setIndex ? { ...st, done: !wasDone } : st),
    }));
    if (!wasDone && setIndex < ex.setsData.length - 1) setRestRemaining(restTime);
  };

  const updateSet = (setIndex, field, value) => {
    setExercises(prev => prev.map((e, i) => i !== currentExIndex ? e : {
      ...e,
      setsData: e.setsData.map((st, j) => j === setIndex ? { ...st, [field]: value } : st),
    }));
  };

  const handleNext = () => {
    const current = exercises[currentExIndex];
    updateExercisePerf(current.name, current.setsData);

    if (currentExIndex < exercises.length - 1) {
      setCurrentExIndex(prev => prev + 1);
      setRestRemaining(0);
      setShowHistory(false);
    } else {
      if (onFinish) onFinish();
    }
  };

  return {
    exercises,
    currentExIndex,
    restRemaining,
    setRestRemaining,
    showHistory,
    setShowHistory,
    toggleSet,
    updateSet,
    handleNext,
  };
}
