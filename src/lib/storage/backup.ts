import { db, type FitDB, seedDatabase } from "@/lib/db";
import {
  backupTables,
  type FitTrackBackup,
  validateBackup,
} from "@/lib/validation/backup";
import { rebuildRecords } from "@/features/workouts/service";
import type { WorkoutSession } from "@/types";

export async function createBackup(
  database: FitDB = db,
): Promise<FitTrackBackup> {
  const data: Record<string, unknown> = {};
  await database.transaction("r", database.tables, async () => {
    for (const name of backupTables)
      data[name] = await database.table(name).toArray();
  });
  return validateBackup({
    application: "FitTrack",
    version: 2,
    exportedAt: new Date().toISOString(),
    data,
  });
}
/** Caller must present its own explicit restore confirmation before calling. */
export async function restoreBackup(input: unknown, database: FitDB = db) {
  const backup = validateBackup(input);
  await database.transaction("rw", database.tables, async () => {
    for (const table of database.tables) await table.clear();
    for (const name of backupTables)
      await database.table(name).bulkPut(backup.data[name]);
    await rebuildRecords(database);
  });
}
export async function clearLocalData(database: FitDB = db) {
  await database.transaction("rw", database.tables, async () => {
    for (const table of database.tables) await table.clear();
    await seedDatabase(database);
  });
}
export function csvCell(value: string | number) {
  let text = String(value);
  if (/^[\s]*[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}
export function workoutCSV(sessions: WorkoutSession[]) {
  const rows: (string | number)[][] = [
    [
      "Workout",
      "Started at",
      "Exercise",
      "Tracking type",
      "Set type",
      "Side",
      "Weight kg (added load or assistance as labeled)",
      "Repetitions",
      "Seconds",
      "Distance meters",
      "RIR",
      "Notes",
    ],
  ];
  for (const s of sessions.filter((s) => s.status === "completed"))
    for (const e of s.exercises)
      for (const set of e.sets.filter((set) => set.complete))
        rows.push([
          s.name,
          new Date(s.startedAt).toISOString(),
          e.exercise.name,
          e.exercise.measurement,
          set.type,
          set.side,
          set.weightKg,
          set.reps,
          set.seconds,
          set.distanceM,
          set.rir,
          e.notes,
        ]);
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}
