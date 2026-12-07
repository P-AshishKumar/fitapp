"use client";
import Link from "next/link";
import { format } from "date-fns";
import {
  Activity,
  ChevronLeft,
  Clock,
  Dumbbell,
  History,
  Info,
  ShieldCheck,
  Trophy,
  Wind,
} from "lucide-react";
import { AnimationPlayer } from "@/components/exercise/animation-player";
import { MuscleMap } from "@/components/exercise/muscle-map";
import { Badge, Button, Card, Empty, PageHeader } from "@/components/ui";
import {
  elapsedSeconds,
  estimated1RM,
  isWorking,
  progression,
  toDisplay,
} from "@/lib/calculations";
import { resolveAnimation } from "@/lib/animations/providers";
import { useApp } from "@/stores/app";
import type { PersonalRecord, WorkoutSet } from "@/types";
export { ExerciseLibrary } from "./exercise-library";
const measurementLabels = {
  "weight-reps": "Weight × repetitions",
  bodyweight: "Bodyweight repetitions",
  "weighted-bodyweight": "Added weight × repetitions",
  assisted: "Assistance × repetitions",
  time: "Timed exercise",
  distance: "Distance + time",
};
const recordLabels: Record<PersonalRecord["metric"], string> = {
  weight: "Heaviest load",
  reps: "Most repetitions",
  estimated1rm: "Estimated 1RM",
  seconds: "Longest interval",
  distance: "Longest distance",
};
export function ExerciseDetail({ id }: { id: string }) {
  const {
    ready,
    exercises,
    animations,
    routines,
    sessions,
    records,
    settings,
  } = useApp();
  const exercise = exercises.find((e) => e.id === id);
  if (!ready) return null;
  if (!exercise)
    return (
      <>
        <PageHeader
          eyebrow="EXERCISE LIBRARY"
          title="Exercise not found"
          description="This exercise may have been removed, or its backup has not been restored on this device."
        />
        <Empty
          title="Choose another movement"
          action={
            <Button asChild>
              <Link href="/exercises">Open exercise library</Link>
            </Button>
          }
        />
      </>
    );
  const unit = settings.unit;
  const history = [...sessions]
    .filter((s) => s.status === "completed")
    .sort((a, b) => b.startedAt - a.startedAt)
    .flatMap((s) =>
      s.exercises
        .filter(
          (e) =>
            e.exercise.id === id &&
            e.sets.some((set) => set.complete && isWorking(set)),
        )
        .map((e) => ({
          session: s,
          exercise: e,
          sets: e.sets.filter((set) => set.complete && isWorking(set)),
        })),
    );
  const last = history[0];
  const suggestions =
    last &&
    ["weight-reps", "weighted-bodyweight"].includes(exercise.measurement)
      ? progression(last.exercise.sets)
      : null;
  const ongoing = sessions
    .find((s) => s.status !== "completed")
    ?.exercises.find((e) => e.exercise.id === id);
  const bestRecords = new Map<PersonalRecord["metric"], PersonalRecord>();
  for (const r of records.filter((r) => r.exerciseId === id)) {
    const prior = bestRecords.get(r.metric);
    if (!prior || r.value > prior.value) bestRecords.set(r.metric, r);
  }
  const alternatives = exercise.alternatives
    .map((id) => exercises.find((e) => e.id === id))
    .filter((e) => !!e);
  const assigned = routines
    .flatMap((r) => r.exercises)
    .find((e) => e.exerciseId === id);
  const planned = assigned?.sets.find(isWorking);
  const suggestedRange = planned
    ? planned.seconds
      ? `${planned.seconds} seconds${exercise.unilateral ? " each side" : ""}`
      : `${planned.reps}${planned.maxReps !== planned.reps ? `–${planned.maxReps}` : ""} repetitions${exercise.unilateral ? " each side" : ""}`
    : exercise.repRange;
  const animation = resolveAnimation(id, animations);
  const metric = (record: PersonalRecord) =>
    ["weight", "estimated1rm"].includes(record.metric)
      ? `${toDisplay(record.value, unit)} ${unit}`
      : record.metric === "seconds"
        ? `${Math.round(record.value)} sec`
        : record.metric === "distance"
          ? `${Math.round(record.value)} m`
          : `${record.value} reps`;
  const setSummary = (s: WorkoutSet, measurement = exercise.measurement) =>
    measurement === "time"
      ? `${s.seconds}s`
      : measurement === "distance"
        ? `${s.distanceM}m · ${s.seconds}s`
        : measurement === "bodyweight"
          ? `BW × ${s.reps}`
          : `${toDisplay(s.weightKg, unit)} ${unit}${measurement === "assisted" ? " assist" : measurement === "weighted-bodyweight" ? " added" : ""} × ${s.reps}`;
  const lastEstimate = last
    ? Math.max(0, ...last.sets.map((s) => estimated1RM(s.weightKg, s.reps)))
    : 0;
  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link href="/exercises">
          <ChevronLeft size={17} />
          Exercise library
        </Link>
      </Button>
      <PageHeader
        eyebrow={exercise.category.toUpperCase()}
        title={exercise.name}
        description={exercise.description}
      />
      <div className="flex flex-wrap gap-2">
        <Badge>{exercise.equipment}</Badge>
        <Badge>{exercise.difficulty}</Badge>
        <Badge>{measurementLabels[exercise.measurement]}</Badge>
        {exercise.unilateral && <Badge>Each side</Badge>}
        {exercise.custom && <Badge>Custom exercise</Badge>}
      </div>
      <div className="grid lg:grid-cols-[minmax(0,1.7fr)_minmax(260px,1fr)] gap-5">
        <div className="space-y-5 min-w-0">
          <AnimationPlayer exercise={exercise} />
          <Card className="p-5 md:p-6">
            <div className="flex gap-3 items-center mb-4">
              <Dumbbell className="text-primary" size={22} />
              <h2 className="text-xl font-semibold">Set yourself up well</h2>
            </div>
            <p className="text-muted leading-relaxed">
              {exercise.startingPosition}
            </p>
            <h3 className="font-semibold mt-6 mb-4">Movement technique</h3>
            <ol className="space-y-4 list-decimal pl-5 text-sm leading-relaxed">
              {exercise.instructions.map((step, index) => (
                <li className="pl-2" key={index}>
                  {step}
                </li>
              ))}
            </ol>
          </Card>
          <Card className="p-5 md:p-6">
            <div className="flex items-center gap-3 mb-4">
              <Wind className="text-primary" size={22} />
              <h2 className="text-xl font-semibold">
                Keep your breathing steady
              </h2>
            </div>
            <p className="text-muted leading-relaxed">{exercise.breathing}</p>
          </Card>
          <Card className="p-5 md:p-6">
            <h2 className="text-xl font-semibold mb-4">Common mistakes</h2>
            <ul className="list-disc pl-5 space-y-3 text-sm text-muted leading-relaxed">
              {exercise.mistakes.map((mistake, i) => (
                <li key={i}>{mistake}</li>
              ))}
            </ul>
          </Card>
        </div>
        <aside className="space-y-5">
          <Card className="p-5">
            <MuscleMap
              key={exercise.id}
              primary={exercise.primaryMuscles}
              secondary={exercise.secondaryMuscles}
            />
            <div className="mt-5 border-t border-border pt-4 space-y-3">
              <div>
                <p className="text-sm text-muted mb-2">Primary muscles</p>
                <div className="flex flex-wrap gap-1">
                  {exercise.primaryMuscles.map((m) => (
                    <Badge key={m} className="text-primary">
                      {m}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm text-muted mb-2">Secondary muscles</p>
                <p className="text-sm">
                  {exercise.secondaryMuscles.join(", ") ||
                    "No secondary muscles listed"}
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Clock className="text-primary" size={20} />
              <h2 className="text-lg font-semibold">Training guidance</h2>
            </div>
            <div>
              <p className="text-sm text-muted">Example target</p>
              <p className="mt-1 font-medium">{suggestedRange}</p>
            </div>
            <div>
              <p className="text-sm text-muted">Recommended rest</p>
              <p className="mt-1 font-medium">
                {assigned?.rest ?? exercise.rest} seconds
              </p>
            </div>
            <p className="text-xs text-muted leading-relaxed">
              Your routine may use different targets or rest periods. Adjust the
              effort and range to your ability.
            </p>
          </Card>
          <Card className="p-5 border-amber-500/25">
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="text-amber-300" size={21} />
              <h2 className="text-lg font-semibold">Train with care</h2>
            </div>
            <p className="text-sm text-muted leading-relaxed">
              {exercise.safety}
            </p>
            <p className="text-xs text-muted mt-4 leading-relaxed">
              General exercise guidance cannot assess your technique or replace
              individual medical advice.
            </p>
          </Card>
          <details className="rounded-2xl border border-border p-4 text-sm">
            <summary className="cursor-pointer flex items-center gap-2 text-muted">
              <Info size={16} />
              Demonstration availability
            </summary>
            <p className="text-xs text-muted leading-relaxed mt-3">
              {animation?.license ??
                "No demonstration is licensed for this exercise."}
            </p>
            {animation?.licenseUrl && (
              <a
                href={animation.licenseUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-block underline mt-3 text-xs text-muted"
              >
                View license terms
              </a>
            )}
            {animation?.attribution && (
              <p className="text-xs text-muted mt-2">{animation.attribution}</p>
            )}
          </details>
        </aside>
      </div>
      {suggestions?.ready && (
        <Card className="p-5 border-primary/30 bg-primary/5">
          <div className="flex gap-3 items-start">
            <Activity size={22} className="text-primary mt-1" />
            <div>
              <h2 className="text-lg font-semibold">Room for a little more</h2>
              <p className="text-sm text-muted leading-relaxed mt-2">
                You reached the upper repetition target across your last working
                sets with at least one repetition in reserve. If technique felt
                controlled, consider {toDisplay(suggestions.suggestedKg, unit)}{" "}
                {unit} next time and return toward the lower end of your
                repetition range.
              </p>
              <p className="text-xs text-muted mt-2">
                This is an optional suggestion. Edit the load yourself when you
                choose to use it.
              </p>
            </div>
          </div>
        </Card>
      )}
      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-5 md:p-6">
          <div className="flex items-center gap-3 mb-5">
            <Trophy className="text-primary" size={22} />
            <h2 className="text-xl font-semibold">Your personal records</h2>
          </div>
          {bestRecords.size ? (
            <div className="space-y-4">
              {[...bestRecords.values()].map((record) => (
                <div
                  key={record.metric}
                  className="flex items-center justify-between gap-3 border-b border-border pb-4 last:border-0 last:pb-0"
                >
                  <div>
                    <h3 className="text-sm font-medium">
                      {recordLabels[record.metric]}
                    </h3>
                    <p className="text-xs text-muted mt-1">
                      {format(new Date(record.achievedAt), "MMM d, yyyy")}
                      {record.metric === "estimated1rm"
                        ? " · Epley estimate from up to 12 reps"
                        : ""}
                    </p>
                  </div>
                  <p className="text-lg font-semibold text-primary whitespace-nowrap">
                    {metric(record)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="A fresh starting point"
              description="Personal records appear after you complete and save working sets."
            />
          )}
        </Card>
        <Card className="p-5 md:p-6">
          <div className="flex items-center gap-3 mb-5">
            <History className="text-primary" size={22} />
            <h2 className="text-xl font-semibold">Previous performance</h2>
          </div>
          {last ? (
            <>
              <p className="text-sm text-muted mb-3">
                {last.session.name} ·{" "}
                {format(new Date(last.session.startedAt), "MMM d, yyyy")}
              </p>
              <div className="space-y-2">
                {last.sets.map((set, i) => (
                  <div
                    key={set.id}
                    className="flex items-center justify-between gap-3 text-sm rounded-lg bg-secondary px-3 py-2"
                  >
                    <span className="text-muted">
                      Set {i + 1}
                      {set.side !== "both" ? ` · ${set.side}` : ""}
                    </span>
                    <span>
                      {setSummary(set, last.exercise.exercise.measurement)}{" "}
                      <span className="text-muted">· {set.rir} RIR</span>
                    </span>
                  </div>
                ))}
              </div>
              {exercise.measurement === "weight-reps" && lastEstimate > 0 && (
                <p className="text-xs text-muted mt-4">
                  Best estimated 1RM: {toDisplay(lastEstimate, unit)} {unit}.
                  Estimates use up to 12 repetitions.
                </p>
              )}
            </>
          ) : (
            <Empty
              title="Your first set is still ahead"
              description="Save a workout with this exercise to see previous sets here."
            />
          )}
          {ongoing?.sets.some((s) => s.complete) && (
            <div className="mt-5 border-t border-border pt-4">
              <p className="text-sm font-medium mb-3">
                In your current workout
              </p>
              <div className="flex flex-wrap gap-2">
                {ongoing.sets
                  .filter((s) => s.complete)
                  .map((s) => (
                    <Badge key={s.id}>{setSummary(s)}</Badge>
                  ))}
              </div>
              <Button asChild className="mt-4" variant="secondary" size="sm">
                <Link href="/workout/active">Resume workout</Link>
              </Button>
            </div>
          )}
        </Card>
      </div>
      <section>
        <h2 className="text-xl font-semibold mb-4">Exercise history</h2>
        {history.length ? (
          <div className="space-y-2">
            {history
              .slice(0, 12)
              .map(({ session, exercise: historical, sets }) => (
                <Link
                  key={`${session.id}-${historical.id}`}
                  href={`/history/${session.id}`}
                  className="block"
                >
                  <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-medium text-base">{session.name}</h3>
                      <p className="text-sm text-muted mt-1">
                        {format(
                          new Date(session.startedAt),
                          "MMM d, yyyy · h:mm a",
                        )}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm">{sets.length} working sets</p>
                      <p className="text-xs text-muted mt-1">
                        {Math.round(elapsedSeconds(session) / 60)} min workout
                      </p>
                    </div>
                  </Card>
                </Link>
              ))}
          </div>
        ) : (
          <Empty
            title="No recorded sessions yet"
            description="History is built from your completed workouts. Your first session will appear here when you save it."
          />
        )}
      </section>
      {alternatives.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold mb-4">Other ways to train</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {alternatives.map((alternative) => (
              <Link key={alternative.id} href={`/exercises/${alternative.id}`}>
                <Card className="p-5 h-full">
                  <h3 className="text-base font-semibold">
                    {alternative.name}
                  </h3>
                  <p className="text-sm text-muted mt-2">
                    {alternative.equipment} · {alternative.difficulty}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-3">
                    {alternative.primaryMuscles.map((m) => (
                      <Badge key={m}>{m}</Badge>
                    ))}
                  </div>
                </Card>
              </Link>
            ))}
          </div>
          <p className="text-xs text-muted mt-3">
            Alternatives use related muscle groups. Select movements that suit
            your equipment, ability and comfort.
          </p>
        </section>
      )}
    </div>
  );
}
