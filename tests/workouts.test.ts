import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FitDB, seedDatabase } from "@/lib/db";
import {
  createSession,
  previousExercise,
  rebuildRecords,
  recordCandidates,
  saveSession,
  validSet,
} from "@/features/workouts/service";
import { plannedSet, routines } from "@/data/routines";
import { exercises } from "@/data/exercises";
import type { WorkoutSession, WorkoutSet } from "@/types";
let database: FitDB;
beforeEach(async () => {
  database = new FitDB(`workouts-test-${crypto.randomUUID()}`);
  await seedDatabase(database);
});
afterEach(async () => {
  await database.delete();
});
function loggedWorkout(kg = 60, reps = 6, start = Date.now()): WorkoutSession {
  const s = createSession(routines[0], exercises);
  s.startedAt = start;
  s.endedAt = start + 3600000;
  s.status = "completed";
  s.updatedAt = new Date(start + 3600000).toISOString();
  s.exercises[0].sets[0] = {
    ...s.exercises[0].sets[0],
    weightKg: kg,
    reps,
    complete: true,
    completedAt: s.updatedAt,
  };
  return s;
}
describe("local workout lifecycle", () => {
  it("seeds the program once without inventing workouts or records", async () => {
    expect(await database.sessions.count()).toBe(0);
    expect(await database.records.count()).toBe(0);
    await database.routines.update("push", { name: "My push day" });
    await seedDatabase(database);
    expect((await database.routines.get("push"))?.name).toBe("My push day");
    expect(await database.routines.count()).toBe(5);
  });
  it("starts an unfinished session with independent exercise/routine snapshots and no completed sets", () => {
    const routine = structuredClone(routines[0]),
      library = structuredClone(exercises);
    const s = createSession(routine, library);
    routine.name = "Changed";
    library[0].name = "Changed";
    expect(s.routineSnapshot.name).toBe("Push");
    expect(s.exercises[0].exercise.name).toBe("Barbell bench press");
    expect(s.status).toBe("active");
    expect(s.exercises).toHaveLength(6);
    expect(s.exercises.flatMap((e) => e.sets).some((set) => set.complete)).toBe(
      false,
    );
    expect(
      new Set(s.exercises.flatMap((e) => e.sets).map((set) => set.id)).size,
    ).toBe(19);
  });
  it("omits optional accessories from the default session", () => {
    const s = createSession(
      routines.find((r) => r.id === "upper")!,
      exercises,
    );
    expect(s.exercises).toHaveLength(6);
    expect(s.exercises.some((e) => e.optional)).toBe(false);
  });
  it("persists set edits immediately in snapshots and normalized tables, surviving database reopening", async () => {
    const s = createSession(routines[0], exercises),
      set = s.exercises[0].sets[0];
    set.weightKg = 72.5;
    set.reps = 5;
    set.rir = 2;
    set.complete = true;
    set.completedAt = new Date().toISOString();
    await saveSession(s, database);
    database.close();
    await database.open();
    expect(
      (await database.sessions.get(s.id))?.exercises[0].sets[0],
    ).toMatchObject({ weightKg: 72.5, reps: 5, complete: true });
    expect(await database.workoutSets.get(set.id)).toMatchObject({
      weightKg: 72.5,
      reps: 5,
      complete: true,
    });
    expect(
      (await database.exerciseSessions.get(s.exercises[0].id))?.exercise.name,
    ).toBe("Barbell bench press");
  });
  it("removes deleted sets from normalized storage on the same save", async () => {
    const s = createSession(routines[0], exercises);
    await saveSession(s, database);
    const removed = s.exercises[0].sets.pop()!;
    await saveSession(s, database);
    expect(await database.workoutSets.get(removed.id)).toBeUndefined();
    expect(await database.workoutSets.count()).toBe(18);
  });
  it("protects completed historical sessions from later rewrites", async () => {
    const s = loggedWorkout();
    await saveSession(s, database);
    s.name = "Overwritten";
    s.exercises[0].exercise.name = "Overwritten";
    await expect(saveSession(s, database)).rejects.toThrow(
      "Completed workouts cannot be changed",
    );
    expect((await database.sessions.get(s.id))?.name).toBe("Push");
  });
  it("rejects invalid set values before changing the existing session", async () => {
    const s = createSession(routines[0], exercises);
    await saveSession(s, database);
    s.exercises[0].sets[0].reps = 3.5;
    await expect(saveSession(s, database)).rejects.toThrow("invalid set");
    expect((await database.sessions.get(s.id))?.exercises[0].sets[0].reps).toBe(
      4,
    );
  });
  it("rejects cross-session normalized set relationships", async () => {
    const s = createSession(routines[0], exercises);
    s.exercises[0].sets[0].sessionId = "another-session";
    await expect(saveSession(s, database)).rejects.toThrow("relationships");
    expect(await database.sessions.count()).toBe(0);
  });
  it("restores previous completed working loads without leaking unfinished or warmup loads", () => {
    const prior = loggedWorkout(60);
    prior.exercises[0].sets.unshift({
      ...prior.exercises[0].sets[0],
      id: crypto.randomUUID(),
      type: "warmup",
      weightKg: 20,
    });
    prior.exercises[0].sets[2].weightKg = 999;
    prior.exercises[0].sets[2].complete = false;
    const active = createSession(routines[0], exercises);
    active.exercises[0].sets[0].weightKg = 500;
    active.exercises[0].sets[0].complete = true;
    active.startedAt = prior.startedAt + 100;
    const routine = structuredClone(routines[0]);
    routine.exercises[0].sets.unshift({
      ...plannedSet("planned-warmup", 8),
      type: "warmup",
      weightKg: 15,
    });
    const next = createSession(routine, exercises, [prior, active]);
    expect(next.exercises[0].sets[0].weightKg).toBe(15);
    expect(next.exercises[0].sets[1].weightKg).toBe(60);
    expect(next.exercises[0].sets[2].weightKg).toBe(0);
  });
  it("finds the latest completed recorded performance, ignoring a skipped latest visit", () => {
    const earlier = loggedWorkout(60, 6, 1000),
      later = loggedWorkout(65, 5, 2000),
      skipped = loggedWorkout(80, 1, 3000);
    skipped.exercises[0].sets.forEach((s) => {
      s.complete = false;
    });
    expect(
      previousExercise([earlier, later, skipped], "bench-press")?.sets[0]
        .weightKg,
    ).toBe(65);
    expect(
      previousExercise([earlier, later, skipped], "missing"),
    ).toBeUndefined();
  });
});
describe("personal records", () => {
  it("does not award records for unfinished workouts or warmup-only sessions", async () => {
    const active = loggedWorkout(200);
    active.status = "active";
    delete active.endedAt;
    await saveSession(active, database);
    const warmup = loggedWorkout(150);
    warmup.exercises[0].sets[0].type = "warmup";
    await saveSession(warmup, database);
    await rebuildRecords(database);
    expect(await database.records.count()).toBe(0);
  });
  it("preserves real record achievements while skipping ties and regressions", async () => {
    for (const s of [
      loggedWorkout(60, 6, 1000),
      loggedWorkout(60, 6, 2000),
      loggedWorkout(55, 5, 3000),
      loggedWorkout(65, 6, 4000),
    ])
      await saveSession(s, database);
    await rebuildRecords(database);
    const records = await database.records
      .where("exerciseId")
      .equals("bench-press")
      .toArray();
    expect(
      records
        .filter((r) => r.metric === "weight")
        .sort((a, b) => a.achievedAt.localeCompare(b.achievedAt))
        .map((r) => r.value),
    ).toEqual([60, 65]);
    expect(
      records.filter((r) => r.metric === "reps").map((r) => r.value),
    ).toEqual([6]);
    expect(
      records.some((r) => r.metric === "estimated1rm" && r.value === 78),
    ).toBe(true);
  });
  it("does not treat assistance as lifted load or compute a bodyweight 1RM", () => {
    const s = loggedWorkout(40);
    s.exercises[0].exercise.measurement = "assisted";
    expect(recordCandidates(s)).toEqual([]);
    s.exercises[0].exercise.measurement = "bodyweight";
    const records = recordCandidates(s);
    expect(records.map((r) => r.metric)).toEqual(["reps"]);
  });
  it("records timed/distance efforts in their own metrics", () => {
    const s = loggedWorkout();
    s.exercises[0].exercise.measurement = "distance";
    s.exercises[0].sets[0].seconds = 60;
    s.exercises[0].sets[0].distanceM = 250;
    expect(recordCandidates(s).map((r) => [r.metric, r.value])).toEqual([
      ["seconds", 60],
      ["distance", 250],
    ]);
  });
});
describe("set validation", () => {
  it("accepts editable unloaded plans and integer repetitions", () => {
    const set = createSession(routines[0], exercises).exercises[0].sets[0];
    expect(validSet(set)).toBe(true);
  });
  it.each([
    { weightKg: -1 },
    { weightKg: Infinity },
    { reps: 2.5 },
    { maxReps: NaN },
    { maxReps: -1 },
    { rir: 11 },
    { seconds: -1 },
    { distanceM: Infinity },
    { side: "invalid" as WorkoutSet["side"] },
    { type: "invalid" as WorkoutSet["type"] },
  ])("rejects invalid values %j", (patch) => {
    const s = createSession(routines[0], exercises).exercises[0].sets[0];
    expect(validSet({ ...s, ...patch })).toBe(false);
  });
});
describe("schema migrations", () => {
  it("upgrades v1 sessions to v2 without replacing historical exercise data", async () => {
    const name = `migration-${crypto.randomUUID()}`,
      legacy = new Dexie(name);
    const schema = Object.fromEntries(
      database.tables
        .filter((t) => t.name !== "guides")
        .map((t) => [
          t.name,
          [t.schema.primKey.src, ...t.schema.indexes.map((i) => i.src)].join(
            ",",
          ),
        ]),
    );
    legacy.version(1).stores(schema);
    await legacy.open();
    const session = loggedWorkout();
    const old: Record<string, unknown> = { ...session };
    delete old.warmupComplete;
    delete old.cooldownComplete;
    await legacy.table("sessions").put(old);
    legacy.close();
    const upgraded = new FitDB(name);
    try {
      await upgraded.open();
      const restored = await upgraded.sessions.get(session.id);
      expect(upgraded.verno).toBe(2);
      expect(restored?.warmupComplete).toBe(false);
      expect(restored?.cooldownComplete).toBe(false);
      expect(restored?.exercises[0].sets[0].weightKg).toBe(60);
      expect(await upgraded.guides.count()).toBe(0);
    } finally {
      await upgraded.delete();
    }
  });
});
