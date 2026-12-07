"use client";
import { useShallow } from "zustand/react/shallow";
import Link from "next/link";
import { useState } from "react";
import {
  format,
  startOfDay,
  subDays,
  subMonths,
  subYears,
  isAfter,
  differenceInCalendarWeeks,
} from "date-fns";
import dynamic from "next/dynamic";
const AnalyticsChart = dynamic(() => import("./charts"), {
  ssr: false,
  loading: () => (
    <div className="chart-frame skeleton" aria-label="Loading chart" />
  ),
});
import {
  Activity,
  Clock3,
  Dumbbell,
  Target,
  Trophy,
  Scale,
  TrendingUp,
  Plus,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Empty,
  Field,
  Input,
  PageHeader,
  Select,
} from "@/components/ui";
import { useApp, newEntity } from "@/stores/app";
import { db } from "@/lib/db";
import {
  elapsedSeconds,
  estimated1RM,
  isWorking,
  sessionVolume,
  toDisplay,
  toKg,
} from "@/lib/calculations";
import { z } from "zod";
const colors = [
  "#C4ED65",
  "#a8c675",
  "#7e9d58",
  "#657c48",
  "#c5bd82",
  "#819485",
  "#c0cba4",
];
const measurementSchema = z.object({
  weight: z.number().positive().max(700),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((v) => {
      const parsed = new Date(`${v}T12:00:00`);
      return (
        Number.isFinite(parsed.getTime()) &&
        format(parsed, "yyyy-MM-dd") === v &&
        v <= format(new Date(), "yyyy-MM-dd")
      );
    }, "Choose a valid date"),
});
export function ProgressPage() {
  const app = useApp(
    useShallow((s) => ({
      sessions: s.sessions,
      settings: s.settings,
      exercises: s.exercises,
      records: s.records,
      measurements: s.measurements,
      setProfile: s.setProfile,
      load: s.load,
      toast: s.toast,
      run: s.run,
    })),
  );
  const [range, setRange] = useState("30"),
    [exerciseId, setExerciseId] = useState("bench-press"),
    [weight, setWeight] = useState(""),
    [date, setDate] = useState(format(new Date(), "yyyy-MM-dd")),
    [formError, setFormError] = useState("");
  const now = new Date();
  const since =
    range === "all"
      ? new Date(0)
      : range === "6m"
        ? subMonths(now, 6)
        : range === "1y"
          ? subYears(now, 1)
          : subDays(startOfDay(now), Number(range) - 1);
  const sessions = app.sessions
    .filter(
      (s) => s.status === "completed" && !isAfter(since, new Date(s.startedAt)),
    )
    .sort((a, b) => a.startedAt - b.startedAt);
  const sets = sessions
    .flatMap((s) => s.exercises.flatMap((e) => e.sets))
    .filter((s) => s.complete && isWorking(s));
  const volume = sessions.reduce((n, s) => n + sessionVolume(s), 0);
  const trainingTime = sessions.reduce((n, s) => n + elapsedSeconds(s), 0);
  const trainingDays = new Set(
    sessions.map((s) => format(new Date(s.startedAt), "yyyy-MM-dd")),
  ).size;
  const weekCount = Math.max(
    1,
    differenceInCalendarWeeks(
      now,
      sessions.length
        ? new Date(Math.max(since.getTime(), sessions[0].startedAt))
        : since,
      { weekStartsOn: 1 },
    ) + 1,
  );
  const consistency = Math.min(
    100,
    Math.round((trainingDays / (5 * weekCount)) * 100),
  );
  const exerciseOptions = app.exercises.filter(
    (e) => e.category === "Strength",
  );
  const selectedExercise = app.exercises.find((e) => e.id === exerciseId);
  const rows = sessions.map((s) => ({
    date: format(new Date(s.startedAt), "MMM d"),
    fullDate: format(new Date(s.startedAt), "MMM d, yyyy p"),
    volume: Math.round(toDisplay(sessionVolume(s), app.settings.unit)),
    duration: Math.round(elapsedSeconds(s) / 60),
    sets: s.exercises
      .flatMap((e) => e.sets)
      .filter((s) => s.complete && isWorking(s)).length,
  }));
  const exRows = sessions.flatMap((s) => {
    const ex = s.exercises.find((e) => e.exercise.id === exerciseId);
    if (!ex) return [];
    const logged = ex.sets.filter((s) => s.complete && isWorking(s));
    if (!logged.length) return [];
    return [
      {
        date: format(new Date(s.startedAt), "MMM d"),
        weight: Math.max(
          ...logged.map((s) => toDisplay(s.weightKg, app.settings.unit)),
        ),
        reps: Math.max(...logged.map((s) => s.reps)),
        estimated1rm:
          Math.round(
            toDisplay(
              Math.max(...logged.map((s) => estimated1RM(s.weightKg, s.reps))),
              app.settings.unit,
            ) * 10,
          ) / 10,
      },
    ];
  });
  const distribution = (() => {
    const counts = new Map<string, number>();
    sessions.forEach((s) =>
      s.exercises.forEach((e) => {
        const count = e.sets.filter((s) => s.complete && isWorking(s)).length;
        e.exercise.primaryMuscles.forEach((m) =>
          counts.set(m, (counts.get(m) ?? 0) + count),
        );
      }),
    );
    return [...counts]
      .map(([name, value]) => ({ name, value }))
      .filter((r) => r.value > 0)
      .sort((a, b) => b.value - a.value);
  })();
  const frequencies = [
    ...new Map(
      sessions.flatMap((s) =>
        s.exercises
          .filter((e) => e.sets.some((s) => s.complete && isWorking(s)))
          .map((e) => [e.exercise.id, e.exercise.name]),
      ),
    ).entries(),
  ]
    .map(([id, name]) => ({
      name,
      count: sessions.filter((s) =>
        s.exercises.some(
          (e) =>
            e.exercise.id === id &&
            e.sets.some((s) => s.complete && isWorking(s)),
        ),
      ).length,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const records = app.records
    .filter((r) => !isAfter(since, new Date(r.achievedAt)))
    .sort((a, b) => b.achievedAt.localeCompare(a.achievedAt));
  const measurements = [...app.measurements]
    .filter((m) => !isAfter(since, new Date(m.date)))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((m) => ({
      date: format(new Date(`${m.date}T12:00:00`), "MMM d"),
      weight: toDisplay(m.weightKg, app.settings.unit),
    }));
  const saveWeight = async () => {
    const parsed = measurementSchema.safeParse({
      weight: toKg(Number(weight), app.settings.unit),
      date,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Enter a valid weight");
      return;
    }
    setFormError("");
    await app.run(async () => {
      await db.measurements.put({
        ...newEntity(),
        date: parsed.data.date,
        weightKg: parsed.data.weight,
      });
      await app.setProfile({ bodyweightKg: parsed.data.weight });
      await app.load();
      setWeight("");
      app.toast("Bodyweight saved.");
    });
  };
  return (
    <>
      <PageHeader
        eyebrow="See how far you’ve come"
        title="Progress you can feel."
        description="Your real training data. Your own pace. Every bit of progress counts."
        action={
          <Button asChild variant="outline">
            <Link href="/history">
              <Activity size={17} />
              Workout history
            </Link>
          </Button>
        }
      />
      <div className="analytics-filters">
        <p>
          {sessions.length
            ? `${sessions.length} recorded ${sessions.length === 1 ? "workout" : "workouts"} in this period`
            : "Your charts grow with every completed workout."}
        </p>
        <Select
          aria-label="Progress date range"
          value={range}
          onChange={(e) => setRange(e.target.value)}
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="6m">Last 6 months</option>
          <option value="1y">Last year</option>
          <option value="all">All time</option>
        </Select>
      </div>
      <div className="history-details-stats">
        {[
          {
            label: "Workouts",
            value: sessions.length,
            unit: "sessions",
            icon: Dumbbell,
          },
          {
            label: "Training time",
            value: Math.round(trainingTime / 60),
            unit: "min",
            icon: Clock3,
          },
          {
            label: "Working sets",
            value: sets.length,
            unit: "sets",
            icon: Target,
          },
          {
            label: "Loaded volume",
            value: Math.round(
              toDisplay(volume, app.settings.unit),
            ).toLocaleString(),
            unit: app.settings.unit,
            icon: TrendingUp,
          },
        ].map((s) => (
          <Card key={s.label}>
            <p className="stat-label">
              <s.icon size={14} />
              {s.label}
            </p>
            <p className="stat-number">
              {s.value}
              <small>{s.unit}</small>
            </p>
          </Card>
        ))}
      </div>
      {!sessions.length && (
        <Card style={{ marginBottom: 23 }}>
          <Empty
            title="The first data point is the beginning"
            description="Finish a workout to see your strength, training volume and consistency take shape here."
            action={
              <Button asChild>
                <Link href="/workout">
                  <Dumbbell size={17} />
                  Choose a workout
                </Link>
              </Button>
            }
          />
        </Card>
      )}
      <div className="grid-2">
        <Card className="chart-card">
          <div className="section-heading">
            <h2>Training volume</h2>
            <Badge>{app.settings.unit.toUpperCase()}</Badge>
          </div>
          {rows.length ? (
            <AnalyticsChart
              kind="volume"
              data={rows}
              unit={app.settings.unit}
            />
          ) : (
            <Empty
              title="Your volume, over time"
              description="Logged load × repetitions will appear here."
            />
          )}
          <p className="chart-note">
            Completed working sets only. Bodyweight, assistance, timed and
            distance exercises are excluded from loaded volume.
          </p>
        </Card>
        <Card className="chart-card">
          <div className="section-heading">
            <h2>Muscle group balance</h2>
            <Badge>WORKING SETS</Badge>
          </div>
          {distribution.length ? (
            <>
              <AnalyticsChart kind="muscles" data={distribution} />
              <div
                className="inline"
                style={{ justifyContent: "center", gap: 12 }}
              >
                {distribution.slice(0, 7).map((d, i) => (
                  <span
                    key={d.name}
                    style={{
                      fontSize: 11,
                      color: "var(--muted)",
                      display: "flex",
                      gap: 5,
                      alignItems: "center",
                    }}
                  >
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: 9,
                        background: colors[i % colors.length],
                      }}
                    />
                    {d.name} {d.value}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <Empty
              title="Find your training balance"
              description="Primary muscle groups are counted from your completed sets."
            />
          )}
          <p className="chart-note">
            A set counts toward each primary muscle it trains; totals can exceed
            your set count.
          </p>
        </Card>
      </div>
      <Card style={{ marginTop: 23 }}>
        <div className="section-heading">
          <h2>Strength, one session at a time</h2>
          <TrendingUp size={19} className="text-lime" />
        </div>
        <Select
          aria-label="Exercise progression"
          value={exerciseId}
          onChange={(e) => setExerciseId(e.target.value)}
          style={{ maxWidth: 340, marginBottom: 20 }}
        >
          {exerciseOptions.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </Select>
        {exRows.length ? (
          <div className="grid-2">
            <div>
              <p className="stat-label">
                {selectedExercise?.measurement === "assisted"
                  ? "Assistance weight (lower means less support)"
                  : selectedExercise?.measurement === "weighted-bodyweight"
                    ? "Added load only"
                    : `Heaviest working load & estimated 1RM (${app.settings.unit})`}
              </p>
              <AnalyticsChart
                kind="weight"
                data={exRows}
                unit={app.settings.unit}
                measurement={selectedExercise?.measurement}
              />
            </div>
            <div>
              <p className="stat-label">Most repetitions in one working set</p>
              <AnalyticsChart kind="reps" data={exRows} />
            </div>
          </div>
        ) : (
          <Empty
            title="Get to know your strength"
            description="Log and finish a session with this exercise to reveal its progression."
          />
        )}
        <p className="chart-note">
          Estimated 1RM uses the Epley formula for loaded sets of 1–12 reps and
          is an estimate, not a tested maximum. Bodyweight and assisted work do
          not receive estimated 1RM values.
        </p>
      </Card>
      <div className="grid-2" style={{ marginTop: 23 }}>
        <Card className="chart-card">
          <div className="section-heading">
            <h2>Workout duration</h2>
            <Badge>MINUTES</Badge>
          </div>
          {rows.length ? (
            <AnalyticsChart kind="duration" data={rows} />
          ) : (
            <Empty
              title="A rhythm that works for you"
              description="Your saved sessions show actual training time, excluding pauses."
            />
          )}
        </Card>
        <Card>
          <div className="section-heading">
            <h2>Consistency & frequency</h2>
            <Activity size={19} className="text-lime" />
          </div>
          <div className="inline" style={{ gap: 30, marginBottom: 25 }}>
            <div>
              <p className="stat-number" style={{ marginTop: 0 }}>
                {trainingDays}
                <small>training days</small>
              </p>
            </div>
            <div>
              <p className="stat-number" style={{ marginTop: 0 }}>
                {consistency}
                <small>% of 5 days/week</small>
              </p>
            </div>
          </div>
          {frequencies.length ? (
            frequencies.map((f) => (
              <div
                key={f.name}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 15,
                  padding: "10px 0",
                  borderBottom: "1px solid var(--border)",
                  fontSize: 13,
                }}
              >
                <span className="text-muted">{f.name}</span>
                <span>
                  {f.count} {f.count === 1 ? "session" : "sessions"}
                </span>
              </div>
            ))
          ) : (
            <p className="text-muted" style={{ fontSize: 14 }}>
              Your most-trained exercises will appear here.
            </p>
          )}
          <p className="chart-note">
            Consistency compares distinct training dates with a five-day weekly
            target across calendar weeks represented in this period. Partial
            weeks are included.
          </p>
        </Card>
      </div>
      <div className="grid-2" style={{ marginTop: 23 }}>
        <Card>
          <div className="section-heading">
            <h2>Bodyweight check-in</h2>
            <Scale size={19} className="text-lime" />
          </div>
          {measurements.length ? (
            <AnalyticsChart
              kind="bodyweight"
              data={measurements}
              unit={app.settings.unit}
            />
          ) : (
            <p className="text-muted" style={{ fontSize: 14, marginTop: 25 }}>
              An optional check-in. Add your first entry whenever you’re ready.
            </p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void saveWeight();
            }}
            className="bodyweight-form"
          >
            <Field label={`Weight (${app.settings.unit})`}>
              <Input
                aria-label="Bodyweight"
                type="number"
                min="0.1"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="0.0"
                required
              />
            </Field>
            <Field label="Date">
              <Input
                aria-label="Bodyweight date"
                type="date"
                value={date}
                max={format(now, "yyyy-MM-dd")}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </Field>
            <Button type="submit" size="icon" aria-label="Save bodyweight">
              <Plus size={20} />
            </Button>
          </form>
          {formError && (
            <p
              role="alert"
              style={{ color: "#f19d97", fontSize: 13, marginTop: 10 }}
            >
              {formError}
            </p>
          )}
        </Card>
        <Card>
          <div className="section-heading">
            <h2>Your personal bests</h2>
            <Trophy size={19} className="text-lime" />
          </div>
          {records.length ? (
            <div style={{ maxHeight: 360, overflowY: "auto" }}>
              {records.slice(0, 30).map((r) => (
                <Link
                  key={r.id}
                  href={`/exercises/${r.exerciseId}`}
                  className="activity-row"
                >
                  <span className="activity-icon">
                    <Trophy size={18} />
                  </span>
                  <div className="activity-body">
                    <strong>{r.exerciseName}</strong>
                    <p>
                      {r.metric === "estimated1rm"
                        ? "Estimated 1RM"
                        : r.metric === "weight"
                          ? "Heaviest load"
                          : r.metric === "reps"
                            ? "Most reps"
                            : r.metric === "distance"
                              ? "Longest distance"
                              : "Longest hold"}{" "}
                      · {format(new Date(r.achievedAt), "MMM d")}
                    </p>
                  </div>
                  <span className="activity-value">
                    {["weight", "estimated1rm"].includes(r.metric)
                      ? toDisplay(r.value, app.settings.unit).toFixed(1)
                      : Math.round(r.value)}{" "}
                    <small>
                      {["weight", "estimated1rm"].includes(r.metric)
                        ? app.settings.unit
                        : r.metric === "reps"
                          ? "reps"
                          : r.metric === "distance"
                            ? "m"
                            : "sec"}
                    </small>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <Empty
              title="Celebrate your next best"
              description="Records are calculated from completed working sets after you save a workout."
            />
          )}
        </Card>
      </div>
    </>
  );
}
