"use client";
import { useMemo, useState } from "react";
import { format } from "date-fns";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Activity, Bike, Clock, Footprints, Heart, Plus } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Empty,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
} from "@/components/ui";
import { recoveryRoutine } from "@/data/routines";
import { db } from "@/lib/db";
import { stamp, uid } from "@/lib/utils";
import { useApp } from "@/stores/app";
import { GuidedRoutine } from "./guided-routine";
const schema = z.object({
  activity: z.enum([
    "Outdoor walk",
    "Cycling",
    "Stationary bicycle",
    "Elliptical",
    "Easy cardio",
  ]),
  minutes: z.coerce.number().min(0.5).max(600),
  distanceKm: z
    .union([z.literal(""), z.coerce.number().min(0).max(300)])
    .optional(),
});
type CardioForm = z.infer<typeof schema>;
export function RecoveryScreen() {
  const { recoverySessions, run, load, toast } = useApp();
  const [guided, setGuided] = useState(false),
    [logOpen, setLogOpen] = useState(false),
    [activity, setActivity] = useState<"walking" | "cycling">("walking");
  const routine = useMemo(
    () => ({
      ...recoveryRoutine,
      id: `active-recovery-${activity}`,
      steps: recoveryRoutine.steps.map((s, i) =>
        i === 0 ? { ...s, exerciseId: activity } : s,
      ),
    }),
    [activity],
  );
  const form = useForm<CardioForm>({
    resolver: zodResolver(schema),
    defaultValues: { activity: "Outdoor walk", minutes: 20, distanceKm: "" },
  });
  const save = form.handleSubmit(async (data) => {
    await run(async () => {
      const now = stamp();
      const distance =
        typeof data.distanceKm === "number" && data.distanceKm > 0
          ? ` · ${data.distanceKm} km`
          : "";
      await db.recoverySessions.put({
        id: uid(),
        createdAt: now,
        updatedAt: now,
        name: `${data.activity}${distance}`,
        duration: Math.round(data.minutes * 60),
        completedSteps: 1,
      });
      await load();
      setLogOpen(false);
      form.reset();
      toast("Recovery activity saved on this device.");
    });
  });
  const activeMinutes =
    recoverySessions.reduce((n, s) => n + s.duration, 0) / 60;
  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="RECOVER & RECHARGE"
        title="Make the easy days count."
        description="Gentle cardio, thoughtful mobility and space to recharge."
        action={
          <Button variant="secondary" onClick={() => setLogOpen(true)}>
            <Plus size={18} />
            Log activity
          </Button>
        }
      />
      <div className="grid xl:grid-cols-[1.6fr_1fr] gap-5">
        <Card className="p-6 md:p-8">
          <Badge>THURSDAY · ACTIVE RECOVERY</Badge>
          <div className="w-14 h-14 rounded-2xl grid place-items-center bg-primary/10 text-primary mt-6">
            <Heart size={28} />
          </div>
          <h2 className="text-3xl font-semibold tracking-tight mt-5">
            A slower pace. A stronger week.
          </h2>
          <p className="text-muted mt-3 leading-relaxed max-w-lg">
            A 30-minute guided reset: comfortable cardio, hip and upper-back
            mobility, ankle work and a little balance. Keep the effort
            conversational.
          </p>
          <div className="flex flex-wrap gap-5 text-sm text-muted my-5">
            <span className="flex items-center gap-2">
              <Clock size={17} />
              30 minutes
            </span>
            <span className="flex items-center gap-2">
              <Activity size={17} />8 movements
            </span>
          </div>
          <Field label="Cardio preference">
            <Select
              value={activity}
              onChange={(e) =>
                setActivity(e.target.value as "walking" | "cycling")
              }
              className="max-w-xs"
            >
              <option value="walking">Moderate walking</option>
              <option value="cycling">Comfortable cycling</option>
            </Select>
          </Field>
          <Button className="mt-5" onClick={() => setGuided(true)}>
            Start guided recovery
          </Button>
        </Card>
        <div className="grid sm:grid-cols-2 xl:grid-cols-1 gap-4">
          <Card className="p-6">
            <div className="text-primary mb-4">
              <Footprints size={25} />
            </div>
            <p className="text-sm text-muted">Recorded recovery time</p>
            <p className="text-3xl font-semibold mt-2">
              {Math.round(activeMinutes)}{" "}
              <span className="text-base font-normal text-muted">min</span>
            </p>
            <p className="text-sm text-muted mt-2">
              Across {recoverySessions.length} saved{" "}
              {recoverySessions.length === 1 ? "activity" : "activities"}
            </p>
          </Card>
          <Card className="p-6">
            <Bike className="text-primary mb-4" size={25} />
            <h3 className="font-semibold text-lg">Sunday is yours.</h3>
            <p className="text-sm text-muted leading-relaxed mt-2">
              Take a full rest day or choose a short, gentle flow if it feels
              good.
            </p>
            <Link
              href="/mobility"
              className="inline-block mt-4 text-sm text-primary underline underline-offset-4"
            >
              Explore gentle mobility
            </Link>
          </Card>
        </div>
      </div>
      <section>
        <h2 className="text-xl font-semibold mb-4">Inside your reset</h2>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {[
            ["Comfortable cardio", "16 min · Walking or cycling"],
            ["Mobilize gently", "10 min · Spine, hips & ankles"],
            ["Find your balance", "2 min · Single-leg balance"],
            ["Ease out", "2 min · Gentle hip flexor stretch"],
          ].map(([title, sub]) => (
            <Card className="p-5" key={title}>
              <h3 className="font-medium">{title}</h3>
              <p className="mt-2 text-sm text-muted">{sub}</p>
            </Card>
          ))}
        </div>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-4">Recovery history</h2>
        {recoverySessions.length ? (
          <div className="space-y-2">
            {[...recoverySessions]
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .slice(0, 12)
              .map((s) => (
                <Card
                  key={s.id}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <h3 className="font-medium">{s.name}</h3>
                    <p className="text-sm text-muted mt-1">
                      {format(new Date(s.createdAt), "MMM d, yyyy · h:mm a")}
                    </p>
                  </div>
                  <p className="text-sm whitespace-nowrap">
                    {Math.round((s.duration / 60) * 10) / 10} min
                  </p>
                </Card>
              ))}
          </div>
        ) : (
          <Empty
            title="Rest is part of the program"
            description="Save a guided recovery session or log a walk to start your recovery history."
          />
        )}
      </section>
      <Modal
        open={guided}
        onOpenChange={setGuided}
        title="Active recovery"
        description="Comfortable effort, easy breathing. Adapt any movement to you."
      >
        <GuidedRoutine
          routine={routine}
          record="recovery"
          onClose={() => setGuided(false)}
        />
      </Modal>
      <Modal
        open={logOpen}
        onOpenChange={setLogOpen}
        title="Log a recovery activity"
        description="Record the activity you actually completed."
      >
        <form onSubmit={save} className="space-y-4">
          <Field label="Activity">
            <Select {...form.register("activity")}>
              {[
                "Outdoor walk",
                "Cycling",
                "Stationary bicycle",
                "Elliptical",
                "Easy cardio",
              ].map((a) => (
                <option key={a}>{a}</option>
              ))}
            </Select>
          </Field>
          <Field label="Duration (minutes)">
            <Input
              type="number"
              min={0.5}
              max={600}
              step={0.5}
              {...form.register("minutes")}
            />
          </Field>
          <Field label="Distance (km, optional)">
            <Input
              type="number"
              min={0}
              max={300}
              step={0.01}
              {...form.register("distanceKm")}
            />
          </Field>
          {Object.keys(form.formState.errors).length > 0 && (
            <p className="text-red-400 text-sm" role="alert">
              Use 0.5–600 minutes and a distance from 0–300 km.
            </p>
          )}
          <Button type="submit" disabled={form.formState.isSubmitting}>
            Save activity
          </Button>
        </form>
      </Modal>
    </div>
  );
}
