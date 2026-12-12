// 6-day Push / Pull / Legs plan (from PPL_Training_Plan.md).
// `sets` uses the app's "N×reps" format (reps = bottom of the range, which is
// where double progression starts); `repRange` is the full range shown in the UI.
// `rest` is seconds.

export const PLAN_HEALTH_NOTE =
  'Target programme for after an in-person clinician has assessed your recurring painful muscle ' +
  'cramps/contractions and shoulder pain and cleared you to train. Do not use the warm-ups to test ' +
  'whether symptoms have disappeared. Until assessed, avoid painful or cramp-provoking exercise, ' +
  'forced stretching, heavy lifting, dips, explosive work and training through symptoms. Seek urgent ' +
  'care for significant or rapidly worsening weakness, difficulty walking, breathing/swallowing ' +
  'difficulty, severe persistent muscle pain or dark/cola-coloured urine.';

export const PLAN_RULES = [
  'Start around 2–3 reps in reserve (RIR); do not take every set to failure.',
  'Double progression: add reps first; when every set hits the top of the range with good form, add the smallest load increase and drop back to the low end.',
  'Stop if an exercise causes pain, unusual cramping, locking or loss of control.',
  'Never test whether symptoms are gone with the warm-up. No forced stretches or bouncing.',
  'No MMA conditioning, plyometrics or explosive work until you have a symptom-free baseline and clearance.',
];

const ex = (name, muscle, equipment, sets, repRange, rest, note) => ({
  name, muscle, equipment,
  sets: `${sets}×${parseInt(repRange, 10)}`,
  repRange, rest, ...(note ? { note } : {}),
});

const GYM_WARM = (liftLabel) => [
  'Easy elliptical — 3–5 min (only if comfortable and cleared)',
  `${liftLabel} (very light ×8–10, moderate ×4–6, optional heavier ×2–4 — not working sets)`,
];

