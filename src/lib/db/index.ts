import Dexie, { type Table } from "dexie";
import type {
  Exercise,
  ExerciseAnimation,
  WorkoutRoutine,
  WorkoutSession,
  WorkoutSet,
  ExerciseSession,
  UserProfile,
  UserSettings,
  PersonalRecord,
  BodyMeasurement,
  MobilityRoutine,
  MobilitySession,
  PelvicFloorSession,
  RecoverySession,
  WorkoutSchedule,
  ActiveTimer,
  GuideProgress,
  RoutineExercise,
  PlannedSet,
} from "@/types";
import { exercises, animations, muscleGroups } from "@/data/exercises";
import { routines, schedule, mobilityRoutines } from "@/data/routines";
export class FitDB extends Dexie {
  profiles!: Table<UserProfile>;
  settings!: Table<UserSettings>;
  exercises!: Table<Exercise>;
  animations!: Table<ExerciseAnimation>;
  muscleGroups!: Table<{ id: string; name: string }>;
  routines!: Table<WorkoutRoutine>;
  routineExercises!: Table<RoutineExercise & { routineId: string }>;
  plannedSets!: Table<PlannedSet & { routineExerciseId: string }>;
  sessions!: Table<WorkoutSession>;
  exerciseSessions!: Table<ExerciseSession>;
  workoutSets!: Table<WorkoutSet>;
  records!: Table<PersonalRecord>;
  measurements!: Table<BodyMeasurement>;
  mobilityRoutines!: Table<MobilityRoutine>;
  mobilitySessions!: Table<MobilitySession>;
  pelvicSessions!: Table<PelvicFloorSession>;
  recoverySessions!: Table<RecoverySession>;
  schedule!: Table<WorkoutSchedule>;
  timers!: Table<ActiveTimer>;
  guides!: Table<GuideProgress>;
  constructor(name = "fittrack") {
    super(name);
    this.version(1).stores({
      profiles: "id",
      settings: "id",
      exercises: "id,name,category,equipment,*primaryMuscles",
      animations: "id,exerciseId",
      muscleGroups: "id",
      routines: "id,day",
      routineExercises: "id,routineId,exerciseId",
      plannedSets: "id,routineExerciseId",
      sessions: "id,status,startedAt,routineId",
      exerciseSessions: "id,sessionId",
      workoutSets: "id,sessionId,exerciseSessionId",
      records: "id,exerciseId,sessionId,achievedAt",
      measurements: "id,date",
      mobilityRoutines: "id,category",
      mobilitySessions: "id,routineId,createdAt",
      pelvicSessions: "id,createdAt",
      recoverySessions: "id,createdAt",
      schedule: "id,day",
      timers: "id,sessionId",
    });
    this.version(2)
      .stores({ guides: "id,routineId" })
      .upgrade(async (tx) => {
        await tx
          .table("sessions")
          .toCollection()
          .modify((s) => {
            s.warmupComplete ??= false;
            s.cooldownComplete ??= false;
          });
      });
  }
}
// Construction is inert: Dexie opens only in client initialization, never in a server render.
export const db = new FitDB();
export const defaultSettings: UserSettings = {
  id: "settings",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  unit: "kg",
  theme: "dark",
  defaultRest: 90,
  sound: false,
  vibration: false,
  relaxationOnly: false,
};
export async function seedDatabase(database = db) {
  await database.transaction("rw", database.tables, async () => {
    if (await database.settings.count()) return;
    await database.settings.put(defaultSettings);
    await database.profiles.put({
      id: "profile",
      name: "",
      goal: "Build strength & feel better",
      createdAt: defaultSettings.createdAt,
      updatedAt: defaultSettings.updatedAt,
    });
    await database.exercises.bulkPut(exercises);
    await database.animations.bulkPut(animations);
    await database.muscleGroups.bulkPut(
      muscleGroups.map((name) => ({ id: name, name })),
    );
    await database.routines.bulkPut(routines);
    for (const r of routines) {
      for (const e of r.exercises) {
        const id = `${r.id}-${e.id}`;
        await database.routineExercises.put({ ...e, id, routineId: r.id });
        await database.plannedSets.bulkPut(
          e.sets.map((s) => ({
            ...s,
            id: `${r.id}-${s.id}`,
            routineExerciseId: id,
          })),
        );
      }
    }
    await database.schedule.bulkPut(schedule);
    await database.mobilityRoutines.bulkPut(mobilityRoutines);
  });
}
