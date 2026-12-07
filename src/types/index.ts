export type MuscleGroup =
  | "Chest"
  | "Back"
  | "Shoulders"
  | "Triceps"
  | "Biceps"
  | "Forearms"
  | "Traps"
  | "Quadriceps"
  | "Hamstrings"
  | "Glutes"
  | "Calves"
  | "Abs"
  | "Core"
  | "Grip"
  | "Mobility"
  | "Flexibility"
  | "Balance"
  | "Cardio"
  | "Pelvic floor";
export type MeasurementType =
  | "weight-reps"
  | "bodyweight"
  | "weighted-bodyweight"
  | "assisted"
  | "time"
  | "distance";
export type Entity = { id: string; createdAt: string; updatedAt: string };
export interface ExerciseAnimation extends Entity {
  exerciseId: string;
  provider: "local" | "external" | "unavailable";
  webm?: string;
  mp4?: string;
  poster: string;
  license: string;
  licenseUrl?: string;
  attribution?: string;
  offlineAllowed: boolean;
  verifiedAt?: string;
}
export interface Exercise extends Entity {
  name: string;
  description: string;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  equipment: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  category:
    | "Strength"
    | "Mobility"
    | "Flexibility"
    | "Balance"
    | "Cardio"
    | "Pelvic floor";
  measurement: MeasurementType;
  unilateral: boolean;
  animationId: string;
  startingPosition: string;
  instructions: string[];
  breathing: string;
  mistakes: string[];
  safety: string;
  alternatives: string[];
  rest: number;
  repRange: string;
  custom?: boolean;
}
export type SetType = "warmup" | "working" | "drop" | "failure";
export interface PlannedSet {
  id: string;
  type: SetType;
  reps: number;
  maxReps: number;
  weightKg: number;
  seconds: number;
  distanceM: number;
  rir: number;
  side: "both" | "left" | "right";
}
export interface RoutineExercise {
  id: string;
  exerciseId: string;
  sets: PlannedSet[];
  rest: number;
  optional: boolean;
  superset?: string;
  notes: string;
}
export interface GuideStep {
  exerciseId: string;
  seconds: number;
  reps?: number;
  cue: string;
}
export interface WorkoutRoutine extends Entity {
  name: string;
  subtitle: string;
  muscles: MuscleGroup[];
  day: number;
  duration: number;
  exercises: RoutineExercise[];
  warmup: GuideStep[];
  cooldown: GuideStep[];
}
export interface WorkoutSet extends PlannedSet {
  exerciseSessionId: string;
  sessionId: string;
  complete: boolean;
  completedAt?: string;
}
export interface ExerciseSession {
  id: string;
  sessionId: string;
  exercise: Exercise;
  rest: number;
  optional: boolean;
  superset?: string;
  notes: string;
  sets: WorkoutSet[];
  skipped: boolean;
}
export interface WorkoutSession extends Entity {
  routineId: string;
  name: string;
  routineSnapshot: WorkoutRoutine;
  status: "active" | "paused" | "completed";
  startedAt: number;
  endedAt?: number;
  pausedAt?: number;
  pausedMs: number;
  exercises: ExerciseSession[];
  notes: string;
  warmupComplete: boolean;
  cooldownComplete: boolean;
}
export interface UserProfile extends Entity {
  name: string;
  goal: string;
  bodyweightKg?: number;
  heightCm?: number;
}
export interface UserSettings extends Entity {
  unit: "kg" | "lb";
  theme: "dark" | "light";
  defaultRest: number;
  sound: boolean;
  vibration: boolean;
  relaxationOnly: boolean;
}
export interface PersonalRecord extends Entity {
  exerciseId: string;
  exerciseName: string;
  sessionId: string;
  metric: "weight" | "reps" | "estimated1rm" | "seconds" | "distance";
  value: number;
  achievedAt: string;
}
export interface BodyMeasurement extends Entity {
  date: string;
  weightKg: number;
}
export interface MobilityRoutine extends Entity {
  name: string;
  category: string;
  steps: GuideStep[];
  custom?: boolean;
}
export interface MobilitySession extends Entity {
  routineId: string;
  name: string;
  duration: number;
  completedSteps: number;
}
export interface RecoverySession extends Entity {
  name: string;
  duration: number;
  completedSteps: number;
}
export interface PelvicFloorSession extends Entity {
  duration: number;
  contractions: number;
  relaxationOnly: boolean;
}
export interface WorkoutSchedule extends Entity {
  day: number;
  routineId?: string;
  label: string;
}
export interface ActiveTimer extends Entity {
  kind: "rest";
  sessionId: string;
  endsAt: number;
  duration: number;
  pausedRemaining?: number;
  status: "running" | "paused" | "done";
}
export interface GuideProgress extends Entity {
  routineId: string;
  index: number;
  completed: number[];
  remaining: number;
  endsAt: number | null;
  running: boolean;
  startedAt: number;
}
