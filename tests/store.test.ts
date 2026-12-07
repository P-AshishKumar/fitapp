import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { useApp } from "@/stores/app";
import { timerRemaining } from "@/lib/calculations";
beforeEach(async () => {
  await db.delete();
  await db.open();
  await useApp.getState().load();
});
afterEach(async () => {
  vi.restoreAllMocks();
  await db.delete();
});
describe("persisted app actions", () => {
  it("returns one unfinished session even when start is triggered twice", async () => {
    const app = useApp.getState(),
      routine = app.routines[0];
    const [first, second] = await Promise.all([
      app.start(routine),
      app.start(routine),
    ]);
    expect(first).toBe(second);
    expect(await db.sessions.count()).toBe(1);
  });
  it("serializes rapid edits so neighboring fields do not overwrite each other", async () => {
    const app = useApp.getState(),
      id = await app.start(app.routines[0]);
    await Promise.all([
      app.mutateSession(id, (s) => {
        s.exercises[0].sets[0].weightKg = 70;
      }),
      app.mutateSession(id, (s) => {
        s.exercises[0].sets[0].reps = 6;
      }),
      app.mutateSession(id, (s) => {
        s.exercises[0].notes = "Controlled technique";
      }),
    ]);
    const restored = await db.sessions.get(id);
    expect(restored?.exercises[0].sets[0]).toMatchObject({
      weightKg: 70,
      reps: 6,
    });
    expect(restored?.exercises[0].notes).toBe("Controlled technique");
  });
  it("persists unit preference without changing recorded canonical loads", async () => {
    const app = useApp.getState(),
      id = await app.start(app.routines[0]);
    await app.mutateSession(id, (s) => {
      s.exercises[0].sets[0].weightKg = 70;
    });
    await app.setSettings({ unit: "lb" });
    await app.load();
    expect(useApp.getState().settings.unit).toBe("lb");
    expect((await db.sessions.get(id))?.exercises[0].sets[0].weightKg).toBe(70);
  });
  it("pauses, adjusts, resumes, and reloads an absolute rest timer", async () => {
    const app = useApp.getState(),
      id = await app.start(app.routines[0]);
    const now = vi.spyOn(Date, "now").mockReturnValue(1000);
    await app.startRest(90, id);
    expect((await db.timers.get("rest"))?.endsAt).toBe(91000);
    now.mockReturnValue(31000);
    await app.editTimer("pause");
    expect(useApp.getState().timer).toMatchObject({
      status: "paused",
      pausedRemaining: 60,
    });
    now.mockReturnValue(131000);
    await app.editTimer(15);
    expect(timerRemaining(useApp.getState().timer!, Date.now())).toBe(75);
    await app.editTimer(-15);
    await app.editTimer(30);
    await app.editTimer("resume");
    expect(useApp.getState().timer).toMatchObject({
      status: "running",
      endsAt: 221000,
    });
    now.mockReturnValue(151000);
    await app.load();
    expect(timerRemaining(useApp.getState().timer!, Date.now())).toBe(70);
    await app.editTimer("skip");
    expect(timerRemaining(useApp.getState().timer!, Date.now())).toBe(0);
  });
  it("finishes a session atomically, retaining history and clearing its timer", async () => {
    const app = useApp.getState(),
      id = await app.start(app.routines[0]);
    await app.mutateSession(id, (s) => {
      const set = s.exercises[0].sets[0];
      set.complete = true;
      set.completedAt = new Date().toISOString();
      set.weightKg = 60;
      set.reps = 6;
    });
    await app.startRest(90, id);
    await app.completeWorkout(id);
    expect((await db.sessions.get(id))?.status).toBe("completed");
    expect(await db.timers.count()).toBe(0);
    expect(await db.records.count()).toBeGreaterThan(0);
    await expect(
      app.mutateSession(id, (s) => {
        s.name = "Change";
      }),
    ).rejects.toThrow("no longer editable");
  });
});