export const PLAN_DAYS = {
  1: {
    key: 'push-a', title: 'Push A', emphasis: 'Incline chest, shoulders, triceps',
    homeWarmup: [
      'Gentle arm circles — 8–10 each direction',
      'Wall slides — 8–10 controlled reps',
      'Scapular push-ups against a wall — 8–10 reps, only if comfortable',
    ],
    gymWarmup: GYM_WARM('Light chest-press ramp-up sets before incline dumbbell press'),
    exercises: [
      ex('Incline Dumbbell Press', 'Chest', 'dumbbell', 3, '6–10', 150),
      ex('Pec Deck Machine', 'Chest', 'machine', 3, '10–15', 75),
      ex('Seated Dumbbell Shoulder Press (neutral grip)', 'Shoulders', 'dumbbell', 2, '8–12', 120),
      ex('Single-Arm Cable Lateral Raise (cuff)', 'Shoulders', 'cable', 3, '12–15', 75),
      ex('Rope Triceps Pushdown', 'Triceps', 'cable', 3, '10–15', 75),
      ex('Single-Arm Overhead Cable Extension', 'Triceps', 'cable', 2, '10–12', 75),
    ],
  },
  2: {
    key: 'pull-a', title: 'Pull A', emphasis: 'Lats, back, biceps, abs',
    homeWarmup: [
      'Gentle arm circles — 8–10 each direction',
      'Light band pull-aparts — 8–12 reps, only if comfortable',
      'Gentle scapular retractions — 8–10 reps',
    ],
    gymWarmup: GYM_WARM('Light lat-pulldown ramp-up set(s)'),
    exercises: [
      ex('Wide/Medium-Grip Lat Pulldown', 'Back', 'machine', 3, '8–12', 120),
      ex('Seated Horizontal Row', 'Back', 'machine', 3, '8–12', 120),
      ex('Rear-Delt Fly', 'Shoulders', 'machine', 2, '12–15', 75),
      ex('Incline Dumbbell Curl', 'Biceps', 'dumbbell', 3, '10–12', 75),
      ex('Hammer Curl', 'Biceps', 'dumbbell', 2, '10–12', 75),
      ex('Cable Crunch', 'Abs', 'cable', 3, '10–15', 75),
      ex('Hanging Knee Raise', 'Abs', 'bodyweight', 2, '10–12', 75),
    ],
  },
  3: {
    key: 'legs-a', title: 'Legs A', emphasis: 'Quads, glutes, calves',
    homeWarmup: [
      'Ankle rocks — 8–10 each side',
      'Gentle hip circles — 8 each direction',
      'Comfortable bodyweight squats — 6–8 reps, only if comfortable',
      'Glute bridges — 8 reps, only if comfortable',
    ],
    gymWarmup: GYM_WARM('Light leg-press ramp-up set(s)'),
    exercises: [
      ex('Leg Press Machine', 'Quads', 'machine', 3, '8–12', 150),
      ex('Leg Extension Machine', 'Quads', 'machine', 2, '12–15', 75),
      ex('Hip Thrust', 'Glutes', 'machine', 2, '8–12', 120),
      ex('Seated Leg Curl Machine', 'Hamstrings', 'machine', 2, '10–15', 75),
      ex('Hip Abduction Machine', 'Glutes', 'machine', 2, '12–15', 75),
      ex('Standing Calf Raise Machine', 'Calves', 'machine', 3, '12–15', 75),
    ],
  },
  4: {
    key: 'push-b', title: 'Push B', emphasis: 'Chest, lateral delts, triceps',
    homeWarmup: [
      'Gentle arm circles — 8–10 each direction',
      'Wall slides — 8–10 reps',
      'Very light band shoulder external rotation — 8–10 reps, only if comfortable and cleared',
    ],
    gymWarmup: [
      ...GYM_WARM('Light chest-press ramp-up set(s)'),
      'Skip lateral raises in the warm-up if they cause pain',
    ],
    exercises: [
      ex('Flat Dumbbell Press / Chest-Press Machine', 'Chest', 'dumbbell', 3, '6–10', 150),
      ex('Decline Dumbbell Press / Decline Machine', 'Chest', 'machine', 3, '8–12', 120, '2–3 sets'),
      ex('Cable Lateral Raise (cuff)', 'Shoulders', 'cable', 3, '12–15', 75),
      ex('Rope Triceps Pushdown', 'Triceps', 'cable', 3, '10–15', 75),
      ex('Single-Arm Overhead Cable Extension', 'Triceps', 'cable', 2, '10–12', 75),
      ex('Cable Woodchopper', 'Abs', 'cable', 2, '12', 75, 'each side'),
    ],
  },
  5: {
    key: 'pull-b', title: 'Pull B', emphasis: 'Upper back, rear delts, biceps',
    homeWarmup: [
      'Gentle arm circles — 8–10 each direction',
      'Light band pull-aparts — 8–12 reps, only if comfortable',
      'Gentle scapular retractions — 8–10 reps',
    ],
    gymWarmup: GYM_WARM('Light row ramp-up set(s)'),
    exercises: [
      ex('Close-Grip Pulldown / Pull-Up', 'Back', 'machine', 3, '6–10', 120),
      ex('Chest-Supported Row (elbows slightly flared)', 'Back', 'machine', 3, '8–12', 120),
      ex('Rear-Delt Fly', 'Shoulders', 'machine', 2, '12–15', 75),
      ex('Back Extension Machine', 'Lower Back', 'machine', 2, '10–15', 90),
      ex('EZ-Bar Curl', 'Biceps', 'barbell', 3, '8–12', 75),
      ex('Single-Arm Preacher Curl', 'Biceps', 'dumbbell', 2, '10–12', 75),
      ex('Dumbbell Shrug', 'Traps', 'dumbbell', 2, '12–15', 75),
    ],
  },
  6: {
    key: 'legs-b', title: 'Legs B', emphasis: 'Hamstrings, hips, calves',
    homeWarmup: [
      'Ankle rocks — 8–10 each side',
      'Gentle hip circles — 8 each direction',
      'Unloaded hip-hinge drill — 8 reps, only if comfortable',
      'Glute bridges — 8 reps, only if comfortable',
    ],
    gymWarmup: [
      ...GYM_WARM('Light leg-curl ramp-up set(s)'),
      'Warm up gradually before Romanian deadlifts',
    ],
    exercises: [
      ex('Goblet Squat / Smith Squat', 'Quads', 'dumbbell', 3, '8–12', 150),
      ex('Romanian Deadlift', 'Hamstrings', 'dumbbell', 2, '8–12', 150),
      ex('Leg Curl Machine', 'Hamstrings', 'machine', 2, '10–15', 75),
      ex('Hip Adduction Machine', 'Adductors', 'machine', 2, '12–15', 75),
      ex('Bulgarian Split Squat', 'Quads', 'dumbbell', 2, '8–10', 120, 'each leg'),
      ex('Seated Calf Raise Machine', 'Calves', 'machine', 2, '12–15', 75),
      ex('Cable Crunch / Hanging Knee Raise', 'Abs', 'cable', 2, '10–15', 75),
    ],
  },
  0: {
    key: 'rest', title: 'Rest', emphasis: 'Recovery',
    rest: true, homeWarmup: [], gymWarmup: [], exercises: [],
    note: 'No formal lifting. Comfortable daily movement is fine if symptom-free and cleared. Prioritise food, hydration and sleep.',
  },
};

export const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
export const DAY_SHORT = { 0: 'Sun', 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat' };
