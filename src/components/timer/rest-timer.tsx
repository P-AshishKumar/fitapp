"use client";
import { useEffect, useRef } from "react";
import { Pause, Play, SkipForward, Timer } from "lucide-react";
import { useApp } from "@/stores/app";
import { useNow } from "@/hooks/use-now";
import { timerRemaining } from "@/lib/calculations";
import { clock } from "@/lib/utils";
import { feedback } from "@/lib/feedback";
import { Button } from "@/components/ui";
export function RestTimer() {
  const { timer, editTimer, settings, run } = useApp();
  const now = useNow(),
    notified = useRef("");
  const remaining = timer ? timerRemaining(timer, now) : 0;
  useEffect(() => {
    if (
      timer?.status === "running" &&
      remaining === 0 &&
      notified.current !== timer.updatedAt
    ) {
      notified.current = timer.updatedAt;
      feedback(settings);
      void run(() => editTimer("skip"));
    }
  }, [timer, remaining, settings, run, editTimer]);
  if (!timer || timer.status === "done") return null;
  const fraction = Math.min(1, remaining / Math.max(1, timer.duration));
  return (
    <aside
      aria-label="Rest timer"
      className="rest-timer fixed z-40 flex items-center gap-3 rounded-2xl border border-primary/30 bg-card p-3 shadow-2xl"
      data-testid="rest-timer"
    >
      <div className="relative h-14 w-14 shrink-0">
        <svg viewBox="0 0 60 60" className="h-full w-full -rotate-90">
          <circle
            cx="30"
            cy="30"
            r="25"
            fill="none"
            stroke="var(--border)"
            strokeWidth="3"
          />
          <circle
            cx="30"
            cy="30"
            r="25"
            fill="none"
            stroke="#C4ED65"
            strokeWidth="3"
            strokeDasharray={157}
            strokeDashoffset={157 * (1 - fraction)}
            strokeLinecap="round"
          />
        </svg>
        <Timer className="absolute inset-0 m-auto text-primary" size={20} />
      </div>
      <div className="min-w-[65px]">
        <p className="text-xs text-muted">
          {timer.status === "paused" ? "Rest paused" : "Rest & reset"}
        </p>
        <p
          className="font-mono text-xl font-semibold tabular-nums"
          role="timer"
        >
          {clock(remaining)}
        </p>
      </div>
      <div className="flex items-center gap-1">
        <Button
          size="sm"
          variant="ghost"
          aria-label="Subtract 15 seconds"
          onClick={() => void run(() => editTimer(-15))}
        >
          −15
        </Button>
        <Button
          size="sm"
          variant="ghost"
          aria-label="Add 15 seconds"
          onClick={() => void run(() => editTimer(15))}
        >
          +15
        </Button>
        <Button
          size="sm"
          variant="ghost"
          aria-label="Add 30 seconds"
          onClick={() => void run(() => editTimer(30))}
        >
          +30
        </Button>
        <Button
          size="icon"
          variant="secondary"
          aria-label={
            timer.status === "paused" ? "Resume rest timer" : "Pause rest timer"
          }
          onClick={() =>
            void run(() =>
              editTimer(timer.status === "paused" ? "resume" : "pause"),
            )
          }
        >
          {timer.status === "paused" ? <Play size={16} /> : <Pause size={16} />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Skip rest"
          onClick={() => void run(() => editTimer("skip"))}
        >
          <SkipForward size={18} />
        </Button>
      </div>
    </aside>
  );
}
