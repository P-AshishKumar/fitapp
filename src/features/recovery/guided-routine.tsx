"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
} from "lucide-react";
import { AnimationPlayer } from "@/components/exercise/animation-player";
import { Badge, Button, Card, Progress } from "@/components/ui";
import { db } from "@/lib/db";
import { clock, stamp, uid } from "@/lib/utils";
import { useApp } from "@/stores/app";
import type { MobilityRoutine } from "@/types";
import {
  elapsedActiveMs,
  pauseGuide,
  remainingSeconds,
  startGuide,
  type GuideRuntime,
} from "./timing";
import { enableCues, playCue } from "./cues";
interface Props {
  routine: MobilityRoutine;
  onComplete?: () => void | Promise<void>;
  onClose?: () => void;
  record?: "mobility" | "recovery" | "none";
}
export function GuidedRoutine({
  routine,
  onComplete,
  onClose,
  record = "mobility",
}: Props) {
  const exercises = useApp((s) => s.exercises),
    settings = useApp((s) => s.settings),
    run = useApp((s) => s.run),
    load = useApp((s) => s.load),
    toast = useApp((s) => s.toast);
  const [progress, setProgress] = useState<GuideRuntime | null>(null),
    [now, setNow] = useState(() => Date.now()),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(false);
  const progressRef = useRef<GuideRuntime | null>(null),
    writeQueue = useRef<Promise<unknown>>(Promise.resolve());
  const key = `guided:${routine.id}`,
    routineId = routine.id,
    totalSteps = routine.steps.length,
    firstSeconds = routine.steps[0]?.seconds ?? 0;
  const persist = useCallback(async (next: GuideRuntime) => {
    next.updatedAt = stamp();
    const previous = progressRef.current;
    progressRef.current = next;
    const pending = writeQueue.current.then(() => db.guides.put(next));
    writeQueue.current = pending.catch(() => {});
    try {
      await pending;
      setProgress(next);
    } catch (error) {
      progressRef.current = previous;
      throw error;
    }
  }, []);
  useEffect(() => {
    let live = true;
    void run(async () => {
      const saved = (await db.guides.get(key)) as GuideRuntime | undefined;
      const now = Date.now();
      const initial: GuideRuntime =
        saved && saved.index < totalSteps
          ? {
              ...saved,
              elapsedMs: saved.elapsedMs ?? 0,
              runStartedAt: saved.runStartedAt ?? null,
              repetitions: saved.repetitions ?? 0,
            }
          : {
              id: key,
              createdAt: stamp(),
              updatedAt: stamp(),
              routineId,
              index: 0,
              completed: [],
              remaining: firstSeconds,
              endsAt: null,
              running: false,
              startedAt: now,
              elapsedMs: 0,
              runStartedAt: null,
              repetitions: 0,
            };
      if (live) {
        progressRef.current = initial;
        setProgress(initial);
        setSaved(false);
      }
    });
    return () => {
      live = false;
    };
  }, [key, routineId, totalSteps, firstSeconds, run]);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    const tick = () => setNow(Date.now());
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  useEffect(() => {
    const current = progressRef.current;
    if (current?.running && remainingSeconds(current, now) === 0) {
      const next = pauseGuide(current, now);
      void run(async () => {
        await persist(next);
        playCue(settings.sound, settings.vibration);
      });
    }
  }, [now, persist, run, settings.sound, settings.vibration]);
  const update = async (fn: (current: GuideRuntime) => GuideRuntime) => {
    const current = progressRef.current;
    if (!current) return;
    setBusy(true);
    await run(async () => persist(fn(current)));
    setBusy(false);
  };
  const finish = async () => {
    const current = progressRef.current;
    if (!current || saved) return;
    setBusy(true);
    await run(async () => {
      const final = pauseGuide(current);
      const entity = {
        id: uid(),
        createdAt: stamp(),
        updatedAt: stamp(),
        name: routine.name,
        duration: Math.round(elapsedActiveMs(final) / 1000),
        completedSteps: final.completed.length,
      };
      await writeQueue.current;
      await db.transaction(
        "rw",
        [db.guides, db.mobilitySessions, db.recoverySessions],
        async () => {
          if (record === "mobility")
            await db.mobilitySessions.put({ ...entity, routineId: routine.id });
          if (record === "recovery") await db.recoverySessions.put(entity);
          await db.guides.delete(key);
        },
      );
      setSaved(true);
      setProgress(final);
      progressRef.current = final;
      await load();
      if (final.completed.length === routine.steps.length) await onComplete?.();
      toast(
        `${routine.name} saved · ${final.completed.length} of ${routine.steps.length} steps completed.`,
      );
    });
    setBusy(false);
  };
  if (!progress)
    return (
      <p className="text-muted py-6" role="status">
        Opening your guided routine…
      </p>
    );
  const step = routine.steps[progress.index],
    exercise = exercises.find((e) => e.id === step?.exerciseId),
    remaining = remainingSeconds(progress, now),
    complete = progress.completed.includes(progress.index);
  if (!step) return <p>No steps have been added to this routine.</p>;
  return (
    <div className="space-y-5" data-testid="guided-routine">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge>{record === "none" ? "Guided session" : routine.category}</Badge>
        <span className="text-sm text-muted">
          {progress.index + 1} / {routine.steps.length} ·{" "}
          {progress.completed.length} complete
        </span>
      </div>
      <Progress
        value={(progress.completed.length / routine.steps.length) * 100}
      />
      {exercise && (
        <>
          <AnimationPlayer exercise={exercise} compact />
          <div>
            <h3 className="text-xl font-semibold">{exercise.name}</h3>
            <p className="text-muted mt-2 leading-relaxed">{step.cue}</p>
            <p className="mt-2 text-sm text-muted">
              {exercise.instructions[0]}
            </p>
          </div>
        </>
      )}
      <Card className="p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-muted">
              {remaining === 0 ? "Interval complete" : "Step timer"}
            </p>
            <p
              className="text-4xl tabular-nums font-semibold mt-1"
              aria-live="off"
            >
              {clock(remaining)}
            </p>
          </div>
          <Button
            aria-label={
              progress.running ? "Pause step timer" : "Start step timer"
            }
            disabled={busy || saved || remaining === 0}
            onClick={() => {
              enableCues(settings.sound);
              void update((p) => (p.running ? pauseGuide(p) : startGuide(p)));
            }}
          >
            {progress.running ? <Pause size={20} /> : <Play size={20} />}
          </Button>
          <Button
            variant="ghost"
            aria-label="Reset step timer"
            disabled={busy || saved}
            onClick={() =>
              void update((p) => ({
                ...pauseGuide(p),
                remaining: step.seconds,
                repetitions: 0,
              }))
            }
          >
            <RotateCcw size={19} />
          </Button>
        </div>
        <p className="text-sm text-muted mt-3">
          {progress.running
            ? "Your timer continues if you leave this screen."
            : "Pause whenever you need more time."}
        </p>
      </Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-sm text-muted">
            Repetitions {step.reps ? `· target ${step.reps}` : "· optional"}
          </span>
          <div className="flex items-center gap-4 mt-2">
            <Button
              variant="secondary"
              aria-label="Subtract repetition"
              disabled={busy || saved || progress.repetitions === 0}
              onClick={() =>
                void update((p) => ({
                  ...p,
                  repetitions: Math.max(0, p.repetitions - 1),
                }))
              }
            >
              <Minus size={16} />
            </Button>
            <strong className="tabular-nums">{progress.repetitions}</strong>
            <Button
              variant="secondary"
              aria-label="Add repetition"
              disabled={busy || saved}
              onClick={() =>
                void update((p) => ({ ...p, repetitions: p.repetitions + 1 }))
              }
            >
              <Plus size={16} />
            </Button>
          </div>
        </div>
        <label className="flex items-center gap-3 cursor-pointer py-3 text-sm">
          <input
            className="h-5 w-5 accent-[#C4ED65]"
            type="checkbox"
            checked={complete}
            disabled={busy || saved}
            onChange={() =>
              void update((p) => ({
                ...p,
                completed: p.completed.includes(p.index)
                  ? p.completed.filter((i) => i !== p.index)
                  : [...p.completed, p.index],
              }))
            }
          />
          Mark step complete
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          disabled={busy || saved || progress.index === 0}
          onClick={() =>
            void update((p) => ({
              ...pauseGuide(p),
              index: p.index - 1,
              remaining: routine.steps[p.index - 1].seconds,
              repetitions: 0,
            }))
          }
        >
          <ChevronLeft size={17} />
          Previous
        </Button>
        <Button
          variant="secondary"
          disabled={
            busy || saved || progress.index === routine.steps.length - 1
          }
          onClick={() =>
            void update((p) => ({
              ...pauseGuide(p),
              index: p.index + 1,
              remaining: routine.steps[p.index + 1].seconds,
              repetitions: 0,
            }))
          }
        >
          {complete ? <ChevronRight size={17} /> : <SkipForward size={17} />}{" "}
          {complete ? "Next" : "Skip step"}
        </Button>
      </div>
      <div className="border-t border-border pt-4 flex flex-wrap items-center gap-3">
        <Button
          disabled={busy || saved || progress.completed.length === 0}
          onClick={() => void finish()}
        >
          <Check size={17} />
          {saved
            ? "Session saved"
            : progress.completed.length === routine.steps.length
              ? "Finish routine"
              : "Save completed steps"}
        </Button>
        {onClose && (
          <Button variant="ghost" onClick={onClose}>
            {saved ? "Close" : "Continue later"}
          </Button>
        )}
        <span className="text-sm text-muted">
          {clock(elapsedActiveMs(progress, now) / 1000)} active time
        </span>
      </div>
      {saved && (
        <p role="status" className="text-sm text-primary">
          Saved on this device. Skipped steps are not counted as completed.
        </p>
      )}
    </div>
  );
}
