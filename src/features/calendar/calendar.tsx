"use client";
import { useShallow } from "zustand/react/shallow";
import Link from "next/link";
import { useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Leaf,
  Settings2,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Field,
  Modal,
  PageHeader,
  Select,
} from "@/components/ui";
import { useApp } from "@/stores/app";
import { db } from "@/lib/db";
import { stamp } from "@/lib/utils";
const dayNames = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export function CalendarPage() {
  const app = useApp(
    useShallow((s) => ({
      sessions: s.sessions,
      schedule: s.schedule,
      routines: s.routines,
      load: s.load,
      toast: s.toast,
      run: s.run,
    })),
  );
  const [month, setMonth] = useState(startOfMonth(new Date())),
    [selected, setSelected] = useState<Date | null>(null),
    [editing, setEditing] = useState(false);
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  });
  const completed = app.sessions.filter((s) => s.status === "completed");
  const selectedPlan = selected
    ? app.schedule.find((s) => s.day === selected.getDay())
    : undefined;
  const selectedRoutine = app.routines.find(
    (r) => r.id === selectedPlan?.routineId,
  );
  const selectedSessions = selected
    ? completed.filter((s) => isSameDay(new Date(s.startedAt), selected))
    : [];
  const update = async (day: number, value: string) => {
    await app.run(async () => {
      const old = app.schedule.find((s) => s.day === day);
      if (!old) return;
      const routine = app.routines.find((r) => r.id === value);
      await db.schedule.put({
        ...old,
        routineId: routine?.id,
        label:
          routine?.name ?? (value === "recovery" ? "Active recovery" : "Rest"),
        updatedAt: stamp(),
      });
      await app.load();
      app.toast("Weekly schedule updated.");
    });
  };
  return (
    <>
      <PageHeader
        eyebrow="A rhythm for your week"
        title="Make space to move."
        description="Your training, recovery and well-earned rest days, all in one place."
        action={
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Settings2 size={16} />
            Edit weekly schedule
          </Button>
        }
      />
      <Card className="calendar-card">
        <div className="calendar-toolbar">
          <h2>{format(month, "MMMM yyyy")}</h2>
          <div className="inline" style={{ gap: 5 }}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMonth(startOfMonth(new Date()))}
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous month"
              onClick={() => setMonth(subMonths(month, 1))}
            >
              <ChevronLeft size={18} />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next month"
              onClick={() => setMonth(addMonths(month, 1))}
            >
              <ChevronRight size={18} />
            </Button>
          </div>
        </div>
        <div className="calendar-grid">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <span className="calendar-weekday" key={d}>
              {d}
            </span>
          ))}
          {days.map((d) => {
            const plan = app.schedule.find((s) => s.day === d.getDay());
            const saved = completed.filter((s) =>
              isSameDay(new Date(s.startedAt), d),
            );
            return (
              <button
                className={`calendar-cell ${!isSameMonth(d, month) ? "outside" : ""} ${isSameDay(d, new Date()) ? "today" : ""}`}
                key={d.toISOString()}
                style={{
                  background: isSameDay(d, new Date())
                    ? "#c4ed6509"
                    : "transparent",
                  color: "inherit",
                  textAlign: "left",
                }}
                onClick={() => setSelected(d)}
                aria-label={`${format(d, "EEEE, MMMM d")}: ${saved.length ? `${saved.length} completed workout${saved.length > 1 ? "s" : ""}` : (plan?.label ?? "Rest")}`}
              >
                <span className="calendar-day">{format(d, "d")}</span>
                {saved.length ? (
                  saved.slice(0, 2).map((s) => (
                    <span key={s.id} className="calendar-event completed">
                      ✓ {s.name}
                    </span>
                  ))
                ) : (
                  <span className="calendar-event">
                    {plan?.label ?? "Rest"}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="week-legend">
          <span className="inline" style={{ gap: 6 }}>
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: 9,
                background: "var(--lime)",
              }}
            />
            Completed workout
          </span>
          <span>Tap a day to explore</span>
        </div>
      </Card>
      <div className="grid-3" style={{ marginTop: 23 }}>
        <Card>
          <Dumbbell size={22} className="text-lime" />
          <h3 style={{ margin: "15px 0 10px" }}>Train with purpose</h3>
          <p className="text-muted" style={{ fontSize: 13 }}>
            Five focused sessions with room for warm-up, steady progress and a
            proper cooldown.
          </p>
        </Card>
        <Card>
          <Leaf size={22} className="text-lime" />
          <h3 style={{ margin: "15px 0 10px" }}>Recovery has a place</h3>
          <p className="text-muted" style={{ fontSize: 13 }}>
            Thursday is active recovery. Sunday is a rest day with optional
            gentle mobility.
          </p>
        </Card>
        <Card>
          <CalendarDays size={22} className="text-lime" />
          <h3 style={{ margin: "15px 0 10px" }}>Build your own rhythm</h3>
          <p className="text-muted" style={{ fontSize: 13 }}>
            Change the recurring weekly schedule to fit your life. Completed
            workouts stay exactly as logged.
          </p>
        </Card>
      </div>
      <Modal
        open={!!selected}
        onOpenChange={(v) => !v && setSelected(null)}
        title={selected ? format(selected, "EEEE, MMMM d") : "Your day"}
        description="Your schedule and saved training for this day."
      >
        {selectedSessions.length > 0 && (
          <div className="stack" style={{ gap: 12, marginBottom: 22 }}>
            {selectedSessions.map((s) => (
              <Link
                href={`/history/${s.id}`}
                key={s.id}
                className="recovery-tile"
                onClick={() => setSelected(null)}
              >
                <Check size={20} />
                <div>
                  <strong>{s.name}</strong>
                  <p>Completed workout · View session</p>
                </div>
                <ChevronRight size={16} className="chevron" />
              </Link>
            ))}
          </div>
        )}
        <Card style={{ background: "var(--bg)" }}>
          <Badge className="badge-lime">RECURRING PLAN</Badge>
          <h2 style={{ margin: "15px 0 10px" }}>
            {selectedPlan?.label ?? "Rest"}
          </h2>
          <p className="text-muted" style={{ fontSize: 14, marginBottom: 20 }}>
            {selectedRoutine
              ? `${selectedRoutine.duration} minutes · ${selectedRoutine.muscles.join(", ")}`
              : selectedPlan?.label === "Active recovery"
                ? "30 minutes of comfortable cardio, mobility and balance."
                : "Let recovery do its work. Gentle mobility is optional."}
          </p>
          <Button asChild>
            <Link
              href={
                selectedRoutine
                  ? `/routines/${selectedRoutine.id}`
                  : selectedPlan?.label === "Active recovery"
                    ? "/recovery"
                    : "/mobility"
              }
              onClick={() => setSelected(null)}
            >
              {selectedRoutine
                ? "View workout"
                : selectedPlan?.label === "Active recovery"
                  ? "Explore recovery"
                  : "Explore gentle mobility"}
            </Link>
          </Button>
        </Card>
      </Modal>
      <Modal
        open={editing}
        onOpenChange={setEditing}
        title="Your weekly rhythm"
        description="Changes repeat every week. Your saved workout history stays unchanged."
      >
        <div className="schedule-editor">
          {[1, 2, 3, 4, 5, 6, 0].map((day) => {
            const plan = app.schedule.find((s) => s.day === day);
            return (
              <div className="schedule-edit-row" key={day}>
                <span>{dayNames[day]}</span>
                <Field label={`${dayNames[day]} plan`}>
                  <Select
                    aria-label={`${dayNames[day]} workout`}
                    value={
                      plan?.routineId ??
                      (plan?.label === "Active recovery" ? "recovery" : "rest")
                    }
                    onChange={(e) => void update(day, e.target.value)}
                  >
                    {app.routines.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                    <option value="recovery">Active recovery</option>
                    <option value="rest">Rest</option>
                  </Select>
                </Field>
              </div>
            );
          })}
        </div>
        <Button
          onClick={() => setEditing(false)}
          style={{ width: "100%", marginTop: 25 }}
        >
          Done
        </Button>
      </Modal>
    </>
  );
}
