"use client";
import { useShallow } from "zustand/react/shallow";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  addDays,
  format,
  isSameDay,
  isWithinInterval,
  startOfWeek,
  endOfWeek,
} from "date-fns";
import {
  Activity,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  Dumbbell,
  Flame,
  Leaf,
  Play,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Wind,
} from "lucide-react";
import { Badge, Button, Card, Empty, PageHeader } from "@/components/ui";
import { useApp } from "@/stores/app";
import {
  elapsedSeconds,
  isWorking,
  sessionVolume,
  toDisplay,
} from "@/lib/calculations";
import type { WorkoutRoutine } from "@/types";
export function HomePage() {
  const app = useApp(
    useShallow((s) => ({
      schedule: s.schedule,
      routines: s.routines,
      sessions: s.sessions,
      records: s.records,
      profile: s.profile,
      settings: s.settings,
      run: s.run,
      start: s.start,
    })),
  );
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const now = new Date(),
    weekStart = startOfWeek(now, { weekStartsOn: 1 }),
    weekEnd = endOfWeek(now, { weekStartsOn: 1 });
  const today = app.schedule.find((s) => s.day === now.getDay());
  const routine = app.routines.find((r) => r.id === today?.routineId);
  const active = app.sessions.find((s) => s.status !== "completed");
  const completed = app.sessions
    .filter((s) => s.status === "completed")
    .sort((a, b) => b.startedAt - a.startedAt);
  const weekly = completed.filter((s) =>
    isWithinInterval(new Date(s.startedAt), { start: weekStart, end: weekEnd }),
  );
  const recentRecords = [...app.records]
    .sort((a, b) => b.achievedAt.localeCompare(a.achievedAt))
    .filter(
      (r, i, arr) => arr.findIndex((a) => a.exerciseId === r.exerciseId) === i,
    )
    .slice(0, 3);
  const start = async (r: WorkoutRoutine) => {
    setBusy(true);
    const id = await app.run(() => app.start(r));
    setBusy(false);
    if (id) router.push("/workout/active");
  };
  return (
    <>
      <PageHeader
        eyebrow={format(now, "EEEE, MMMM d")}
        title={
          app.profile?.name
            ? `Let’s get stronger, ${app.profile.name.split(" ")[0]}.`
            : "A little stronger. Every day."
        }
        description="Make time for yourself. We’ll take care of the tracking."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/calendar">
              <CalendarDays size={16} />
              Your calendar
            </Link>
          </Button>
        }
      />
      {active && (
        <div className="resume-banner">
          <Activity size={23} />
          <div>
            <strong>Your {active.name.toLowerCase()} session is waiting</strong>
            <p>Every set is saved. Pick up where you left off.</p>
          </div>
          <Button asChild size="sm">
            <Link href="/workout/active">Resume workout</Link>
          </Button>
        </div>
      )}
      <div className="dashboard-hero">
        <Card className="workout-hero">
          <div className="hero-top">
            <Badge className="badge-lime">
              <span
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: 9,
                  background: "currentColor",
                }}
              />
              {routine
                ? "TODAY’S WORKOUT"
                : now.getDay() === 4
                  ? "TODAY’S RECOVERY"
                  : "TODAY’S PLAN"}
            </Badge>
            <span className="text-muted" style={{ fontSize: 11 }}>
              YOUR PERSONAL PROGRAM
            </span>
          </div>
          <h2 className="hero-heading">
            {routine
              ? routine.name
              : now.getDay() === 4
                ? "Move. Reset."
                : "Rest is progress."}
          </h2>
          <p className="hero-subtitle">
            {routine
              ? routine.muscles.join(" · ")
              : "Give your body space to recover and come back stronger."}
          </p>
          <div className="hero-equipment" aria-hidden="true">
            {routine ? <Dumbbell /> : <Leaf />}
          </div>
          <div className="hero-metrics">
            <span>
              <Clock3 size={15} />
              {routine
                ? "~60 min"
                : now.getDay() === 4
                  ? "30 min"
                  : "At your own pace"}
            </span>
            {routine && (
              <>
                <span>
                  <Dumbbell size={15} />
                  {routine.exercises.filter((e) => !e.optional).length}{" "}
                  exercises
                </span>
                <span>
                  <Target size={15} />
                  {routine.exercises
                    .filter((e) => !e.optional)
                    .reduce(
                      (n, e) => n + e.sets.filter(isWorking).length,
                      0,
                    )}{" "}
                  sets
                </span>
              </>
            )}
          </div>
          <div className="hero-bottom">
            {routine ? (
              <Button
                size="lg"
                disabled={busy}
                onClick={() => void start(routine)}
              >
                <Play size={17} fill="currentColor" />
                {busy ? "Preparing…" : "Start workout"}
              </Button>
            ) : (
              <Button asChild size="lg">
                <Link href={now.getDay() === 4 ? "/recovery" : "/mobility"}>
                  <Leaf size={18} />
                  {now.getDay() === 4
                    ? "Start active recovery"
                    : "Explore gentle mobility"}
                </Link>
              </Button>
            )}
            <span className="text-muted" style={{ fontSize: 11 }}>
              PUSH · PULL · LEGS · UPPER · LOWER
            </span>
          </div>
        </Card>
        <Card className="weekly-target">
          <h2>Your weekly rhythm</h2>
          <div className="weekly-ring">
            <svg viewBox="0 0 160 160" aria-hidden="true">
              <circle
                cx="80"
                cy="80"
                r="68"
                fill="none"
                stroke="var(--surface)"
                strokeWidth="10"
              />
              <circle
                cx="80"
                cy="80"
                r="68"
                fill="none"
                stroke="var(--lime)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray="427.26"
                strokeDashoffset={427.26 * (1 - Math.min(weekly.length / 5, 1))}
              />
            </svg>
            <div className="weekly-ring-center">
              <strong>
                {weekly.length}
                <span>/5</span>
              </strong>
              <small>workouts this week</small>
            </div>
          </div>
          <p>
            {weekly.length === 0
              ? "A fresh week of possibilities. One session is a great start."
              : weekly.length >= 5
                ? "Your weekly goal is complete. Make room for recovery."
                : "Keep showing up. Your consistency is building."}
          </p>
        </Card>
      </div>
      <div className="dashboard-main">
        <div className="stack">
          <Card>
            <div className="section-heading">
              <h2>This week, at a glance</h2>
              <Button asChild variant="ghost" size="sm">
                <Link href="/calendar">
                  View calendar
                  <ChevronRight size={14} />
                </Link>
              </Button>
            </div>
            <div className="week-strip">
              {Array.from({ length: 7 }, (_, i) => {
                const d = addDays(weekStart, i),
                  plan = app.schedule.find((s) => s.day === d.getDay()),
                  done = weekly.some((s) =>
                    isSameDay(new Date(s.startedAt), d),
                  );
                return (
                  <Link
                    key={i}
                    href={
                      plan?.routineId
                        ? `/routines/${plan.routineId}`
                        : d.getDay() === 4
                          ? "/recovery"
                          : "/mobility"
                    }
                    className={`day-tile ${isSameDay(d, now) ? "today" : ""} ${done ? "done" : ""}`}
                  >
                    <span className="weekday">{format(d, "EEE")}</span>
                    <span className="day-date">{format(d, "d")}</span>
                    <span className="day-icon">
                      {done ? (
                        <Check size={14} />
                      ) : plan?.routineId ? (
                        <Dumbbell size={13} />
                      ) : (
                        <Leaf size={13} />
                      )}
                    </span>
                    <span className="day-label">{plan?.label ?? "Rest"}</span>
                  </Link>
                );
              })}
            </div>
            <div className="week-legend">
              <span>5 training days · 2 recovery days</span>
              <span>
                {format(weekStart, "MMM d")} – {format(weekEnd, "MMM d")}
              </span>
            </div>
          </Card>
          <Card>
            <div className="section-heading">
              <h2>Recent workouts</h2>
              <Button asChild variant="ghost" size="sm">
                <Link href="/history">
                  All history
                  <ChevronRight size={14} />
                </Link>
              </Button>
            </div>
            {completed.length ? (
              <div>
                {completed.slice(0, 3).map((s) => (
                  <Link
                    className="activity-row"
                    href={`/history/${s.id}`}
                    key={s.id}
                  >
                    <span className="activity-icon">
                      <Dumbbell size={21} />
                    </span>
                    <div className="activity-body">
                      <strong>{s.name}</strong>
                      <p>
                        {format(new Date(s.startedAt), "EEE, MMM d")} ·{" "}
                        {Math.round(elapsedSeconds(s) / 60)} min ·{" "}
                        {
                          s.exercises
                            .flatMap((e) => e.sets)
                            .filter((s) => s.complete && isWorking(s)).length
                        }{" "}
                        working sets
                      </p>
                    </div>
                    <span className="activity-value">
                      {Math.round(
                        toDisplay(sessionVolume(s), app.settings.unit),
                      ).toLocaleString()}{" "}
                      <small>{app.settings.unit}</small>
                    </span>
                    <ChevronRight size={15} className="text-muted" />
                  </Link>
                ))}
              </div>
            ) : (
              <Empty
                title="Your story starts with one session"
                description="Finish your first workout to see your training history here."
                action={
                  <Button asChild variant="outline" size="sm">
                    <Link href="/workout">Find your workout</Link>
                  </Button>
                }
              />
            )}
          </Card>
          <Card className="tip-card">
            <p className="eyebrow">
              <Sparkles size={14} />A stronger approach
            </p>
            <h3>
              Train with intention.
              <br />
              Progress at your own pace.
            </h3>
            <p>
              The 60-minute session is a guide. Take the rest you need for heavy
              lifts, and skip optional accessories when you’re short on time.
            </p>
          </Card>
        </div>
        <div className="stack">
          <Card>
            <div className="section-heading">
              <h2>Personal bests</h2>
              <Trophy size={18} className="text-lime" />
            </div>
            {recentRecords.length ? (
              recentRecords.map((r) => (
                <Link
                  href={`/exercises/${r.exerciseId}`}
                  key={r.id}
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
                            ? "Most repetitions"
                            : r.metric === "distance"
                              ? "Longest distance"
                              : "Longest hold"}
                    </p>
                  </div>
                  <span className="activity-value">
                    {["weight", "estimated1rm"].includes(r.metric)
                      ? toDisplay(r.value, app.settings.unit).toFixed(1)
                      : Math.round(r.value)}
                    <small style={{ marginLeft: 4 }}>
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
              ))
            ) : (
              <Empty
                title="Good things are ahead"
                description="Your personal records will appear as you log and finish workouts."
              />
            )}
          </Card>
          <Card>
            <div className="section-heading">
              <h2>Make room for recovery</h2>
              <Leaf size={18} className="text-lime" />
            </div>
            <div className="recovery-quick">
              <Link className="recovery-tile" href="/mobility">
                <Leaf size={24} />
                <div>
                  <strong>Move a little easier</strong>
                  <p>Mobility & flexibility</p>
                </div>
                <ChevronRight size={15} className="chevron" />
              </Link>
              <Link className="recovery-tile" href="/recovery">
                <Flame size={23} />
                <div>
                  <strong>Find your active recovery</strong>
                  <p>Cardio & a full-body reset</p>
                </div>
                <ChevronRight size={15} className="chevron" />
              </Link>
              <Link className="recovery-tile" href="/pelvic-floor">
                <Wind size={24} />
                <div>
                  <strong>Breathe. Relax. Reconnect.</strong>
                  <p>Gentle pelvic floor guidance</p>
                </div>
                <ChevronRight size={15} className="chevron" />
              </Link>
            </div>
          </Card>
          <div
            className="inline text-muted"
            style={{ fontSize: 11, padding: "0 5px" }}
          >
            <ShieldCheck size={15} />
            <span>No account needed. Your health data stays here.</span>
          </div>
        </div>
      </div>
    </>
  );
}
