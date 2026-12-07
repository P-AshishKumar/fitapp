import { z } from "zod";
import { muscleGroups } from "@/data/exercises";

export const MAX_BACKUP_BYTES = 20 * 1024 * 1024;
const id = z.string().trim().min(1).max(200);
const text = z.string().max(20000);
const iso = z.string().datetime({ offset: true });
const nonnegative = z.number().finite().nonnegative();
const seconds = nonnegative.max(864000);
const entity = { id, createdAt: iso, updatedAt: iso };
const muscle = z.enum(
  muscleGroups as [
    (typeof muscleGroups)[number],
    ...(typeof muscleGroups)[number][],
  ],
);
// Backups never add an external media origin. Integrators map reviewed media in code.
const localAsset = z
  .string()
  .max(2048)
  .refine(
    (s) =>
      /^\/(?!\/)[A-Za-z0-9_./%-]+$/.test(s) &&
      !s.includes("..") &&
      !/%2e/i.test(s),
    "Media paths must be safe local paths.",
  );
const safeUrl = z
  .string()
  .url()
  .max(2048)
  .refine((s) => s.startsWith("https://"), "Use an HTTPS license link.");
const setFields = {
  id,
  type: z.enum(["warmup", "working", "drop", "failure"]),
  reps: nonnegative.int().max(10000),
  maxReps: nonnegative.int().max(10000),
  weightKg: nonnegative.max(2000),
  seconds,
  distanceM: nonnegative.max(10000000),
  rir: nonnegative.max(10),
  side: z.enum(["both", "left", "right"]),
};
export const plannedSetSchema = z.object(setFields);
const workoutSetSchema = z.object({
  ...setFields,
  exerciseSessionId: id,
  sessionId: id,
  complete: z.boolean(),
  completedAt: iso.optional(),
});
export const exerciseSchema = z.object({
  ...entity,
  name: z.string().trim().min(1).max(200),
  description: text,
  primaryMuscles: z.array(muscle).min(1).max(20),
  secondaryMuscles: z.array(muscle).max(20),
  equipment: z.string().min(1).max(200),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  category: z.enum([
    "Strength",
    "Mobility",
    "Flexibility",
    "Balance",
    "Cardio",
    "Pelvic floor",
  ]),
  measurement: z.enum([
    "weight-reps",
    "bodyweight",
    "weighted-bodyweight",
    "assisted",
    "time",
    "distance",
  ]),
  unilateral: z.boolean(),
  animationId: id,
  startingPosition: text,
  instructions: z.array(text).max(100),
  breathing: text,
  mistakes: z.array(text).max(100),
  safety: text,
  alternatives: z.array(id).max(100),
  rest: seconds,
  repRange: z.string().max(200),
  custom: z.boolean().optional(),
});
const animationSchema = z.object({
  ...entity,
  exerciseId: id,
  provider: z.enum(["local", "external", "unavailable"]),
  webm: localAsset.optional(),
  mp4: localAsset.optional(),
  poster: localAsset,
  license: text,
  licenseUrl: safeUrl.optional(),
  attribution: text.optional(),
  offlineAllowed: z.boolean(),
  verifiedAt: iso.optional(),
});
const step = z.object({
  exerciseId: id,
  seconds,
  reps: nonnegative.int().max(10000).optional(),
  cue: text,
});
export const routineExerciseSchema = z.object({
  id,
  exerciseId: id,
  sets: z.array(plannedSetSchema).max(100),
  rest: seconds,
  optional: z.boolean(),
  superset: z.string().max(200).optional(),
  notes: text,
});
export const routineSchema = z.object({
  ...entity,
  name: z.string().trim().min(1).max(200),
  subtitle: z.string().max(1000),
  muscles: z.array(muscle).max(20),
  day: z.number().int().min(0).max(6),
  duration: nonnegative.max(1440),
  exercises: z.array(routineExerciseSchema).max(200),
  warmup: z.array(step).max(200),
  cooldown: z.array(step).max(200),
});
const exerciseSessionSchema = z.object({
  id,
  sessionId: id,
  exercise: exerciseSchema,
  rest: seconds,
  optional: z.boolean(),
  superset: z.string().max(200).optional(),
  notes: text,
  sets: z.array(workoutSetSchema).max(200),
  skipped: z.boolean(),
});
export const sessionSchema = z.object({
  ...entity,
  routineId: id,
  name: z.string().min(1).max(200),
  routineSnapshot: routineSchema,
  status: z.enum(["active", "paused", "completed"]),
  startedAt: nonnegative.max(8640000000000000),
  endedAt: nonnegative.max(8640000000000000).optional(),
  pausedAt: nonnegative.max(8640000000000000).optional(),
  pausedMs: nonnegative.max(8640000000000000),
  exercises: z.array(exerciseSessionSchema).max(200),
  notes: text,
  warmupComplete: z.boolean(),
  cooldownComplete: z.boolean(),
});
const mobilityRoutineSchema = z.object({
  ...entity,
  name: z.string().min(1).max(200),
  category: z.string().max(200),
  steps: z.array(step).min(1).max(200),
  custom: z.boolean().optional(),
});
const guideSchema = z.object({
  ...entity,
  routineId: id,
  index: nonnegative.int().max(10000),
  completed: z.array(nonnegative.int().max(10000)).max(10000),
  remaining: seconds,
  endsAt: nonnegative.nullable(),
  running: z.boolean(),
  startedAt: nonnegative,
  elapsedMs: nonnegative.optional(),
  runStartedAt: nonnegative.nullable().optional(),
  repetitions: nonnegative.int().max(10000).optional(),
  pelvicConfig: z
    .object({
      breathingSeconds: seconds,
      holdSeconds: seconds,
      relaxSeconds: seconds,
      contractions: nonnegative.int().max(1000),
      finishSeconds: seconds,
      quickContractions: nonnegative.int().max(1000),
      relaxationOnly: z.boolean(),
    })
    .optional(),
});
const list = <T extends z.ZodTypeAny>(schema: T) => z.array(schema).max(100000);
export const backupSchema = z
  .object({
    application: z.literal("FitTrack"),
    version: z.literal(2),
    exportedAt: iso,
    data: z
      .object({
        profiles: list(
          z.object({
            ...entity,
            name: z.string().max(100),
            goal: z.string().max(500),
            bodyweightKg: z.number().finite().positive().max(700).optional(),
            heightCm: z.number().finite().positive().max(300).optional(),
          }),
        ),
        settings: list(
          z.object({
            ...entity,
            unit: z.enum(["kg", "lb"]),
            theme: z.enum(["dark", "light"]),
            defaultRest: nonnegative.int().min(5).max(1800),
            sound: z.boolean(),
            vibration: z.boolean(),
            relaxationOnly: z.boolean(),
          }),
        ),
        exercises: list(exerciseSchema),
        animations: list(animationSchema),
        muscleGroups: list(z.object({ id: muscle, name: muscle })),
        routines: list(routineSchema),
        routineExercises: list(routineExerciseSchema.extend({ routineId: id })),
        plannedSets: list(plannedSetSchema.extend({ routineExerciseId: id })),
        sessions: list(sessionSchema),
        exerciseSessions: list(exerciseSessionSchema),
        workoutSets: list(workoutSetSchema),
        records: list(
          z.object({
            ...entity,
            exerciseId: id,
            exerciseName: z.string().max(200),
            sessionId: id,
            metric: z.enum([
              "weight",
              "reps",
              "estimated1rm",
              "seconds",
              "distance",
            ]),
            value: nonnegative,
            achievedAt: iso,
          }),
        ),
        measurements: list(
          z.object({
            ...entity,
            date: z
              .string()
              .regex(/^\d{4}-\d{2}-\d{2}$/)
              .refine((s) => {
                const d = new Date(`${s}T12:00:00Z`);
                return (
                  Number.isFinite(d.getTime()) &&
                  d.toISOString().slice(0, 10) === s
                );
              }, "Invalid date"),
            weightKg: z.number().finite().positive().max(700),
          }),
        ),
        mobilityRoutines: list(mobilityRoutineSchema),
        mobilitySessions: list(
          z.object({
            ...entity,
            routineId: id,
            name: z.string().max(200),
            duration: seconds,
            completedSteps: nonnegative.int().max(10000),
          }),
        ),
        pelvicSessions: list(
          z.object({
            ...entity,
            duration: seconds,
            contractions: nonnegative.int().max(10000),
            relaxationOnly: z.boolean(),
          }),
        ),
        recoverySessions: list(
          z.object({
            ...entity,
            name: z.string().max(200),
            duration: seconds,
            completedSteps: nonnegative.int().max(10000),
          }),
        ),
        schedule: list(
          z.object({
            ...entity,
            day: z.number().int().min(0).max(6),
            routineId: id.optional(),
            label: z.string().max(200),
          }),
        ),
        timers: list(
          z.object({
            ...entity,
            kind: z.literal("rest"),
            sessionId: id,
            endsAt: nonnegative,
            duration: seconds,
            pausedRemaining: seconds.optional(),
            status: z.enum(["running", "paused", "done"]),
          }),
        ),
        guides: list(guideSchema),
      })
      .strict(),
  })
  .strict();
