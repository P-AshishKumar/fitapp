import { describe, expect, it } from "vitest";
import { createSession } from "@/features/workouts/service";
import { exercises } from "@/data/exercises";
import { routines } from "@/data/routines";
import {
  elapsedSeconds,
  estimated1RM,
  loadedVolume,
  progression,
  rampUp,
  sessionVolume,
  timerRemaining,
  toDisplay,
  toKg,
} from "@/lib/calculations";
import type { WorkoutSet } from "@/types";
const example = () => createSession(routines[0], exercises);
function working(overrides: Partial<WorkoutSet> = {}): WorkoutSet {
  return {
    ...example().exercises[0].sets[0],
    weightKg: 60,
    reps: 12,
    maxReps: 12,
    rir: 2,
    complete: true,
    ...overrides,
  };
}
describe("canonical weight conversion", () => {
  it("converts kilograms to pounds without changing canonical storage", () => {
    const kg = 100;
    expect(toDisplay(kg, "lb")).toBe(220.46);
    expect(toKg(220.46226218, "lb")).toBeCloseTo(100, 8);
    expect(toDisplay(kg, "kg")).toBe(100);
    expect(kg).toBe(100);
  });
  it("round trips realistic displayed weights within display precision", () => {
    for (const kg of [0, 1.25, 22.5, 67.5, 142.5])
      expect(Math.abs(toKg(toDisplay(kg, "lb"), "lb") - kg)).toBeLessThan(
        0.003,
      );
  });
});
describe("recorded external training volume", () => {
  it("counts completed working/drop/failure loads while excluding warmups and incomplete sets", () => {
    const e = example().exercises[0];
    e.sets = [
      working({ weightKg: 50, reps: 6 }),
      working({ weightKg: 40, reps: 8, type: "drop" }),
      working({ weightKg: 30, reps: 10, type: "failure" }),
      working({ weightKg: 100, reps: 10, type: "warmup" }),
      working({ weightKg: 100, reps: 10, complete: false }),
    ];
    expect(loadedVolume(e)).toBe(920);
  });
  it("keeps bodyweight, assistance, time and distance separate from load volume", () => {
    const e = example().exercises[0];
    e.sets = [working()];
    for (const measurement of [
      "bodyweight",
      "assisted",
      "time",
      "distance",
    ] as const) {
      e.exercise.measurement = measurement;
      expect(loadedVolume(e)).toBe(0);
    }
    e.exercise.measurement = "weighted-bodyweight";
    expect(loadedVolume(e)).toBe(720);
  });
  it("sums actual exercise volume in a session", () => {
    const s = example();
    s.exercises[0].sets = [working({ weightKg: 50, reps: 5 })];
    s.exercises[1].sets = [working({ weightKg: 20, reps: 10 })];
    expect(sessionVolume(s)).toBe(450);
  });
});
describe("conservative double progression", () => {
  it("suggests a small increase only after every working set reaches the target with RIR", () => {
    const sets = [
      working(),
      working(),
      working(),
      working({ type: "warmup", reps: 5, weightKg: 20 }),
    ];
    expect(progression(sets)).toMatchObject({ ready: true, suggestedKg: 62.5 });
    expect(sets[0].weightKg).toBe(60);
  });
  it.each([
    { reps: 11 },
    { complete: false },
    { rir: 0 },
    { type: "failure" as const },
    { weightKg: 0 },
    { maxReps: 0, reps: 0 },
    { maxReps: NaN },
    { reps: 12.5 },
    { rir: Infinity },
  ])("withholds an increase for %j", (patch) => {
    expect(progression([working(), working(patch)])).toMatchObject({
      ready: false,
      suggestedKg: 60,
    });
  });
  it("does not progress mismatched loads or an empty session", () => {
    expect(progression([working(), working({ weightKg: 65 })]).ready).toBe(
      false,
    );
    expect(progression([])).toMatchObject({ ready: false, suggestedKg: 0 });
  });
  it("withholds invalid or excessive increments", () => {
    for (const increment of [-2.5, 0, Infinity, 20])
      expect(progression([working()], increment).ready).toBe(false);
  });
});
describe("estimated 1RM and preparation", () => {
  it("uses an explicitly estimated Epley calculation for supported reps", () => {
    expect(estimated1RM(60, 5)).toBe(70);
    expect(estimated1RM(100, 1)).toBeCloseTo(103.333, 2);
  });
  it("does not estimate unsupported, fractional, or invalid efforts", () => {
    for (const [kg, reps] of [
      [0, 5],
      [60, 0],
      [60, 13],
      [60, 1.5],
      [Infinity, 5],
      [NaN, 5],
      [60, NaN],
    ])
      expect(estimated1RM(kg, reps)).toBe(0);
  });
  it("builds configurable example ramp-up sets in canonical units", () => {
    expect(rampUp(100)).toEqual([
      { percent: 40, weightKg: 40, reps: 10 },
      { percent: 60, weightKg: 60, reps: 5 },
      { percent: 80, weightKg: 80, reps: 3 },
      { percent: 90, weightKg: 90, reps: 1 },
    ]);
    expect(rampUp(100, [30, 70]).map((s) => s.weightKg)).toEqual([30, 70]);
  });
});
describe("timestamp-based timers", () => {
  it("recalculates rest after a long background suspension", () => {
    const t = { status: "running", endsAt: 91000 };
    expect(timerRemaining(t, 1000)).toBe(90);
    expect(timerRemaining(t, 31250)).toBe(60);
    expect(timerRemaining(t, 200000)).toBe(0);
  });
  it("keeps paused remaining time stable and completed timers at zero", () => {
    expect(
      timerRemaining(
        { status: "paused", pausedRemaining: 42, endsAt: 90000 },
        500000,
      ),
    ).toBe(42);
    expect(timerRemaining({ status: "done", endsAt: 90000 }, 1)).toBe(0);
  });
  it("excludes pauses and freezes elapsed session duration at pause or finish", () => {
    const s = example();
    s.startedAt = 1000;
    s.pausedMs = 20000;
    expect(elapsedSeconds(s, 121000)).toBe(100);
    s.pausedAt = 61000;
    expect(elapsedSeconds(s, 999000)).toBe(40);
    delete s.pausedAt;
    s.endedAt = 181000;
    expect(elapsedSeconds(s, 999000)).toBe(160);
  });
  it("clamps inconsistent timestamps to a nonnegative elapsed duration", () => {
    const s = example();
    s.startedAt = 1000;
    s.pausedMs = 10000;
    expect(elapsedSeconds(s, 2000)).toBe(0);
  });
});
