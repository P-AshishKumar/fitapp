import { describe, expect, it } from "vitest";
import {
  advancePelvic,
  defaultPelvicConfig,
  elapsedActiveMs,
  pauseGuide,
  pelvicPhases,
  remainingSeconds,
  startGuide,
  validPelvicConfig,
  type GuideRuntime,
} from "../src/features/recovery/timing";
const base = (): GuideRuntime => ({
  id: "test",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  routineId: "test",
  index: 0,
  completed: [],
  remaining: 120,
  endsAt: null,
  running: false,
  startedAt: 1000,
  elapsedMs: 0,
  runStartedAt: null,
  repetitions: 0,
});
describe("guided recovery timing", () => {
  it("uses absolute deadlines and preserves remaining time through pause and resume", () => {
    const started = startGuide(base(), 1000);
    expect(started.endsAt).toBe(121000);
    expect(remainingSeconds(started, 11000)).toBe(110);
    const paused = pauseGuide(started, 11500);
    expect(paused.remaining).toBe(110);
    expect(paused.elapsedMs).toBe(10500);
    expect(remainingSeconds(paused, 90000)).toBe(110);
    const resumed = startGuide(paused, 100000);
    expect(resumed.endsAt).toBe(210000);
    expect(elapsedActiveMs(resumed, 110000)).toBe(20500);
  });
  it("caps credited active time at the end of a step after a suspended tab returns", () => {
    const started = startGuide(base(), 1000);
    const stopped = pauseGuide(started, 900000);
    expect(stopped.remaining).toBe(0);
    expect(stopped.elapsedMs).toBe(120000);
  });
  it("does not run a completed interval without resetting it", () => {
    const stopped = { ...base(), remaining: 0 };
    expect(startGuide(stopped, 1000).running).toBe(false);
  });
});
describe("pelvic floor phases", () => {
  it("provides gentle defaults with full relaxation between every hold", () => {
    const phases = pelvicPhases(defaultPelvicConfig);
    expect(phases[0]).toMatchObject({ name: "Breathe", seconds: 120 });
    expect(phases.at(-1)).toMatchObject({ name: "Rest", seconds: 120 });
    expect(phases.filter((p) => p.contractionCompleted)).toHaveLength(10);
    for (let i = 0; i < phases.length; i++)
      if (phases[i].name === "Hold")
        expect(phases[i + 1]).toMatchObject({ name: "Relax", seconds: 8 });
  });
  it("excludes all contractions and holds in relaxation-only mode", () => {
    const phases = pelvicPhases({
      ...defaultPelvicConfig,
      relaxationOnly: true,
      quickContractions: 5,
    });
    expect(phases.map((p) => p.name)).toEqual(["Breathe", "Rest"]);
    expect(phases.some((p) => p.contractionCompleted)).toBe(false);
  });
  it("catches up elapsed phases from an absolute timestamp without counting paused time", () => {
    const phases = pelvicPhases({
      ...defaultPelvicConfig,
      breathingSeconds: 30,
      contractions: 1,
      holdSeconds: 3,
      relaxSeconds: 5,
      finishSeconds: 30,
    });
    const initial = startGuide({ ...base(), remaining: 30 }, 1000);
    const advanced = advancePelvic(initial, phases, 36000);
    expect(advanced.index).toBe(3);
    expect(advanced.completed).toEqual([0, 1, 2]);
    expect(remainingSeconds(advanced, 36000)).toBe(4);
    expect(elapsedActiveMs(advanced, 36000)).toBe(35000);
    const paused = pauseGuide(advanced, 36000);
    expect(advancePelvic(paused, phases, 90000)).toEqual(paused);
  });
  it("finishes at the true end and records each completed phase once", () => {
    const phases = pelvicPhases({
      ...defaultPelvicConfig,
      relaxationOnly: true,
      breathingSeconds: 30,
      finishSeconds: 30,
    });
    const initial = startGuide({ ...base(), remaining: 30 }, 1000);
    const complete = advancePelvic(initial, phases, 900000);
    expect(complete.index).toBe(2);
    expect(complete.completed).toEqual([0, 1]);
    expect(complete.running).toBe(false);
    expect(complete.remaining).toBe(0);
    expect(complete.elapsedMs).toBe(60000);
    expect(advancePelvic(complete, phases, 900001)).toEqual(complete);
  });
  it("validates conservative configurable ranges", () => {
    expect(validPelvicConfig(defaultPelvicConfig)).toBe(true);
    expect(validPelvicConfig({ ...defaultPelvicConfig, holdSeconds: 30 })).toBe(
      false,
    );
    expect(
      validPelvicConfig({ ...defaultPelvicConfig, contractions: NaN }),
    ).toBe(false);
    expect(validPelvicConfig({ ...defaultPelvicConfig, relaxSeconds: 2 })).toBe(
      false,
    );
  });
});
