import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FitDB, seedDatabase } from "@/lib/db";
import {
  createBackup,
  restoreBackup,
  clearLocalData,
  csvCell,
  workoutCSV,
} from "@/lib/storage/backup";
import { parseBackup, validateBackup } from "@/lib/validation/backup";
import { createSession, saveSession } from "@/features/workouts/service";
import { downloadAnimation } from "@/lib/storage/animation-cache";
import { routines } from "@/data/routines";
import { exercises, animations } from "@/data/exercises";
import { prepareCloudBackup, mergeLocalPelvic } from "@/lib/sync/cloud-backup";
let database: FitDB;
beforeEach(async () => {
  database = new FitDB(`backup-test-${crypto.randomUUID()}`);
  await seedDatabase(database);
});
afterEach(async () => {
  await database.delete();
});
async function completedWorkout() {
  const s = createSession(routines[0], exercises);
  s.status = "completed";
  s.endedAt = Date.now();
  s.exercises[0].sets[0] = {
    ...s.exercises[0].sets[0],
    weightKg: 60,
    reps: 6,
    complete: true,
    completedAt: new Date().toISOString(),
  };
  await saveSession(s, database);
  return s;
}
describe("private backup and restore", () => {
  it("keeps pelvic floor history and preference local when backing up and restoring", async () => {
    const now = new Date().toISOString();
    await database.pelvicSessions.put({ id: "private", createdAt: now, updatedAt: now, duration: 60, contractions: 3, relaxationOnly: true });
    await database.settings.update("settings", { relaxationOnly: true });
    const local = await createBackup(database);
    const cloud = prepareCloudBackup(local);
    expect(cloud.data.pelvicSessions).toEqual([]);
    expect(cloud.data.settings[0].relaxationOnly).toBe(false);
    const merged = mergeLocalPelvic(cloud, local);
    expect(merged.data.pelvicSessions).toEqual(local.data.pelvicSessions);
    expect(merged.data.settings[0].relaxationOnly).toBe(true);
  });
  it("exports the seeded catalog with empty personal history", async () => {
    const b = await createBackup(database);
    expect(b.version).toBe(2);
    expect(b.data.routines).toHaveLength(5);
    expect(b.data.exercises.length).toBeGreaterThan(70);
    expect(b.data.sessions).toEqual([]);
    expect(b.data.records).toEqual([]);
    expect(parseBackup(JSON.stringify(b))).toEqual(b);
  });
  it("restores snapshots, normalized sets, and independently recalculated records", async () => {
    const s = await completedWorkout();
    const b = await createBackup(database);
    await clearLocalData(database);
    expect(await database.sessions.count()).toBe(0);
    await restoreBackup(b, database);
    expect(
      (await database.sessions.get(s.id))?.exercises[0].sets[0].weightKg,
    ).toBe(60);
    expect(await database.workoutSets.count()).toBe(
      s.exercises.flatMap((e) => e.sets).length,
    );
    expect(await database.records.count()).toBeGreaterThan(0);
  });
  it("validates the complete payload before deleting any existing data", async () => {
    await completedWorkout();
    const b = await createBackup(database);
    const bad = structuredClone(b);
    bad.data.sessions[0].exercises[0].sets[0].weightKg = -10;
    await expect(restoreBackup(bad, database)).rejects.toThrow(
      "Invalid backup",
    );
    expect(await database.sessions.count()).toBe(1);
    expect(
      (await database.sessions.toArray())[0].exercises[0].sets[0].weightKg,
    ).toBe(60);
  });
  it("rolls back a restore if a database write fails", async () => {
    await completedWorkout();
    const backup = await createBackup(database);
    const now = new Date().toISOString();
    await database.measurements.put({
      id: "retain-on-failure",
      createdAt: now,
      updatedAt: now,
      date: "2026-01-01",
      weightKg: 82,
    });
    const fail = () => {
      throw new Error("Simulated storage failure");
    };
    database.sessions.hook("creating", fail);
    try {
      await expect(restoreBackup(backup, database)).rejects.toThrow(
        "Simulated storage failure",
      );
    } finally {
      database.sessions.hook("creating").unsubscribe(fail);
    }
    expect(await database.measurements.get("retain-on-failure")).toBeDefined();
    expect(await database.sessions.count()).toBe(1);
  });
  it("rejects malformed JSON and unsupported versions", async () => {
    expect(() => parseBackup("{bad")).toThrow("valid FitTrack JSON");
    const b = await createBackup(database);
    expect(() => validateBackup({ ...b, version: 999 })).toThrow(
      "Invalid backup",
    );
  });
  it("rejects duplicate identifiers and orphaned plan references", async () => {
    const b = await createBackup(database);
    b.data.exercises.push(b.data.exercises[0]);
    expect(() => validateBackup(b)).toThrow("duplicate IDs");
    b.data.exercises.pop();
    b.data.routines[0].exercises[0].exerciseId = "missing";
    expect(() => validateBackup(b)).toThrow("missing exercise");
  });
  it("rejects disagreeing normalized workout data", async () => {
    await completedWorkout();
    const b = await createBackup(database);
    b.data.workoutSets[0].weightKg = 123;
    expect(() => validateBackup(b)).toThrow("tables disagree");
  });
  it("rejects unverified offline media and network asset injection", async () => {
    const b = await createBackup(database);
    b.data.animations[0].offlineAllowed = true;
    expect(() => validateBackup(b)).toThrow("verified licensing");
    const clean = await createBackup(database);
    expect(() =>
      validateBackup({
        ...clean,
        data: {
          ...clean.data,
          animations: [
            {
              ...clean.data.animations[0],
              mp4: "https://unapproved.example/video.mp4",
            },
            ...clean.data.animations.slice(1),
          ],
        },
      }),
    ).toThrow("safe local paths");
  });
  it("retains historical exercise information after source changes", async () => {
    const s = await completedWorkout();
    await database.exercises.update("bench-press", { name: "Renamed today" });
    await database.routines.update("push", { name: "Edited program" });
    const b = await createBackup(database);
    const old = b.data.sessions.find((x) => x.id === s.id)!;
    expect(old.exercises[0].exercise.name).toBe("Barbell bench press");
    expect(old.routineSnapshot.name).toBe("Push");
  });
  it("preserves unfinished sessions and persistent timer timestamps", async () => {
    const s = createSession(routines[0], exercises);
    await saveSession(s, database);
    const now = new Date().toISOString();
    await database.timers.put({
      id: "rest",
      createdAt: now,
      updatedAt: now,
      kind: "rest",
      sessionId: s.id,
      status: "paused",
      duration: 90,
      endsAt: Date.now() + 90000,
      pausedRemaining: 42,
    });
    const b = await createBackup(database);
    await restoreBackup(b, database);
    expect((await database.timers.get("rest"))?.pausedRemaining).toBe(42);
    expect((await database.sessions.get(s.id))?.status).toBe("active");
  });
  it("preserves guided timer runtime and pelvic configuration", async () => {
    const now = new Date().toISOString();
    const config = {
      breathingSeconds: 120,
      holdSeconds: 4,
      relaxSeconds: 8,
      contractions: 10,
      finishSeconds: 120,
      quickContractions: 0,
      relaxationOnly: true,
    };
    await database.table("guides").put({
      id: "pelvic-guide",
      createdAt: now,
      updatedAt: now,
      routineId: "pelvic-floor",
      index: 0,
      completed: [],
      remaining: 120,
      endsAt: null,
      running: false,
      startedAt: Date.now(),
      elapsedMs: 5000,
      runStartedAt: null,
      repetitions: 0,
      pelvicConfig: config,
    });
    const backup = await createBackup(database);
    expect(backup.data.guides[0].pelvicConfig).toEqual(config);
    await restoreBackup(backup, database);
    expect((await database.table("guides").get("pelvic-guide")).elapsedMs).toBe(
      5000,
    );
  });
  it("clears private records while resetting the default program", async () => {
    await completedWorkout();
    await clearLocalData(database);
    expect(await database.sessions.count()).toBe(0);
    expect(await database.workoutSets.count()).toBe(0);
    expect(await database.routines.count()).toBe(5);
    expect((await database.settings.get("settings"))?.unit).toBe("kg");
  });
});
describe("CSV and media safety", () => {
  it("quotes commas, quotes, and spreadsheet formula prefixes", () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell('=HYPERLINK("evil")')).toContain("'=HYPERLINK");
    expect(csvCell("  +SUM(A1)")).toBe('"\'  +SUM(A1)"');
  });
  it("exports only completed recorded sets with canonical units", async () => {
    const s = await completedWorkout();
    s.name = "=unsafe";
    const active = createSession(routines[1], exercises);
    const csv = workoutCSV([s, active]);
    expect(csv).toContain("Weight kg");
    expect(csv).toContain("'=unsafe");
    expect(csv).toContain("60");
    expect(csv.split("\r\n")).toHaveLength(2);
  });
  it("does not fetch unavailable or unverified demonstrations", async () => {
    await expect(downloadAnimation(animations[0])).rejects.toThrow(
      "not licensed",
    );
  });
});
