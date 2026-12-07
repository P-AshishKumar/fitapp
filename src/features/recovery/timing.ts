import type { GuideProgress } from "@/types";
export interface GuideRuntime extends GuideProgress {
  elapsedMs: number;
  runStartedAt: number | null;
  repetitions: number;
  pelvicConfig?: PelvicConfig;
}
export interface PelvicConfig {
  breathingSeconds: number;
  holdSeconds: number;
  relaxSeconds: number;
  contractions: number;
  finishSeconds: number;
  quickContractions: number;
  relaxationOnly: boolean;
}
export interface PelvicPhase {
  name: "Breathe" | "Contract" | "Hold" | "Relax" | "Rest";
  seconds: number;
  cue: string;
  repetition: number;
  contractionCompleted?: boolean;
}
export const defaultPelvicConfig: PelvicConfig = {
  breathingSeconds: 120,
  holdSeconds: 4,
  relaxSeconds: 8,
  contractions: 10,
  finishSeconds: 120,
  quickContractions: 0,
  relaxationOnly: false,
};
export function validPelvicConfig(value: PelvicConfig): boolean {
  return (
    Number.isInteger(value.breathingSeconds) &&
    value.breathingSeconds >= 30 &&
    value.breathingSeconds <= 300 &&
    Number.isInteger(value.holdSeconds) &&
    value.holdSeconds >= 3 &&
    value.holdSeconds <= 5 &&
    Number.isInteger(value.relaxSeconds) &&
    value.relaxSeconds >= 5 &&
    value.relaxSeconds <= 10 &&
    Number.isInteger(value.contractions) &&
    value.contractions >= 1 &&
    value.contractions <= 10 &&
    Number.isInteger(value.finishSeconds) &&
    value.finishSeconds >= 30 &&
    value.finishSeconds <= 300 &&
    Number.isInteger(value.quickContractions) &&
    value.quickContractions >= 0 &&
    value.quickContractions <= 5 &&
    typeof value.relaxationOnly === "boolean"
  );
}
export function pelvicPhases(config: PelvicConfig): PelvicPhase[] {
  const phases: PelvicPhase[] = [
    {
      name: "Breathe",
      seconds: config.breathingSeconds,
      cue: "Breathe gently into your lower ribs. Let your abdomen and pelvic floor soften; do not bear down.",
      repetition: 0,
    },
  ];
  if (!config.relaxationOnly) {
    for (let n = 1; n <= config.contractions; n++)
      phases.push(
        {
          name: "Contract",
          seconds: 1,
          cue: "Gently close and lift. Keep your buttocks and thighs relaxed; keep breathing.",
          repetition: n,
        },
        {
          name: "Hold",
          seconds: config.holdSeconds,
          cue: "Keep the contraction gentle. Breathe normally; release early if this feels strained.",
          repetition: n,
          contractionCompleted: true,
        },
        {
          name: "Relax",
          seconds: config.relaxSeconds,
          cue: "Let go completely. Allow more rest if you need it; do not push downward.",
          repetition: n,
        },
      );
    for (let n = 1; n <= config.quickContractions; n++)
      phases.push(
        {
          name: "Contract",
          seconds: 1,
          cue: "One gentle lift. Continue breathing and prepare to let go completely.",
          repetition: config.contractions + n,
          contractionCompleted: true,
        },
        {
          name: "Relax",
          seconds: config.relaxSeconds,
          cue: "Release fully. Keep your abdomen, jaw and pelvic floor relaxed.",
          repetition: config.contractions + n,
        },
      );
  }
  phases.push({
    name: "Rest",
    seconds: config.finishSeconds,
    cue: "Rest supported. Breathe comfortably and let the pelvic floor soften without forcing it.",
    repetition: 0,
  });
  return phases;
}
export function remainingSeconds(
  progress: Pick<GuideRuntime, "running" | "remaining" | "endsAt">,
  now = Date.now(),
): number {
  return progress.running && progress.endsAt !== null
    ? Math.max(0, Math.ceil((progress.endsAt - now) / 1000))
    : progress.remaining;
}
export function elapsedActiveMs(
  progress: GuideRuntime,
  now = Date.now(),
): number {
  return (
    (progress.elapsedMs ?? 0) +
    (progress.running && progress.runStartedAt !== null
      ? Math.max(
          0,
          Math.min(now, progress.endsAt ?? now) - progress.runStartedAt,
        )
      : 0)
  );
}
export function pauseGuide(
  progress: GuideRuntime,
  now = Date.now(),
): GuideRuntime {
  return {
    ...progress,
    remaining: remainingSeconds(progress, now),
    elapsedMs: elapsedActiveMs(progress, now),
    runStartedAt: null,
    endsAt: null,
    running: false,
  };
}
export function startGuide(
  progress: GuideRuntime,
  now = Date.now(),
): GuideRuntime {
  if (progress.running || progress.remaining <= 0) return progress;
  return {
    ...progress,
    running: true,
    runStartedAt: now,
    endsAt: now + progress.remaining * 1000,
  };
}
// Catch up all elapsed phases after a suspended tab. Timed-out phases are credited;
// explicitly skipped phases are excluded by the caller.
export function advancePelvic(
  progress: GuideRuntime,
  phases: PelvicPhase[],
  now = Date.now(),
): GuideRuntime {
  let next = { ...progress, completed: [...progress.completed] };
  while (next.running && next.endsAt !== null && now >= next.endsAt) {
    const endedAt = next.endsAt;
    next = pauseGuide(next, endedAt);
    if (!next.completed.includes(next.index)) next.completed.push(next.index);
    if (next.index >= phases.length - 1) {
      next.index = phases.length;
      next.remaining = 0;
      break;
    }
    next.index++;
    next.remaining = phases[next.index].seconds;
    next = startGuide(next, endedAt);
  }
  return next;
}
