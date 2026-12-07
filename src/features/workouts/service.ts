import type {
  Exercise,
  ExerciseSession,
  PersonalRecord,
  WorkoutRoutine,
  WorkoutSession,
  WorkoutSet,
} from "@/types";
import { uid, stamp } from "@/lib/utils";
import { estimated1RM, isWorking } from "@/lib/calculations";
import { db, type FitDB } from "@/lib/db";
export function createSession(
  routine: WorkoutRoutine,
  library: Exercise[],
  previous: WorkoutSession[] = [],
): WorkoutSession {
  const id = uid(),
    now = stamp();
  return {
    id,
    routineId: routine.id,
    name: routine.name,
    routineSnapshot: structuredClone(routine),
    status: "active",
    startedAt: Date.now(),
    pausedMs: 0,
    createdAt: now,
    updatedAt: now,
    notes: "",
    warmupComplete: false,
    cooldownComplete: false,
    exercises: routine.exercises
      .filter((e) => !e.optional)
      .map((r) => {
        const exercise = library.find((e) => e.id === r.exerciseId);
        if (!exercise) throw Error(`Missing exercise: ${r.exerciseId}`);
        const eid = uid();
        const prior = previousExercise(previous, exercise.id);
        let workingIndex = 0;
        return {
          id: eid,
          sessionId: id,
          exercise: structuredClone(exercise),
          rest: r.rest,
          optional: r.optional,
          superset: r.superset,
          notes: r.notes,
          skipped: false,
          sets: r.sets.map((p) => ({
            ...p,
            id: uid(),
            exerciseSessionId: eid,
            sessionId: id,
            weightKg:
              p.type === "warmup"
                ? p.weightKg
                : (prior?.sets.filter((s) => s.complete && isWorking(s))[
                    workingIndex++
                  ]?.weightKg ?? p.weightKg),
            complete: false,
          })),
        };
      }),
  };
}
export async function saveSession(session: WorkoutSession, database = db) {
  await database.transaction(
    "rw",
    [database.sessions, database.exerciseSessions, database.workoutSets],
    async () => {
      const existing = await database.sessions.get(session.id);
      if (existing?.status === "completed")
        throw new Error("Completed workouts cannot be changed.");
      if (
        session.exercises.some(
          (e) =>
            e.sessionId !== session.id ||
            e.sets.some(
              (s) =>
                s.sessionId !== session.id ||
                s.exerciseSessionId !== e.id ||
                !validSet(s),
            ),
        )
      )
        throw new Error(
          "Workout contains invalid set values or relationships.",
        );
      await database.sessions.put(session);
      await database.exerciseSessions
        .where("sessionId")
        .equals(session.id)
        .delete();
      await database.workoutSets.where("sessionId").equals(session.id).delete();
      await database.exerciseSessions.bulkPut(session.exercises);
      await database.workoutSets.bulkPut(
        session.exercises.flatMap((e) => e.sets),
      );
    },
  );
}
export function recordCandidates(session: WorkoutSession): PersonalRecord[] {
  const now = stamp();
  return session.exercises.flatMap((e) => {
    const sets = e.sets.filter((s) => s.complete && isWorking(s));
    if (!sets.length) return [];
    const base = {
      exerciseId: e.exercise.id,
      exerciseName: e.exercise.name,
      sessionId: session.id,
      createdAt: now,
      updatedAt: now,
      achievedAt: session.updatedAt,
    };
    const records: PersonalRecord[] = [];
    const add = (metric: PersonalRecord["metric"], value: number) => {
      if (value > 0) records.push({ ...base, id: uid(), metric, value });
    };
    if (
      ["weight-reps", "weighted-bodyweight"].includes(e.exercise.measurement)
    ) {
      add("weight", Math.max(...sets.map((s) => s.weightKg)));
      if (e.exercise.measurement === "weight-reps")
        add(
          "estimated1rm",
          Math.max(...sets.map((s) => estimated1RM(s.weightKg, s.reps))),
        );
    }
    if (
      ["bodyweight", "weight-reps", "weighted-bodyweight"].includes(
        e.exercise.measurement,
      )
    )
      add("reps", Math.max(...sets.map((s) => s.reps)));
    if (
      e.exercise.measurement === "time" ||
      e.exercise.measurement === "distance"
    )
      add("seconds", Math.max(...sets.map((s) => s.seconds)));
    if (e.exercise.measurement === "distance")
      add("distance", Math.max(...sets.map((s) => s.distanceM)));
    return records;
  });
}
export async function rebuildRecords(database: FitDB = db) {
  const sessions = await database.sessions
    .where("status")
    .equals("completed")
    .sortBy("startedAt");
  const best = new Map<string, number>(),
    records: PersonalRecord[] = [];
  for (const s of sessions)
    for (const r of recordCandidates(s)) {
      const key = `${r.exerciseId}-${r.metric}`;
      if (r.value > (best.get(key) ?? 0)) {
        best.set(key, r.value);
        records.push(r);
      }
    }
  await database.records.clear();
  await database.records.bulkPut(records);
}
export function previousExercise(
  sessions: WorkoutSession[],
  exerciseId: string,
): ExerciseSession | undefined {
  return [...sessions]
    .filter((s) => s.status === "completed")
    .sort((a, b) => b.startedAt - a.startedAt)
    .flatMap((s) => s.exercises)
    .find(
      (e) =>
        e.exercise.id === exerciseId &&
        e.sets.some((s) => s.complete && isWorking(s)),
    );
}
export function validSet(s: WorkoutSet) {
  return (
    [s.weightKg, s.reps, s.maxReps, s.seconds, s.distanceM, s.rir].every(
      Number.isFinite,
    ) &&
    Number.isInteger(s.reps) &&
    Number.isInteger(s.maxReps) &&
    s.weightKg >= 0 &&
    s.weightKg <= 2000 &&
    s.reps >= 0 &&
    s.reps <= 10000 &&
    s.maxReps >= 0 &&
    s.maxReps <= 10000 &&
    s.seconds >= 0 &&
    s.seconds <= 86400 &&
    s.distanceM >= 0 &&
    s.distanceM <= 10000000 &&
    s.rir >= 0 &&
    s.rir <= 10 &&
    ["warmup", "working", "drop", "failure"].includes(s.type) &&
    ["both", "left", "right"].includes(s.side)
  );
}
