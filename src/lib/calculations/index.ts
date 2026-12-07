import type {
  ExerciseSession,
  PlannedSet,
  WorkoutSession,
  WorkoutSet,
} from "@/types";
export const LB_PER_KG = 2.2046226218;
export const toDisplay = (kg: number, unit: "kg" | "lb") =>
  Math.round(kg * (unit === "lb" ? LB_PER_KG : 1) * 100) / 100;
export const toKg = (value: number, unit: "kg" | "lb") =>
  value / (unit === "lb" ? LB_PER_KG : 1);
export const isWorking = (s: PlannedSet) => s.type !== "warmup";
export const estimated1RM = (kg: number, reps: number) =>
  Number.isFinite(kg) &&
  Number.isInteger(reps) &&
  kg > 0 &&
  reps > 0 &&
  reps <= 12
    ? kg * (1 + reps / 30)
    : 0;
export const elapsedSeconds = (s: WorkoutSession, now = Date.now()) =>
  Math.max(
    0,
    ((s.endedAt ?? s.pausedAt ?? now) - s.startedAt - s.pausedMs) / 1000,
  );
export const loadedVolume = (ex: ExerciseSession) =>
  ["weight-reps", "weighted-bodyweight"].includes(ex.exercise.measurement)
    ? ex.sets
        .filter((s) => s.complete && isWorking(s))
        .reduce((n, s) => n + s.weightKg * s.reps, 0)
    : 0;
export const sessionVolume = (s: WorkoutSession) =>
  s.exercises.reduce((n, e) => n + loadedVolume(e), 0);
export function progression(sets: WorkoutSet[], increment = 2.5) {
  const working = sets.filter((s) => isWorking(s));
  const ready =
    working.length > 0 &&
    Number.isFinite(increment) &&
    increment > 0 &&
    increment <= 10 &&
    working.every(
      (s) =>
        s.complete &&
        Number.isFinite(s.weightKg) &&
        s.weightKg > 0 &&
        Number.isInteger(s.reps) &&
        Number.isInteger(s.maxReps) &&
        s.maxReps > 0 &&
        s.reps >= s.maxReps &&
        Number.isFinite(s.rir) &&
        s.rir >= 1 &&
        s.rir <= 10 &&
        s.type !== "failure",
    ) &&
    working.every((s) => s.weightKg === working[0].weightKg);
  return {
    ready,
    suggestedKg: working.length
      ? working[0].weightKg + (ready ? increment : 0)
      : 0,
    targetReps: working[0]?.reps ?? 0,
  };
}
export function timerRemaining(
  timer: { endsAt: number; status: string; pausedRemaining?: number },
  now = Date.now(),
) {
  return timer.status === "paused"
    ? (timer.pausedRemaining ?? 0)
    : timer.status === "done"
      ? 0
      : Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
}
export function rampUp(kg: number, percentages = [40, 60, 80, 90]) {
  return percentages.map((p, i) => ({
    percent: p,
    weightKg: Math.round((kg * p) / 100 / 2.5) * 2.5,
    reps: [10, 5, 3, 1][i] ?? 1,
  }));
}
