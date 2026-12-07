import type {
  GuideStep,
  MobilityRoutine,
  PlannedSet,
  RoutineExercise,
  WorkoutRoutine,
  WorkoutSchedule,
} from "@/types";
const createdAt = "2026-01-01T00:00:00.000Z";
export function plannedSet(
  id: string,
  reps = 10,
  maxReps = reps,
  seconds = 0,
): PlannedSet {
  return {
    id,
    type: "working",
    reps,
    maxReps,
    weightKg: 0,
    seconds,
    distanceM: 0,
    rir: 2,
    side: "both",
  };
}
const rx = (
  exerciseId: string,
  count: number,
  reps: number,
  maxReps: number,
  rest: number,
  seconds = 0,
  optional = false,
): RoutineExercise => ({
  id: `plan-${exerciseId}`,
  exerciseId,
  sets: Array.from({ length: count }, (_, i) =>
    plannedSet(`${exerciseId}-${i}`, reps, maxReps, seconds),
  ),
  rest,
  optional,
  notes: "",
});
const steps = (ids: string[], seconds = 45): GuideStep[] =>
  ids.map((exerciseId) => ({
    exerciseId,
    seconds,
    cue: "Move comfortably, breathe steadily and stop for pain.",
  }));
const warm = (cardio: string, ids: string[]) => [
  {
    exerciseId: cardio,
    seconds: 300,
    cue: "Easy to moderate effort; gradually increase your pace.",
  },
  ...steps(ids, 60),
];
export const routines: WorkoutRoutine[] = [
  {
    id: "push",
    name: "Push",
    subtitle: "Build your foundation",
    muscles: ["Chest", "Shoulders", "Triceps", "Abs"],
    day: 1,
    exercises: [
      rx("bench-press", 4, 4, 6, 180),
      rx("incline-press", 3, 8, 10, 120),
      rx("overhead-press", 3, 6, 8, 120),
      rx("lateral-raise", 3, 12, 15, 60),
      rx("rope-pushdown", 3, 12, 15, 60),
      rx("hanging-leg-raise", 3, 12, 15, 60),
    ],
    warmup: warm("walking", ["arm-circles", "wall-slides", "scapular-push-up"]),
    cooldown: steps(
      ["doorway-stretch", "triceps-stretch", "shoulder-stretch"],
      60,
    ),
  },
  {
    id: "pull",
    name: "Pull",
    subtitle: "Strength from every angle",
    muscles: ["Back", "Shoulders", "Traps", "Biceps", "Forearms", "Grip"],
    day: 2,
    exercises: [
      rx("pull-up", 3, 5, 8, 150),
      rx("barbell-row", 3, 6, 8, 150),
      rx("face-pull", 3, 12, 15, 60),
      rx("hammer-curl", 3, 10, 12, 60),
      rx("reverse-curl", 3, 12, 15, 60),
      rx("farmers-carry", 3, 0, 0, 60, 30),
    ],
    warmup: warm("rowing", [
      "thoracic-rotation",
      "band-pull-apart",
      "scapular-pull-up",
      "wrist-rotation",
    ]),
    cooldown: steps([
      "lat-stretch",
      "biceps-stretch",
      "wrist-flexor-stretch",
      "wrist-extensor-stretch",
    ]),
  },
  {
    id: "legs",
    name: "Legs",
    subtitle: "Grounded in strength",
    muscles: ["Quadriceps", "Hamstrings", "Glutes", "Calves", "Core"],
    day: 3,
    exercises: [
      rx("back-squat", 4, 4, 6, 180),
      rx("romanian-deadlift", 3, 8, 8, 120),
      rx("leg-press", 3, 10, 12, 90),
      rx("seated-leg-curl", 3, 12, 12, 60),
      rx("seated-calf-raise", 3, 15, 20, 60),
      rx("side-plank", 3, 0, 0, 45, 30),
    ],
    warmup: warm("cycling", [
      "leg-swing",
      "hip-90",
      "ankle-mobility",
      "bodyweight-squat",
    ]),
    cooldown: steps([
      "quad-stretch",
      "hamstring-stretch",
      "calf-stretch",
      "hip-flexor-stretch",
    ]),
  },
  {
    id: "upper",
    name: "Upper body",
    subtitle: "A balanced kind of strong",
    muscles: ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Forearms"],
    day: 5,
    exercises: [
      rx("incline-press", 3, 8, 10, 120),
      rx("chin-up", 3, 6, 10, 120),
      rx("dumbbell-row", 3, 10, 10, 90),
      rx("arnold-press", 3, 10, 10, 90),
      rx("rope-pushdown", 3, 12, 12, 60),
      rx("wrist-curl", 3, 15, 15, 60),
      rx("concentration-curl", 2, 10, 12, 60, 0, true),
      rx("reverse-wrist-curl", 2, 15, 15, 60, 0, true),
      rx("lateral-raise", 2, 12, 15, 60, 0, true),
      rx("cable-crossover", 2, 12, 15, 60, 0, true),
    ],
    warmup: warm("elliptical", [
      "arm-circles",
      "external-rotation",
      "thoracic-rotation",
      "wrist-rotation",
    ]),
    cooldown: steps([
      "doorway-stretch",
      "shoulder-stretch",
      "lat-stretch",
      "wrist-flexor-stretch",
    ]),
  },
  {
    id: "lower",
    name: "Lower body",
    subtitle: "Power starts here",
    muscles: ["Glutes", "Hamstrings", "Quadriceps", "Calves", "Core"],
    day: 6,
    exercises: [
      rx("deadlift", 3, 3, 5, 180),
      rx("front-squat", 3, 6, 8, 150),
      rx("hip-thrust", 3, 10, 10, 90),
      rx("seated-leg-curl", 3, 12, 12, 60),
      rx("standing-calf-raise", 3, 15, 15, 60),
      rx("pallof-press", 3, 12, 12, 60),
      rx("box-jump", 2, 3, 5, 90, 0, true),
      rx("step-up", 2, 10, 12, 60, 0, true),
      rx("nordic-curl", 2, 5, 8, 90, 0, true),
      rx("woodchopper", 2, 12, 12, 60, 0, true),
    ],
    warmup: warm("walking", [
      "hip-hinge",
      "glute-bridge",
      "adductor-rockback",
      "bird-dog",
    ]),
    cooldown: steps([
      "couch-stretch",
      "figure-four",
      "hamstring-stretch",
      "childs-pose",
    ]),
  },
].map((r) => ({
  ...r,
  duration: 60,
  createdAt,
  updatedAt: createdAt,
})) as WorkoutRoutine[];
export const schedule: WorkoutSchedule[] = [
  { day: 1, routineId: "push", label: "Push" },
  { day: 2, routineId: "pull", label: "Pull" },
  { day: 3, routineId: "legs", label: "Legs" },
  { day: 4, label: "Active recovery" },
  { day: 5, routineId: "upper", label: "Upper body" },
  { day: 6, routineId: "lower", label: "Lower body" },
  { day: 0, label: "Rest" },
].map((s) => ({
  ...s,
  id: `schedule-${s.day}`,
  createdAt,
  updatedAt: createdAt,
}));
export const mobilityRoutines: MobilityRoutine[] = [
  [
    "shoulders",
    "Shoulder reset",
    "Mobility",
    ["arm-circles", "wall-slides", "external-rotation", "shoulder-stretch"],
  ],
  [
    "thoracic",
    "Thoracic flow",
    "Mobility",
    ["cat-cow", "thoracic-rotation", "lat-stretch"],
  ],
  [
    "hips",
    "Open your hips",
    "Mobility",
    ["hip-90", "adductor-rockback", "hip-flexor-stretch", "figure-four"],
  ],
  [
    "ankles",
    "Ankle freedom",
    "Mobility",
    ["ankle-mobility", "calf-stretch", "single-leg-balance"],
  ],
  [
    "wrists",
    "Wrist & forearm care",
    "Mobility",
    ["wrist-rotation", "wrist-flexor-stretch", "wrist-extensor-stretch"],
  ],
  [
    "full-body",
    "Full-body unwind",
    "Flexibility",
    [
      "doorway-stretch",
      "lat-stretch",
      "quad-stretch",
      "hamstring-stretch",
      "figure-four",
      "childs-pose",
    ],
  ],
  [
    "balance",
    "Find your balance",
    "Balance",
    ["single-leg-balance", "bird-dog", "side-plank"],
  ],
  [
    "core",
    "Core stability",
    "Core",
    ["bird-dog", "side-plank", "glute-bridge"],
  ],
  [
    "functional",
    "Move for life",
    "Functional",
    ["bodyweight-squat", "step-up", "bird-dog", "single-leg-balance"],
  ],
  [
    "grip",
    "Grip & forearms",
    "Grip",
    [
      "wrist-rotation",
      "farmers-carry",
      "wrist-curl",
      "reverse-wrist-curl",
      "wrist-extensor-stretch",
    ],
  ],
].map(([id, name, category, ids]) => ({
  id: id as string,
  name: name as string,
  category: category as string,
  steps: steps(ids as string[], 45),
  createdAt,
  updatedAt: createdAt,
}));
export const recoveryRoutine: MobilityRoutine = {
  id: "active-recovery",
  name: "Active recovery",
  category: "Recovery",
  createdAt,
  updatedAt: createdAt,
  steps: [
    {
      exerciseId: "walking",
      seconds: 960,
      cue: "A comfortable, conversational pace. Cycling is an alternative.",
    },
    ...steps(
      [
        "cat-cow",
        "greatest-stretch",
        "hip-90",
        "thoracic-rotation",
        "ankle-mobility",
        "single-leg-balance",
        "hip-flexor-stretch",
      ],
      120,
    ),
  ],
};
