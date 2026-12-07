"use client";
import { useShallow } from "zustand/react/shallow";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  Clock3,
  Dumbbell,
  Leaf,
  Play,
  Settings2,
  Target,
} from "lucide-react";
import { Badge, Button, Card, PageHeader } from "@/components/ui";
import { useApp } from "@/stores/app";
import { isWorking } from "@/lib/calculations";
import type { WorkoutRoutine } from "@/types";
const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export function WorkoutSelection() {
  const app = useApp(
      useShallow((s) => ({
        sessions: s.sessions,
        schedule: s.schedule,
        routines: s.routines,
        start: s.start,
        run: s.run,
      })),
    ),
    router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const active = app.sessions.find((s) => s.status !== "completed");
  const today = app.schedule.find((s) => s.day === new Date().getDay());
  const start = async (r: WorkoutRoutine) => {
    setBusy(r.id);
    const id = await app.run(() => app.start(r));
    setBusy(null);
    if (id) router.push("/workout/active");
  };
  return (
    <>
      <PageHeader
        eyebrow="Show up for yourself"
        title="Your next stronger."
        description="A balanced five-day program. Built for strength, designed to fit your life."
        action={
          <Button asChild variant="outline">
            <Link href="/routines">
              <Settings2 size={17} />
              Manage routines
            </Link>
          </Button>
        }
      />
      {active && (
        <div className="resume-banner">
          <Activity size={23} />
          <div>
            <strong>{active.name} is in progress</strong>
            <p>Your session is saved on this device.</p>
          </div>
          <Button asChild>
            <Link href="/workout/active">Resume workout</Link>
          </Button>
        </div>
      )}
      <Card className="program-banner">
        <Target size={29} />
        <div>
          <h2>Push · Pull · Legs · Upper · Lower</h2>
          <p>
            ~60 minutes, including warm-up and cooldown. Prioritize good
            technique and enough rest.
          </p>
        </div>
      </Card>
      <div className="routine-grid">
        {[...app.routines]
          .sort((a, b) => a.day - b.day)
          .map((r, i) => {
            const scheduled = app.schedule.find((s) => s.routineId === r.id);
            const isToday = today?.routineId === r.id;
            return (
              <Card
                key={r.id}
                className="routine-card"
                style={isToday ? { borderColor: "#c4ed6570" } : undefined}
              >
                <div className="routine-card-header">
                  <span className="routine-number">
                    SESSION {String(i + 1).padStart(2, "0")}
                  </span>
                  <Badge className={isToday ? "badge-lime" : ""}>
                    {isToday
                      ? "TODAY"
                      : days[scheduled?.day ?? r.day].toUpperCase()}
                  </Badge>
                </div>
                <h2>{r.name}</h2>
                <p>{r.subtitle}</p>
                <div className="routine-muscles">
                  {r.muscles.map((m) => (
                    <Badge key={m}>{m}</Badge>
                  ))}
                </div>
                <div className="routine-stats">
                  <span>
                    <Clock3 size={14} />
                    {r.duration} min
                  </span>
                  <span>
                    <Dumbbell size={14} />
                    {r.exercises.filter((e) => !e.optional).length} exercises
                  </span>
                  <span>
                    <Target size={14} />
                    {r.exercises
                      .filter((e) => !e.optional)
                      .reduce(
                        (n, e) => n + e.sets.filter(isWorking).length,
                        0,
                      )}{" "}
                    sets
                  </span>
                </div>
                <div className="routine-card-actions">
                  <Button
                    disabled={!!busy}
                    onClick={() => void start(r)}
                    variant={isToday ? "default" : "secondary"}
                  >
                    <Play size={15} />
                    {busy === r.id ? "Preparing…" : "Start workout"}
                  </Button>
                  <Button asChild variant="outline">
                    <Link href={`/routines/${r.id}`}>Details</Link>
                  </Button>
                </div>
              </Card>
            );
          })}
        <Card className="routine-card">
          <div className="routine-card-header">
            <span className="routine-number">RESET & RECOVER</span>
            <Leaf size={18} className="text-lime" />
          </div>
          <h2>Recovery days</h2>
          <p>
            A 30-minute Thursday reset. Sunday is for rest, with optional gentle
            mobility.
          </p>
          <div className="routine-muscles">
            <Badge>Easy cardio</Badge>
            <Badge>Mobility</Badge>
            <Badge>Balance</Badge>
          </div>
          <div className="routine-stats">
            <span>
              <Clock3 size={14} />
              Your own pace
            </span>
          </div>
          <div className="routine-card-actions">
            <Button asChild variant="secondary">
              <Link href="/recovery">
                <Leaf size={16} />
                Explore recovery
              </Link>
            </Button>
          </div>
        </Card>
      </div>
      <Card style={{ marginTop: 25 }}>
        <div className="section-heading">
          <h2>A thoughtful 60 minutes</h2>
          <Badge>PLANNING TARGET</Badge>
        </div>
        <div className="program-structure">
          {[
            ["5", "Warm up"],
            ["5", "Activate & mobilize"],
            ["20", "Compound strength"],
            ["20", "Hypertrophy"],
            ["7", "Core & accessories"],
            ["3", "Cool down"],
          ].map(([mins, label]) => (
            <div className="structure-step" key={label}>
              <strong>
                {mins}
                <span>MIN</span>
              </strong>
              <p>{label}</p>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
