"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Empty } from "@/components/ui";
const RoutineDetail = dynamic(() =>
  import("@/features/routines/routine-screens").then((m) => m.RoutineDetail),
);
const WorkoutHistoryDetail = dynamic(() =>
  import("@/features/history/history").then((m) => m.WorkoutHistoryDetail),
);
const ExerciseDetail = dynamic(() =>
  import("@/features/exercises/exercise-screens").then((m) => m.ExerciseDetail),
);
/** The cached offline document can resolve local custom ids without any server data. */
export function OfflineContent() {
  const [path, setPath] = useState("");
  useEffect(() => {
    setPath(window.location.pathname);
  }, []);
  const parts = path.split("/").filter(Boolean);
  const id = parts[1];
  if (id && parts[0] === "routines") return <RoutineDetail id={id} />;
  if (id && parts[0] === "history") return <WorkoutHistoryDetail id={id} />;
  if (id && parts[0] === "exercises") return <ExerciseDetail id={id} />;
  return (
    <Empty
      title="You’re offline"
      description="Cached workouts and your local progress are ready. Reconnect once to download any pages you haven’t opened yet."
      action={
        <Button asChild>
          <Link href="/workout">Your workouts</Link>
        </Button>
      }
    />
  );
}
