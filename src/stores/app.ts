"use client";
import { create } from "zustand";
import { db, defaultSettings, seedDatabase } from "@/lib/db";
import type {
  ActiveTimer,
  BodyMeasurement,
  Exercise,
  ExerciseAnimation,
  MobilityRoutine,
  MobilitySession,
  PelvicFloorSession,
  PersonalRecord,
  RecoverySession,
  UserProfile,
  UserSettings,
  WorkoutRoutine,
  WorkoutSchedule,
  WorkoutSession,
} from "@/types";
import {
  createSession,
  saveSession,
  rebuildRecords,
} from "@/features/workouts/service";
import { stamp, uid } from "@/lib/utils";
import { timerRemaining } from "@/lib/calculations";
import { resolveAnimation } from "@/lib/animations/providers";
interface AppState {
  ready: boolean;
  error: string | null;
  message: string | null;
  exercises: Exercise[];
  animations: ExerciseAnimation[];
  routines: WorkoutRoutine[];
  schedule: WorkoutSchedule[];
  sessions: WorkoutSession[];
  records: PersonalRecord[];
  measurements: BodyMeasurement[];
  mobilityRoutines: MobilityRoutine[];
  mobilitySessions: MobilitySession[];
  pelvicSessions: PelvicFloorSession[];
  recoverySessions: RecoverySession[];
  settings: UserSettings;
  profile: UserProfile | null;
  timer: ActiveTimer | null;
  load: () => Promise<void>;
  toast: (message: string) => void;
  run: <T>(action: () => Promise<T>) => Promise<T | undefined>;
  start: (routine: WorkoutRoutine) => Promise<string>;
  mutateSession: (id: string, fn: (s: WorkoutSession) => void) => Promise<void>;
  completeWorkout: (id: string) => Promise<void>;
  discard: (id: string) => Promise<void>;
  saveRoutine: (routine: WorkoutRoutine) => Promise<void>;
  setSettings: (patch: Partial<UserSettings>) => Promise<void>;
  setProfile: (patch: Partial<UserProfile>) => Promise<void>;
  startRest: (seconds: number, sessionId: string) => Promise<void>;
  editTimer: (action: "pause" | "resume" | "skip" | number) => Promise<void>;
}
let mutations: Promise<unknown> = Promise.resolve();
export function serialized<T>(fn: () => Promise<T>): Promise<T> {
  const next = mutations.then(fn, fn);
  mutations = next.catch(() => {});
  return next;
}
export const useApp = create<AppState>((set, get) => ({
  ready: false,
  error: null,
  message: null,
  exercises: [],
  animations: [],
  routines: [],
  schedule: [],
  sessions: [],
  records: [],
  measurements: [],
  mobilityRoutines: [],
  mobilitySessions: [],
  pelvicSessions: [],
  recoverySessions: [],
  settings: defaultSettings,
  profile: null,
  timer: null,
  toast: (message) => set({ message }),
  run: async (action) => {
    try {
      return await action();
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : "Unable to save. Check device storage.",
      });
      return undefined;
    }
  },
  load: async () => {
    try {
      await seedDatabase();
      const [
        exercises,
        animations,
        routines,
        schedule,
        sessions,
        records,
        measurements,
        mobilityRoutines,
        mobilitySessions,
        pelvicSessions,
        recoverySessions,
        settings,
        profile,
        timers,
      ] = await Promise.all([
        db.exercises.toArray(),
        db.animations.toArray(),
        db.routines.toArray(),
        db.schedule.toArray(),
        db.sessions.toArray(),
        db.records.toArray(),
        db.measurements.toArray(),
        db.mobilityRoutines.toArray(),
        db.mobilitySessions.toArray(),
        db.pelvicSessions.toArray(),
        db.recoverySessions.toArray(),
        db.settings.get("settings"),
        db.profiles.get("profile"),
        db.timers.toArray(),
      ]);
      set({
        ready: true,
        exercises,
        animations: animations.map(
          (animation) =>
            resolveAnimation(animation.exerciseId, animations) ?? animation,
        ),
        routines,
        schedule,
        sessions,
        records,
        measurements,
        mobilityRoutines,
        mobilitySessions,
        pelvicSessions,
        recoverySessions,
        settings: settings ?? defaultSettings,
        profile: profile ?? null,
        timer: timers[0] ?? null,
        error: null,
      });
    } catch (error) {
      set({
        error: `Local storage could not open: ${error instanceof Error ? error.message : "Unknown error"}`,
      });
    }
  },
  start: async (routine) =>
    serialized(async () => {
      const session = await db.transaction(
        "rw",
        [db.sessions, db.exerciseSessions, db.workoutSets],
        async () => {
          const existing = (await db.sessions.toArray()).find(
            (s) => s.status !== "completed",
          );
          if (existing) return existing;
          const created = createSession(
            routine,
            get().exercises,
            get().sessions,
          );
          await saveSession(created);
          return created;
        },
      );
      set({
        sessions: [
          ...get().sessions.filter((s) => s.id !== session.id),
          session,
        ],
      });
      return session.id;
    }),
  mutateSession: async (id, fn) =>
    serialized(async () => {
      const s = await db.sessions.get(id);
      if (!s || s.status === "completed")
        throw Error("This workout is no longer editable.");
      fn(s);
      s.updatedAt = stamp();
      await saveSession(s);
      set({ sessions: get().sessions.map((x) => (x.id === id ? s : x)) });
    }),
  completeWorkout: async (id) =>
    serialized(async () => {
      const s = await db.sessions.get(id);
      if (!s) throw Error("Workout not found.");
      s.endedAt = s.pausedAt ?? Date.now();
      s.status = "completed";
      s.updatedAt = stamp();
      await db.transaction(
        "rw",
        [
          db.sessions,
          db.exerciseSessions,
          db.workoutSets,
          db.records,
          db.timers,
        ],
        async () => {
          await saveSession(s);
          await db.timers.clear();
          await rebuildRecords();
        },
      );
      await get().load();
      get().toast("Workout saved. Every set counts.");
    }),
  discard: async (id) =>
    serialized(async () => {
      await db.transaction(
        "rw",
        [db.sessions, db.exerciseSessions, db.workoutSets, db.timers],
        async () => {
          await db.sessions.delete(id);
          await db.exerciseSessions.where("sessionId").equals(id).delete();
          await db.workoutSets.where("sessionId").equals(id).delete();
          await db.timers.where("sessionId").equals(id).delete();
        },
      );
      await get().load();
    }),
  saveRoutine: async (routine) => {
    routine.updatedAt = stamp();
    await db.transaction(
      "rw",
      [db.routines, db.routineExercises, db.plannedSets],
      async () => {
        const old = await db.routineExercises
          .where("routineId")
          .equals(routine.id)
          .toArray();
        for (const e of old)
          await db.plannedSets.where("routineExerciseId").equals(e.id).delete();
        await db.routineExercises
          .where("routineId")
          .equals(routine.id)
          .delete();
        await db.routines.put(routine);
        for (const e of routine.exercises) {
          const id = `${routine.id}-${e.id}`;
          await db.routineExercises.put({ ...e, id, routineId: routine.id });
          await db.plannedSets.bulkPut(
            e.sets.map((s) => ({
              ...s,
              id: `${routine.id}-${s.id}`,
              routineExerciseId: id,
            })),
          );
        }
      },
    );
    await get().load();
  },
  setSettings: async (patch) => {
    const settings = { ...get().settings, ...patch, updatedAt: stamp() };
    await db.settings.put(settings);
    set({ settings });
  },
  setProfile: async (patch) => {
    const profile = {
      id: "profile",
      createdAt: stamp(),
      name: "",
      goal: "Build strength & feel better",
      ...get().profile,
      ...patch,
      updatedAt: stamp(),
    };
    await db.profiles.put(profile);
    set({ profile });
  },
  startRest: async (seconds, sessionId) =>
    serialized(async () => {
      if (!Number.isFinite(seconds) || seconds < 0 || seconds > 864000)
        throw Error("Choose a valid rest duration.");
      const now = stamp();
      const timer: ActiveTimer = {
        id: "rest",
        createdAt: now,
        updatedAt: now,
        kind: "rest",
        sessionId,
        endsAt: Date.now() + seconds * 1000,
        duration: seconds,
        status: "running",
      };
      await db.timers.put(timer);
      set({ timer });
    }),
  editTimer: async (action) =>
    serialized(async () => {
      const current = await db.timers.get("rest");
      if (!current) return;
      const t = { ...current, updatedAt: stamp() };
      const remaining = timerRemaining(t);
      if (action === "skip") t.status = "done";
      else if (action === "pause") {
        t.pausedRemaining = remaining;
        t.status = "paused";
      } else if (action === "resume") {
        t.endsAt = Date.now() + remaining * 1000;
        t.status = "running";
        delete t.pausedRemaining;
      } else {
        const value = Math.max(0, remaining + action);
        t.duration = Math.max(t.duration, value);
        if (t.status === "paused") t.pausedRemaining = value;
        else t.endsAt = Date.now() + value * 1000;
      }
      await db.timers.put(t);
      set({ timer: t });
    }),
}));
export function newEntity() {
  const now = stamp();
  return { id: uid(), createdAt: now, updatedAt: now };
}
