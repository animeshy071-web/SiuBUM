import { useState, useCallback, useEffect } from 'react';
import { storage } from '../services/storage';
import { dateKey } from '../services/goals';

export function useWorkoutSession() {
  const [selectedMuscle, setSelectedMuscle] = useState(() => storage.getString('siuMuscle', 'Chest'));
  const [selectedEquipment, setSelectedEquipment] = useState(() => storage.getString('siuEquip', '') || null);
  const [customExercises, setCustomExercises] = useState(() => storage.getObject('siuCustomEx', []));

  // ── Workout Session State ──────────────────────────────────────────────
  const [workoutSession, setWorkoutSession] = useState([]);
  const [isWorkoutActive, setIsWorkoutActive] = useState(false);
  const [gymSetup, setGymSetup] = useState(null);
  const [sessionConfig, setSessionConfig] = useState(null);

  // Sync selection to storage
  useEffect(() => { storage.setString('siuMuscle', selectedMuscle); }, [selectedMuscle]);
  useEffect(() => { storage.setString('siuEquip', selectedEquipment || ''); }, [selectedEquipment]);
  useEffect(() => { storage.setObject('siuCustomEx', customExercises); }, [customExercises]);

  // Handlers
  const toggleEquip = useCallback((e) =>
    setSelectedEquipment(prev => prev === e ? null : e), []);

  const handleAddCustom = useCallback((ex) => setCustomExercises(prev => [...prev, ex]), []);
  const handleRemoveCustom = useCallback((ex) =>
    setCustomExercises(prev => prev.filter(x => !(x.name === ex.name && x.muscle === ex.muscle && x.equipment === ex.equipment))), []);

  const handleAddToWorkout = useCallback((ex) => {
    // same exercise twice in the queue made duplicate cards
    setWorkoutSession(prev => prev.some(x => x.name === ex.name) ? prev : [...prev, ex]);
  }, []);

  // One-tap start for a preset plan day: replaces the queue and opens setup.
  const startPlan = useCallback((exercises) => {
    setWorkoutSession(exercises);
    setGymSetup(true);
  }, []);

  const startWorkout = () => {
    if (workoutSession.length > 0) setGymSetup(true);
  };

  const confirmSetup = (config) => {
    setSessionConfig(config);
    setGymSetup(null);
    setIsWorkoutActive(true);
  };

  const cancelSetup = () => {
    setGymSetup(null);
  };

  const finishWorkout = () => {
    // Record the finished session so the workout streak counts real workouts,
    // not just ones planned in the calendar.
    const done = storage.getObject('siuWorkoutDone', {});
    const k = dateKey();
    done[k] = [...new Set([...(done[k] || []), ...workoutSession.map(ex => ex.name)])];
    storage.setObject('siuWorkoutDone', done);
    setIsWorkoutActive(false);
    setSessionConfig(null);
    setWorkoutSession([]);
  };

  return {
    selectedMuscle,
    setSelectedMuscle,
    selectedEquipment,
    toggleEquip,
    customExercises,
    handleAddCustom,
    handleRemoveCustom,
    workoutSession,
    handleAddToWorkout,
    isWorkoutActive,
    gymSetup,
    sessionConfig,
    startWorkout,
    startPlan,
    confirmSetup,
    cancelSetup,
    finishWorkout,
  };
}
