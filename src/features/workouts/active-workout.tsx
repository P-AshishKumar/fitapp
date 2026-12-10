"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock3,
  Dumbbell,
  Flame,
  Pause,
  Play,
  Plus,
  RefreshCw,
  SkipForward,
  Trash2,
  Trophy,
} from "lucide-react";
import { useApp } from "@/stores/app";
import { useNow } from "@/hooks/use-now";
import { clock, uid } from "@/lib/utils";
import {
  elapsedSeconds,
  isWorking,
  progression,
  rampUp,
  toDisplay,
  toKg,
} from "@/lib/calculations";
import { previousExercise, validSet } from "@/features/workouts/service";
import { primeAudio, feedback } from "@/lib/feedback";
import { AnimationPlayer } from "@/components/exercise/animation-player";
import { GuidedRoutine } from "@/features/recovery/guided-routine";
import {
  Badge,
  Button,
  Card,
  Empty,
  Field,
  Input,
  Modal,
  PageHeader,
  Progress,
  Select,
} from "@/components/ui";
import { plannedSet } from "@/data/routines";
import type {
  ExerciseSession,
  MobilityRoutine,
  WorkoutSession,
  WorkoutSet,
} from "@/types";
function SetRow({
  set,
  ex,
  session,
  number,
  onComplete,
}: {
  set: WorkoutSet;
  ex: ExerciseSession;
  session: WorkoutSession;
  number: number;
  onComplete: () => Promise<void>;
}) {
  const app = useApp(),
    unit = app.settings.unit;
  const [draft, setDraft] = useState({
    weight: String(toDisplay(set.weightKg, unit)),
    reps: String(set.reps),
    rir: String(set.rir),
    seconds: String(set.seconds),
    distance: String(set.distanceM),
  });
  const previousIndex =
    ex.sets.slice(0, number).filter((s) => s.type === set.type).length - 1;
  const prev = previousExercise(app.sessions, ex.exercise.id)?.sets.filter(
    (s) => s.complete && s.type === set.type,
  )[previousIndex];
  const draftValid =
    Object.values(draft).every(
      (v) => v.trim() !== "" && Number.isFinite(Number(v)) && Number(v) >= 0,
    ) &&
    Number.isInteger(Number(draft.reps)) &&
    Number(draft.rir) <= 10 &&
    toKg(Number(draft.weight), unit) <= 2000 &&
    Number(draft.seconds) <= 86400;
  const timed =
    ex.exercise.measurement === "time" ||
    ex.exercise.measurement === "distance";
  const bodyweight = ex.exercise.measurement === "bodyweight";
  const save = (field: keyof typeof draft, value: string) => {
    setDraft((d) => ({ ...d, [field]: value }));
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) return;
    const key = {
      weight: "weightKg",
      reps: "reps",
      rir: "rir",
      seconds: "seconds",
      distance: "distanceM",
    }[field];
    void app.run(() =>
      app.mutateSession(session.id, (s) => {
        const target = s.exercises
          .find((e) => e.id === ex.id)
          ?.sets.find((v) => v.id === set.id);
        if (target) {
          Object.assign(target, {
            [key]: field === "weight" ? toKg(n, unit) : n,
          });
          if (!validSet(target))
            throw Error(
              "Enter valid, non-negative set values. RIR must be between 0 and 10.",
            );
        }
      }),
    );
  };
  return (
    <tr className={set.complete ? "set-complete" : ""}>
      <td>
        <div className="flex flex-col gap-1">
          <Select
            className="set-type"
            aria-label={`Set ${number} type`}
            value={set.type}
            disabled={session.status === "paused"}
            onChange={(e) =>
              void app.run(() =>
                app.mutateSession(session.id, (s) => {
                  s.exercises
                    .find((x) => x.id === ex.id)!
                    .sets.find((x) => x.id === set.id)!.type = e.target
                    .value as WorkoutSet["type"];
                }),
              )
            }
          >
            <option value="working">{number}</option>
            <option value="warmup">W</option>
            <option value="drop">D</option>
            <option value="failure">F</option>
          </Select>
          {ex.exercise.unilateral && (
            <Select
              className="set-type"
              aria-label={`Set ${number} side`}
              value={set.side}
              onChange={(e) =>
                void app.run(() =>
                  app.mutateSession(session.id, (s) => {
                    s.exercises
                      .find((x) => x.id === ex.id)!
                      .sets.find((x) => x.id === set.id)!.side = e.target
                      .value as WorkoutSet["side"];
                  }),
                )
              }
            >
              <option value="both">Both</option>
              <option value="left">L</option>
              <option value="right">R</option>
            </Select>
          )}
        </div>
      </td>
      <td className="previous-cell text-xs text-muted">
        {prev
          ? timed
            ? `${prev.seconds}s`
            : `${toDisplay(prev.weightKg, unit)} × ${prev.reps}`
          : "—"}
      </td>
      <td>
        {bodyweight ? (
          <span className="text-sm text-muted">BW</span>
        ) : (
          <Input
            type="number"
            inputMode="decimal"
            min="0"
            max="4409"
            step="any"
            aria-label={`Set ${number} weight ${unit}`}
            value={draft.weight}
            disabled={set.complete || session.status === "paused"}
            onChange={(e) => save("weight", e.target.value)}
          />
        )}
      </td>
      <td>
        <Input
          type="number"
          inputMode="numeric"
          min="0"
          max={timed ? 86400 : 10000}
          aria-label={`Set ${number} ${timed ? "seconds" : "repetitions"}`}
          value={timed ? draft.seconds : draft.reps}
          disabled={set.complete || session.status === "paused"}
          onChange={(e) => save(timed ? "seconds" : "reps", e.target.value)}
        />
        {ex.exercise.measurement === "distance" && (
          <Input
            className="mt-1"
            type="number"
            min="0"
            aria-label={`Set ${number} distance meters`}
            value={draft.distance}
            disabled={set.complete}
            onChange={(e) => save("distance", e.target.value)}
          />
        )}
      </td>
      <td>
        <Input
          type="number"
          inputMode="numeric"
          min="0"
          max="10"
          aria-label={`Set ${number} RIR`}
          value={draft.rir}
          disabled={set.complete || session.status === "paused"}
          onChange={(e) => save("rir", e.target.value)}
        />
      </td>
      <td>
        <Button
          size="icon"
          variant={set.complete ? "default" : "secondary"}
          aria-label={
            set.complete
              ? `Mark set ${number} incomplete`
              : `Complete set ${number}`
          }
          disabled={
            session.status === "paused" || (!set.complete && !draftValid)
          }
          onClick={() => void app.run(onComplete)}
        >
          <Check size={19} />
        </Button>
      </td>
      <td>
        <Button
          size="icon"
          variant="ghost"
          aria-label={`Delete set ${number}`}
          onClick={() =>
            void app.run(() =>
              app.mutateSession(session.id, (s) => {
                const target = s.exercises.find((e) => e.id === ex.id)!;
                target.sets = target.sets.filter((x) => x.id !== set.id);
              }),
            )
          }
        >
          <Trash2 size={14} />
        </Button>
      </td>
    </tr>
  );
}
export function ActiveWorkout() {
  const app = useApp();
  const session = app.sessions.find((s) => s.status !== "completed");
  if (!app.ready) return null;
  if (!session)
    return (
      <>
        <PageHeader
          title="Ready when you are"
          description="Choose a workout and make a little progress today."
        />
        <Empty
          title="No workout in progress"
          description="Your unfinished workouts will stay here, even after closing the app."
          action={
            <Button asChild>
              <Link href="/workout">Choose workout</Link>
            </Button>
          }
        />
      </>
    );
  return <ActiveSession key={session.id} session={session} />;
}
function ActiveSession({ session }: { session: WorkoutSession }) {
  const app = useApp(),
    router = useRouter();
  const [current, setCurrent] = useState(0),
    [guide, setGuide] = useState<"warmup" | "cooldown" | null>(null),
    [finish, setFinish] = useState(false),
    [discard, setDiscard] = useState(false),
    [substitute, setSubstitute] = useState(false),
    [adding, setAdding] = useState(false),
    [selected, setSelected] = useState(""),
    [workingWeight, setWorkingWeight] = useState(0),
    [percents, setPercents] = useState([40, 60, 80, 90]),
    [busy, setBusy] = useState(false);
  const ex = session.exercises[Math.min(current, session.exercises.length - 1)];
  const workSets = session.exercises
      .filter((e) => !e.skipped)
      .flatMap((e) => e.sets)
      .filter(isWorking),
    done = workSets.filter((s) => s.complete).length;
  const completedExercises = session.exercises.filter(
    (e) =>
      e.skipped ||
      (e.sets.filter(isWorking).length > 0 &&
        e.sets.filter(isWorking).every((s) => s.complete)),
  ).length;
  const previous = ex
    ? previousExercise(app.sessions, ex.exercise.id)
    : undefined;
  const progress = workSets.length ? (done / workSets.length) * 100 : 0;
  const suggestion = previous && progression(previous.sets);
  const routineGuide: MobilityRoutine | undefined = guide
    ? {
        id: `${session.id}-${guide}`,
        name: guide === "warmup" ? "Prepare to move" : "A moment to cool down",
        category: guide,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
        steps: session.routineSnapshot[guide],
      }
    : undefined;
  const save = async () => {
    setBusy(true);
    try {
      await app.completeWorkout(session.id);
      router.push(`/history/${session.id}`);
    } finally {
      setBusy(false);
    }
  };
  const toggleSet = async (set: WorkoutSet) => {
    primeAudio();
    let completed = false;
    await app.mutateSession(session.id, (s) => {
      const target = s.exercises
        .find((e) => e.id === ex.id)!
        .sets.find((x) => x.id === set.id)!;
      if (!validSet(target))
        throw Error("Check the set values before completing.");
      const timed = ["time", "distance"].includes(ex.exercise.measurement);
      if (!target.complete && (timed ? target.seconds <= 0 : target.reps <= 0))
        throw Error(
          timed
            ? "Record a duration before completing this set."
            : "Record at least one repetition.",
        );
      target.complete = !target.complete;
      completed = target.complete;
      target.completedAt = target.complete
        ? new Date().toISOString()
        : undefined;
    });
    if (completed) {
      feedback(app.settings);
      const next = session.exercises[current + 1];
      const paired = ex.superset && next?.superset === ex.superset;
      await app.startRest(paired ? 0 : ex.rest, session.id);
      const best = app.records
        .filter((r) => r.exerciseId === ex.exercise.id && r.metric === "weight")
        .reduce((n, r) => Math.max(n, r.value), 0);
      if (set.type !== "warmup" && set.weightKg > best && best > 0)
        app.toast("New weight best! Keep technique first.");
      else if (paired) {
        setCurrent(current + 1);
        app.toast("Superset: continue to the paired exercise.");
      }
    }
  };
  if (!ex)
    return (
      <Empty
        title="This workout has no exercises"
        action={
          <Button
            onClick={() =>
              void app.run(async () => {
                await app.discard(session.id);
                router.push("/workout");
              })
            }
          >
            Discard empty workout
          </Button>
        }
      />
    );
  return (
    <>
      <PageHeader
        eyebrow="YOUR SESSION"
        title={`${session.name} day`}
        description="One good set at a time."
        action={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() =>
                void app.run(() =>
                  app.mutateSession(session.id, (s) => {
                    if (s.status === "active") {
                      s.status = "paused";
                      s.pausedAt = Date.now();
                    } else {
                      s.pausedMs += Date.now() - (s.pausedAt ?? Date.now());
                      s.status = "active";
                      delete s.pausedAt;
                    }
                  }),
                )
              }
            >
              {session.status === "paused" ? (
                <Play size={17} />
              ) : (
                <Pause size={17} />
              )}{" "}
              {session.status === "paused" ? "Resume" : "Pause"}
            </Button>
            <Button onClick={() => setFinish(true)} disabled={!done}>
              Finish workout
            </Button>
          </div>
        }
      />
      <SessionStats session={session} done={done} total={workSets.length} />
      {session.status === "paused" && (
        <Card className="mb-5 border-primary/30 p-4 text-sm">
          Workout paused. Resume when you’re ready; your progress is saved.
        </Card>
      )}
      <div className="mb-6 flex items-center gap-3">
        <Progress value={progress} className="flex-1" />
        <span className="text-xs text-muted whitespace-nowrap">
          {completedExercises}/{session.exercises.length} exercises
        </span>
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-5">
          <div className="flex gap-2 flex-wrap">
            <Button variant="secondary" onClick={() => setGuide("warmup")}>
              <Flame size={16} />
              {session.warmupComplete ? "Warm-up complete" : "Guided warm-up"}
            </Button>
            <Button variant="ghost" onClick={() => setGuide("cooldown")}>
              Cooldown {session.cooldownComplete && <Check size={14} />}
            </Button>
            <Select
              aria-label="Weight unit"
              className="w-24 ml-auto"
              value={app.settings.unit}
              onChange={(e) =>
                void app.run(() =>
                  app.setSettings({ unit: e.target.value as "kg" | "lb" }),
                )
              }
            >
              <option value="kg">kg</option>
              <option value="lb">lb</option>
            </Select>
          </div>
          {routineGuide && (
            <Card className="p-4 sm:p-6" data-testid="workout-guide">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">{guide === "warmup" ? "Warm-up guide" : "Cooldown guide"}</h2>
                <Button variant="ghost" size="sm" onClick={() => setGuide(null)}>Close guide</Button>
              </div>
              <GuidedRoutine
                key={routineGuide.id}
                routine={routineGuide}
                record="none"
                onClose={() => setGuide(null)}
                onComplete={async () => {
                  await app.mutateSession(session.id, (s) => {
                    if (guide === "warmup") s.warmupComplete = true;
                    else s.cooldownComplete = true;
                  });
                  setGuide(null);
                }}
              />
            </Card>
          )}
          <Card className="overflow-hidden">
            <div className="p-5 flex justify-between items-start gap-3">
              <div>
                <p className="text-xs uppercase tracking-widest text-primary mb-2">
                  Exercise {current + 1} of {session.exercises.length}
                </p>
                <h2 className="text-xl font-semibold">{ex.exercise.name}</h2>
                <div className="flex flex-wrap gap-1 mt-2">
                  {ex.exercise.primaryMuscles.map((m) => (
                    <Badge key={m}>{m}</Badge>
                  ))}
                  {ex.exercise.unilateral && <Badge>Each side</Badge>}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Substitute exercise"
                onClick={() => {
                  setAdding(false);
                  setSelected("");
                  setSubstitute(true);
                }}
              >
                <RefreshCw size={18} />
              </Button>
            </div>
            <div className="px-5">
              <AnimationPlayer exercise={ex.exercise} />
            </div>
            <details className="mx-5 my-4 rounded-xl bg-secondary p-4">
              <summary className="cursor-pointer text-sm font-medium">
                Setup & technique
              </summary>
              <p className="mt-3 text-sm text-muted leading-relaxed">
                {ex.exercise.startingPosition}
              </p>
              <ol className="list-decimal pl-5 mt-3 space-y-2 text-sm">
                {ex.exercise.instructions.map((i, n) => (
                  <li key={n}>{i}</li>
                ))}
              </ol>
              <p className="mt-3 text-xs text-muted">{ex.exercise.breathing}</p>
              <Link
                className="mt-3 inline-block text-sm text-primary"
                href={`/exercises/${ex.exercise.id}`}
              >
                Full exercise guide
              </Link>
            </details>
            {suggestion?.ready && (
              <div className="mx-5 mb-4 flex gap-2 rounded-xl bg-primary/10 p-3 text-sm">
                <Trophy size={20} className="shrink-0 text-primary" />
                <p>
                  You reached the top of your rep range last time. Consider{" "}
                  {toDisplay(suggestion.suggestedKg, app.settings.unit)}{" "}
                  {app.settings.unit} next time with controlled technique. Edit
                  the weight below if you choose.
                </p>
              </div>
            )}
            <div className="set-table-wrap px-2 sm:px-5">
              <table className="set-table w-full">
                <thead>
                  <tr>
                    <th>Set</th>
                    <th className="previous-cell">Previous</th>
                    <th>
                      {ex.exercise.measurement === "assisted"
                        ? "Assist"
                        : ex.exercise.measurement === "weighted-bodyweight"
                          ? "Added"
                          : app.settings.unit}
                    </th>
                    <th>
                      {["time", "distance"].includes(ex.exercise.measurement)
                        ? "Sec"
                        : "Reps"}
                    </th>
                    <th>
                      <abbr title="Repetitions in reserve">RIR</abbr>
                    </th>
                    <th>
                      <span className="sr-only">Complete</span>
                      <Check size={15} />
                    </th>
                    <th>
                      <span className="sr-only">Delete</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ex.sets.map((set, i) => (
                    <SetRow
                      key={`${set.id}-${app.settings.unit}`}
                      set={set}
                      number={i + 1}
                      ex={ex}
                      session={session}
                      onComplete={() => toggleSet(set)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-5 flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  void app.run(() =>
                    app.mutateSession(session.id, (s) => {
                      const e = s.exercises.find((e) => e.id === ex.id)!;
                      e.sets.push({
                        ...plannedSet(
                          uid(),
                          e.sets.at(-1)?.reps ?? 10,
                          e.sets.at(-1)?.maxReps ?? 12,
                          e.sets.at(-1)?.seconds ?? 0,
                        ),
                        weightKg: e.sets.at(-1)?.weightKg ?? 0,
                        exerciseSessionId: e.id,
                        sessionId: s.id,
                        complete: false,
                      });
                    }),
                  )
                }
              >
                <Plus size={16} />
                Add set
              </Button>
              <div className="flex items-center gap-2 text-xs text-muted">
                <Clock3 size={14} />
                <Input
                  type="number"
                  min="0"
                  max="1800"
                  aria-label="Exercise rest seconds"
                  className="w-20"
                  value={ex.rest}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (n >= 0 && n <= 1800)
                      void app.run(() =>
                        app.mutateSession(session.id, (s) => {
                          s.exercises.find((x) => x.id === ex.id)!.rest = n;
                        }),
                      );
                  }}
                />
                sec rest
              </div>
            </div>
            <div className="border-t border-border p-5">
              <Field label="Exercise notes">
                <Input
                  aria-label="Exercise notes"
                  placeholder="Setup, technique, how it felt…"
                  value={ex.notes}
                  onChange={(e) =>
                    void app.run(() =>
                      app.mutateSession(session.id, (s) => {
                        s.exercises.find((x) => x.id === ex.id)!.notes =
                          e.target.value;
                      }),
                    )
                  }
                />
              </Field>
            </div>
          </Card>
          {[
            "bench-press",
            "back-squat",
            "deadlift",
            "front-squat",
            "overhead-press",
          ].includes(ex.exercise.id) && (
            <Card className="p-5">
              <h3 className="font-semibold mb-2">
                Build up to your working weight
              </h3>
              <p className="text-xs text-muted mb-4">
                Example ramp-up sets. Adjust load, repetitions and percentages
                for your experience. These count separately from working sets.
              </p>
              <Field label={`Working weight (${app.settings.unit})`}>
                <Input
                  type="number"
                  min="0"
                  value={workingWeight || ""}
                  placeholder="Enter planned load"
                  onChange={(e) => setWorkingWeight(Number(e.target.value))}
                />
              </Field>
              <div className="grid grid-cols-4 gap-2 mt-3">
                {percents.map((p, i) => (
                  <Field label={`Ramp ${i + 1} %`} key={i}>
                    <Input
                      type="number"
                      min="1"
                      max="100"
                      value={p}
                      onChange={(e) =>
                        setPercents((a) =>
                          a.map((v, n) =>
                            n === i
                              ? Math.min(
                                  100,
                                  Math.max(1, Number(e.target.value)),
                                )
                              : v,
                          ),
                        )
                      }
                    />
                  </Field>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {rampUp(toKg(workingWeight, app.settings.unit), percents).map(
                  (r, i) => (
                    <Badge key={i}>
                      {toDisplay(r.weightKg, app.settings.unit)}{" "}
                      {app.settings.unit} × {r.reps}
                    </Badge>
                  ),
                )}
              </div>
              <Button
                className="mt-4"
                variant="secondary"
                disabled={workingWeight <= 0}
                onClick={() =>
                  void app.run(() =>
                    app.mutateSession(session.id, (s) => {
                      const target = s.exercises.find((e) => e.id === ex.id)!;
                      target.sets.unshift(
                        ...rampUp(
                          toKg(workingWeight, app.settings.unit),
                          percents,
                        ).map((r) => ({
                          ...plannedSet(uid(), r.reps),
                          type: "warmup" as const,
                          weightKg: r.weightKg,
                          sessionId: s.id,
                          exerciseSessionId: target.id,
                          complete: false,
                        })),
                      );
                    }),
                  )
                }
              >
                Add ramp-up sets
              </Button>
            </Card>
          )}
          <div className="flex flex-wrap justify-between gap-2">
            <Button
              variant="secondary"
              disabled={current === 0}
              onClick={() => setCurrent(current - 1)}
            >
              Previous exercise
            </Button>
            <Button
              variant="secondary"
              disabled={current >= session.exercises.length - 1}
              onClick={() => setCurrent(current + 1)}
            >
              Next exercise
            </Button>
          </div>
          <Card className="p-5">
            <Field label="Workout notes">
              <textarea
                aria-label="Workout notes"
                className="w-full rounded-xl border border-border bg-secondary p-3 text-sm min-h-24"
                placeholder="Anything to remember for next time?"
                value={session.notes}
                onChange={(e) =>
                  void app.run(() =>
                    app.mutateSession(session.id, (s) => {
                      s.notes = e.target.value;
                    }),
                  )
                }
              />
            </Field>
          </Card>
          <Button
            variant="ghost"
            className="text-red-300"
            onClick={() => setDiscard(true)}
          >
            <Trash2 size={16} />
            Discard workout
          </Button>
        </div>
        <aside className="min-w-0 space-y-3">
          <h2 className="text-sm font-semibold mb-3">Your workout</h2>
          {session.exercises.map((e, i) => (
            <Card
              key={e.id}
              className={`p-3 ${i === current ? "border-primary/60 bg-primary/5" : ""}`}
            >
              <button
                className="text-left w-full"
                onClick={() => setCurrent(i)}
              >
                <div className="flex items-center gap-2">
                  <Dumbbell
                    size={16}
                    className={i === current ? "text-primary" : "text-muted"}
                  />
                  <span className="text-sm font-medium flex-1">
                    {e.exercise.name}
                  </span>
                  {e.skipped ? (
                    <SkipForward size={15} />
                  ) : e.sets.filter(isWorking).every((s) => s.complete) &&
                    e.sets.some(isWorking) ? (
                    <Check size={16} className="text-primary" />
                  ) : null}
                </div>
                <p className="ml-6 mt-1 text-xs text-muted">
                  {e.sets.filter((s) => s.complete && isWorking(s)).length}/
                  {e.sets.filter(isWorking).length} sets{" "}
                  {e.skipped && "· skipped"}
                </p>
              </button>
              {i === current && (
                <div className="mt-3 border-t border-border pt-3 space-y-2">
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={!i}
                      aria-label="Move exercise up"
                      onClick={() =>
                        void app.run(() =>
                          app.mutateSession(session.id, (s) => {
                            [s.exercises[i - 1], s.exercises[i]] = [
                              s.exercises[i],
                              s.exercises[i - 1],
                            ];
                            setCurrent(i - 1);
                          }),
                        )
                      }
                    >
                      <ChevronUp size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={i === session.exercises.length - 1}
                      aria-label="Move exercise down"
                      onClick={() =>
                        void app.run(() =>
                          app.mutateSession(session.id, (s) => {
                            [s.exercises[i + 1], s.exercises[i]] = [
                              s.exercises[i],
                              s.exercises[i + 1],
                            ];
                            setCurrent(i + 1);
                          }),
                        )
                      }
                    >
                      <ChevronDown size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        void app.run(() =>
                          app.mutateSession(session.id, (s) => {
                            s.exercises[i].skipped = !s.exercises[i].skipped;
                          }),
                        )
                      }
                    >
                      {e.skipped ? "Include" : "Skip"}
                    </Button>
                  </div>
                  <Field label="Superset group">
                    <Input
                      placeholder="e.g. A (matching adjacent)"
                      value={e.superset ?? ""}
                      onChange={(event) =>
                        void app.run(() =>
                          app.mutateSession(session.id, (s) => {
                            s.exercises[i].superset =
                              event.target.value || undefined;
                          }),
                        )
                      }
                    />
                  </Field>
                </div>
              )}
            </Card>
          ))}
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => {
              setAdding(true);
              setSelected("");
              setSubstitute(true);
            }}
          >
            <Plus size={16} />
            Add exercise
          </Button>
          <p className="text-xs text-muted leading-relaxed mt-4">
            60 minutes is a planning target. Take the rest you need for heavy
            lifts. Skip optional accessories if time runs short.
          </p>
        </aside>
      </div>
      <Modal
        open={substitute}
        onOpenChange={setSubstitute}
        title={adding ? "Add exercise" : "Substitute exercise"}
        description="Completed sets stay with their original exercise. New exercises start fresh."
      >
        <Field label="Choose an alternative">
          <Select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            <option value="">Select exercise</option>
            {app.exercises
              .filter(
                (e) => e.id !== ex.exercise.id && e.category === "Strength",
              )
              .map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
          </Select>
        </Field>
        <Button
          className="mt-4"
          disabled={!selected}
          onClick={() =>
            void app.run(async () => {
              await app.mutateSession(session.id, (s) => {
                const replacement = app.exercises.find(
                  (e) => e.id === selected,
                )!;
                if (adding) {
                  const id = uid();
                  const planned = session.routineSnapshot.exercises.find(
                    (e) => e.exerciseId === selected,
                  );
                  s.exercises.push({
                    id,
                    sessionId: s.id,
                    exercise: structuredClone(replacement),
                    rest: planned?.rest ?? app.settings.defaultRest,
                    optional: planned?.optional ?? false,
                    notes: "",
                    skipped: false,
                    sets: (
                      planned?.sets ??
                      Array.from({ length: 3 }, () => plannedSet(uid(), 8, 12))
                    ).map((p) => ({
                      ...p,
                      id: uid(),
                      sessionId: s.id,
                      exerciseSessionId: id,
                      complete: false,
                    })),
                  });
                  setCurrent(s.exercises.length - 1);
                  return;
                }
                const original = s.exercises[current];
                const id = uid();
                const next: ExerciseSession = {
                  ...original,
                  id,
                  exercise: structuredClone(replacement),
                  sets: original.sets.map((p) => ({
                    ...p,
                    id: uid(),
                    exerciseSessionId: id,
                    weightKg: 0,
                    complete: false,
                    completedAt: undefined,
                  })),
                  notes: "",
                  skipped: false,
                };
                if (original.sets.some((p) => p.complete)) {
                  s.exercises.splice(current + 1, 0, next);
                  original.skipped = true;
                  setCurrent(current + 1);
                } else s.exercises[current] = next;
              });
              setSubstitute(false);
            })
          }
        >
          {adding ? "Add to workout" : "Use exercise"}
        </Button>
      </Modal>
      <Modal
        open={finish}
        onOpenChange={setFinish}
        title="Finish strong"
        description={`${done} working sets recorded. Unfinished sets will remain uncompleted in your history.`}
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">
            Take a few minutes to cool down, then save your session. You can
            also save the sets you completed now.
          </p>
          <Button
            className="w-full"
            variant="secondary"
            onClick={() => {
              setFinish(false);
              setGuide("cooldown");
            }}
          >
            Follow cooldown
          </Button>
          <Button
            className="w-full"
            disabled={busy}
            onClick={() => void app.run(save)}
          >
            {busy ? "Saving…" : "Save workout"}
          </Button>
        </div>
      </Modal>
      <Modal
        open={discard}
        onOpenChange={setDiscard}
        title="Discard this workout?"
        description="This permanently removes this unfinished session and its recorded sets."
      >
        <div className="flex gap-3 mt-4">
          <Button variant="secondary" onClick={() => setDiscard(false)}>
            Keep workout
          </Button>
          <Button
            variant="danger"
            onClick={() =>
              void app.run(async () => {
                await app.discard(session.id);
                router.push("/workout");
              })
            }
          >
            Discard workout
          </Button>
        </div>
      </Modal>
    </>
  );
}

function SessionStats({
  session,
  done,
  total,
}: {
  session: WorkoutSession;
  done: number;
  total: number;
}) {
  const now = useNow(1000),
    elapsed = elapsedSeconds(session, now);
  return (
    <div className="session-stats grid grid-cols-3 gap-3 mb-5">
      <Card className="p-4">
        <span className="text-xs text-muted flex items-center gap-1">
          <Clock3 size={14} />
          Elapsed
        </span>
        <p className="text-2xl font-semibold tabular-nums mt-2">
          {clock(elapsed)}
        </p>
      </Card>
      <Card className="p-4">
        <span className="text-xs text-muted">Working sets</span>
        <p className="text-2xl font-semibold mt-2">
          {done}
          <span className="text-sm text-muted"> / {total}</span>
        </p>
      </Card>
      <Card className="p-4">
        <span className="text-xs text-muted">Est. remaining</span>
        <p className="text-2xl font-semibold mt-2">
          {Math.max(
            0,
            Math.round(session.routineSnapshot.duration - elapsed / 60),
          )}
          <span className="text-sm text-muted"> min</span>
        </p>
      </Card>
    </div>
  );
}
