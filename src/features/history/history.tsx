"use client";
import { useShallow } from "zustand/react/shallow";
import Link from "next/link";
import { format, isSameMonth } from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  Dumbbell,
  Target,
  Trophy,
  Check,
  CalendarDays,
} from "lucide-react";
import { Badge, Button, Card, Empty, PageHeader } from "@/components/ui";
import { useApp } from "@/stores/app";
import {
  elapsedSeconds,
  isWorking,
  sessionVolume,
  toDisplay,
} from "@/lib/calculations";
export function HistoryPage() {
  const { sessions, settings } = useApp(
    useShallow((s) => ({ sessions: s.sessions, settings: s.settings })),
  );
  const list = [...sessions]
    .filter((s) => s.status === "completed")
    .sort((a, b) => b.startedAt - a.startedAt);
  return (
    <>
      <PageHeader
        eyebrow="Every session adds up"
        title="Your training story."
        description="A lasting record of the work you put in."
        action={
          <Button asChild variant="outline">
            <Link href="/calendar">
              <CalendarDays size={16} />
              Calendar
            </Link>
          </Button>
        }
      />
      {list.length ? (
        <div className="stack" style={{ gap: 13 }}>
          {list.map((s, i) => (
            <div key={s.id}>
              {(!i ||
                !isSameMonth(
                  new Date(s.startedAt),
                  new Date(list[i - 1].startedAt),
                )) && (
                <p className="history-month">
                  {format(new Date(s.startedAt), "MMMM yyyy")}
                </p>
              )}
              <Link href={`/history/${s.id}`} className="card history-card">
                <div className="history-date">
                  <span>{format(new Date(s.startedAt), "EEE")}</span>
                  <strong>{format(new Date(s.startedAt), "d")}</strong>
                </div>
                <div className="history-info">
                  <h2>{s.name}</h2>
                  <p>
                    {Math.round(elapsedSeconds(s) / 60)} min ·{" "}
                    {
                      s.exercises.filter((e) => e.sets.some((s) => s.complete))
                        .length
                    }{" "}
                    exercises ·{" "}
                    {
                      s.exercises
                        .flatMap((e) => e.sets)
                        .filter((s) => s.complete && isWorking(s)).length
                    }{" "}
                    working sets
                  </p>
                </div>
                <span
                  className="history-volume text-muted"
                  style={{ fontSize: 13 }}
                >
                  {Math.round(
                    toDisplay(sessionVolume(s), settings.unit),
                  ).toLocaleString()}{" "}
                  {settings.unit} volume
                </span>
                <ChevronRight size={18} className="text-muted" />
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <Card>
          <Empty
            title="An unwritten training story"
            description="Complete your first workout and it will be saved here, with every set, repetition and note."
            action={
              <Button asChild>
                <Link href="/workout">
                  <Dumbbell size={17} />
                  Start your first workout
                </Link>
              </Button>
            }
          />
        </Card>
      )}
    </>
  );
}
export function WorkoutHistoryDetail({ id }: { id: string }) {
  const app = useApp(
      useShallow((s) => ({
        sessions: s.sessions,
        settings: s.settings,
        records: s.records,
      })),
    ),
    session = app.sessions.find((s) => s.id === id && s.status === "completed");
  if (!session)
    return (
      <>
        <Button asChild variant="ghost" style={{ marginBottom: 20 }}>
          <Link href="/history">
            <ChevronLeft size={17} />
            Workout history
          </Link>
        </Button>
        <Card>
          <Empty
            title="Workout not found"
            description="This session may have been removed or belongs to a different device."
            action={
              <Button asChild>
                <Link href="/history">View history</Link>
              </Button>
            }
          />
        </Card>
      </>
    );
  const records = app.records.filter((r) => r.sessionId === session.id),
    sets = session.exercises
      .flatMap((e) => e.sets)
      .filter((s) => s.complete && isWorking(s));
  return (
    <>
      <Button
        asChild
        variant="ghost"
        style={{ marginBottom: 18, paddingLeft: 0 }}
      >
        <Link href="/history">
          <ChevronLeft size={17} />
          All workout history
        </Link>
      </Button>
      <PageHeader
        eyebrow={format(new Date(session.startedAt), "EEEE, MMMM d, yyyy")}
        title={session.name}
        description="The work is done. This session is saved on your device."
        action={
          <Badge className="badge-lime">
            <Check size={13} />
            COMPLETED
          </Badge>
        }
      />
      <div className="history-details-stats">
        {[
          {
            label: "Training time",
            value: Math.round(elapsedSeconds(session) / 60),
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
              toDisplay(sessionVolume(session), app.settings.unit),
            ).toLocaleString(),
            unit: app.settings.unit,
            icon: Dumbbell,
          },
          {
            label: "New records",
            value: records.length,
            unit: "PRs",
            icon: Trophy,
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
      {records.length > 0 && (
        <Card style={{ marginBottom: 23, borderColor: "#c4ed6540" }}>
          <div className="section-heading">
            <h2>
              <Trophy
                size={19}
                style={{ display: "inline", marginRight: 9 }}
                className="text-lime"
              />
              A little stronger
            </h2>
            <Badge className="badge-lime">PERSONAL RECORDS</Badge>
          </div>
          <div className="inline">
            {records.map((r) => (
              <Badge key={r.id}>
                {r.exerciseName} ·{" "}
                {r.metric === "estimated1rm" ? "Estimated 1RM" : r.metric}{" "}
                {["weight", "estimated1rm"].includes(r.metric)
                  ? `${toDisplay(r.value, app.settings.unit).toFixed(1)} ${app.settings.unit}`
                  : r.value.toFixed(0)}
              </Badge>
            ))}
          </div>
        </Card>
      )}
      <div className="stack">
        {session.exercises.map((e, i) => (
          <Card key={e.id}>
            <div className="section-heading">
              <div>
                <p className="eyebrow" style={{ marginBottom: 7 }}>
                  EXERCISE {String(i + 1).padStart(2, "0")}
                </p>
                <h2>{e.exercise.name}</h2>
              </div>
              {e.skipped ? (
                <Badge>SKIPPED</Badge>
              ) : (
                <Badge>{e.exercise.primaryMuscles.join(" · ")}</Badge>
              )}
            </div>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Set</th>
                    <th>Type</th>
                    <th>
                      {e.exercise.measurement === "assisted"
                        ? "Assistance"
                        : e.exercise.measurement === "weighted-bodyweight"
                          ? "Added load"
                          : "Weight"}
                    </th>
                    <th>
                      {e.exercise.measurement === "time"
                        ? "Duration"
                        : e.exercise.measurement === "distance"
                          ? "Distance"
                          : "Reps"}
                    </th>
                    <th>RIR</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {e.sets.map((s, index) => (
                    <tr key={s.id}>
                      <td>
                        {index + 1}
                        {s.side !== "both" && ` · ${s.side}`}
                      </td>
                      <td>
                        <Badge>
                          {s.type === "warmup"
                            ? "Warm-up"
                            : s.type === "drop"
                              ? "Drop"
                              : s.type === "failure"
                                ? "Failure"
                                : "Working"}
                        </Badge>
                      </td>
                      <td>
                        {["bodyweight", "time", "distance"].includes(
                          e.exercise.measurement,
                        )
                          ? "—"
                          : `${toDisplay(s.weightKg, app.settings.unit)} ${app.settings.unit}`}
                      </td>
                      <td>
                        {e.exercise.measurement === "time"
                          ? `${s.seconds} sec`
                          : e.exercise.measurement === "distance"
                            ? `${s.distanceM} m · ${s.seconds} sec`
                            : s.reps}
                      </td>
                      <td>{s.rir}</td>
                      <td>
                        {s.complete ? (
                          <Check size={16} className="text-lime" />
                        ) : (
                          <span className="text-muted">Not logged</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {e.notes && (
              <p className="note" style={{ marginTop: 14 }}>
                {e.notes}
              </p>
            )}
            <p className="chart-note">
              Recorded as {e.exercise.measurement.replaceAll("-", " ")}
              {e.exercise.unilateral ? " · unilateral movement" : ""}.
            </p>
          </Card>
        ))}
      </div>
      {session.notes && (
        <Card style={{ marginTop: 23 }}>
          <h2 style={{ fontSize: 18, marginBottom: 15 }}>Session notes</h2>
          <p className="text-muted">{session.notes}</p>
        </Card>
      )}
      <p className="page-footer-note">
        Loaded volume includes completed working weight × repetition sets,
        including added load for weighted bodyweight exercises. Unloaded
        bodyweight, assisted, timed and distance work are kept separate. This is
        a historical snapshot; later routine edits do not change it.
      </p>
    </>
  );
}