export type FitTrackBackup = z.infer<typeof backupSchema>;
export const backupTables = [
  "profiles",
  "settings",
  "exercises",
  "animations",
  "muscleGroups",
  "routines",
  "routineExercises",
  "plannedSets",
  "sessions",
  "exerciseSessions",
  "workoutSets",
  "records",
  "measurements",
  "mobilityRoutines",
  "mobilitySessions",
  "pelvicSessions",
  "recoverySessions",
  "schedule",
  "timers",
  "guides",
] as const;

export function validateBackup(input: unknown): FitTrackBackup {
  const parsed = backupSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(
      `Invalid backup at ${issue.path.join(".")}: ${issue.message}`,
    );
  }
  const backup = parsed.data,
    d = backup.data;
  const fail = (message: string): never => {
    throw new Error(`Invalid backup: ${message}`);
  };
  for (const table of backupTables) {
    const rows = d[table];
    if (new Set(rows.map((r) => r.id)).size !== rows.length)
      fail(`duplicate IDs in ${table}.`);
  }
  if (d.settings.length !== 1 || d.settings[0].id !== "settings")
    fail("one settings record is required.");
  if (d.profiles.length !== 1 || d.profiles[0].id !== "profile")
    fail("one profile record is required.");
  if (d.sessions.filter((s) => s.status !== "completed").length > 1)
    fail("multiple unfinished workouts.");
  const exercises = new Set(d.exercises.map((e) => e.id)),
    animations = new Map(d.animations.map((a) => [a.id, a])),
    routines = new Set(d.routines.map((r) => r.id)),
    sessions = new Map(d.sessions.map((s) => [s.id, s]));
  for (const e of d.exercises) {
    const animation = animations.get(e.animationId);
    if (!animation || animation.exerciseId !== e.id)
      fail(`animation relationship for ${e.name}.`);
    for (const a of e.alternatives)
      if (!exercises.has(a)) fail(`missing alternative exercise ${a}.`);
  }
  for (const a of d.animations) {
    if (!exercises.has(a.exerciseId))
      fail(`missing animation exercise ${a.exerciseId}.`);
    if (a.offlineAllowed && (!a.verifiedAt || a.provider === "unavailable"))
      fail("offline media requires verified licensing.");
  }
  for (const r of d.routines) {
    if (new Set(r.exercises.map((e) => e.id)).size !== r.exercises.length)
      fail(`duplicate exercise IDs in routine ${r.name}.`);
    for (const e of r.exercises) {
      if (!exercises.has(e.exerciseId))
        fail(`missing exercise in routine ${r.name}.`);
      if (new Set(e.sets.map((s) => s.id)).size !== e.sets.length)
        fail(`duplicate sets in ${r.name}.`);
    }
    for (const s of [...r.warmup, ...r.cooldown])
      if (!exercises.has(s.exerciseId))
        fail(`missing guided exercise in ${r.name}.`);
  }
  const planExercises = new Set(d.routineExercises.map((e) => e.id));
  for (const e of d.routineExercises)
    if (!routines.has(e.routineId) || !exercises.has(e.exerciseId))
      fail("orphaned routine exercise.");
  for (const s of d.plannedSets)
    if (!planExercises.has(s.routineExerciseId)) fail("orphaned planned set.");
  const seenExerciseSessions = new Set<string>(),
    seenSets = new Set<string>();
  for (const s of d.sessions) {
    if (s.status === "completed" && s.endedAt === undefined)
      fail("completed workout is missing an end time.");
    if (s.status === "paused" && s.pausedAt === undefined)
      fail("paused workout is missing a pause time.");
    if (s.endedAt !== undefined && s.endedAt < s.startedAt)
      fail("workout ends before it starts.");
    if (s.pausedAt !== undefined && s.pausedAt < s.startedAt)
      fail("workout pause precedes start.");
    if (s.routineId !== s.routineSnapshot.id)
      fail("workout routine snapshot does not match.");
    for (const e of s.exercises) {
      if (e.sessionId !== s.id || seenExerciseSessions.has(e.id))
        fail("invalid exercise session relationship.");
      seenExerciseSessions.add(e.id);
      for (const set of e.sets) {
        if (
          set.sessionId !== s.id ||
          set.exerciseSessionId !== e.id ||
          seenSets.has(set.id)
        )
          fail("invalid workout set relationship.");
        seenSets.add(set.id);
        if (set.complete && !set.completedAt)
          fail("completed set is missing its completion time.");
      }
    }
  }
  const canonicalExerciseSessions = d.sessions.flatMap((s) => s.exercises),
    canonicalSets = canonicalExerciseSessions.flatMap((e) => e.sets);
  const sorted = (rows: { id: string }[]) =>
    JSON.stringify([...rows].sort((a, b) => a.id.localeCompare(b.id)));
  if (
    sorted(d.exerciseSessions) !== sorted(canonicalExerciseSessions) ||
    sorted(d.workoutSets) !== sorted(canonicalSets)
  )
    fail("workout tables disagree with historical snapshots.");
  const canonicalRoutineExercises = d.routines.flatMap((r) =>
    r.exercises.map((e) => ({ ...e, id: `${r.id}-${e.id}`, routineId: r.id })),
  );
  const canonicalPlannedSets = d.routines.flatMap((r) =>
    r.exercises.flatMap((e) =>
      e.sets.map((s) => ({
        ...s,
        id: `${r.id}-${s.id}`,
        routineExerciseId: `${r.id}-${e.id}`,
      })),
    ),
  );
  if (
    sorted(d.routineExercises) !== sorted(canonicalRoutineExercises) ||
    sorted(d.plannedSets) !== sorted(canonicalPlannedSets)
  )
    fail("routine tables disagree with planned routines.");
  for (const r of d.records) {
    const s = sessions.get(r.sessionId);
    if (
      !s ||
      s.status !== "completed" ||
      !s.exercises.some((e) => e.exercise.id === r.exerciseId)
    )
      fail("orphaned personal record.");
  }
  if (d.timers.length > 1) fail("multiple rest timers.");
  for (const t of d.timers)
    if (!sessions.has(t.sessionId)) fail("orphaned rest timer.");
  const days = new Set<number>();
  for (const s of d.schedule) {
    if (days.has(s.day)) fail("duplicate schedule day.");
    days.add(s.day);
    if (s.routineId && !routines.has(s.routineId))
      fail("schedule points to an unavailable routine.");
  }
  for (const r of d.mobilityRoutines)
    for (const s of r.steps)
      if (!exercises.has(s.exerciseId))
        fail(`missing mobility exercise in ${r.name}.`);
  return backup;
}
export function parseBackup(text: string): FitTrackBackup {
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES)
    throw new Error("Backup exceeds the 20 MB limit.");
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("Choose a valid FitTrack JSON backup.");
  }
  return validateBackup(value);
}
