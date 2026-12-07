"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { format } from "date-fns";
import { Scale, ShieldCheck, UserRound, Settings2 } from "lucide-react";
import {
  Button,
  Card,
  Field,
  Input,
  Select,
  PageHeader,
  Empty,
  Badge,
} from "@/components/ui";
import { useApp, newEntity } from "@/stores/app";
import { db } from "@/lib/db";
import { toDisplay, toKg } from "@/lib/calculations";
const optionalPositive = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || (Number.isFinite(Number(v)) && Number(v) > 0),
    "Enter a positive number.",
  );
const profileSchema = z.object({
  name: z.string().trim().max(100, "Use 100 characters or fewer."),
  goal: z.string().trim().min(1, "Choose a goal.").max(500),
  height: optionalPositive.refine(
    (v) => v === "" || Number(v) <= 300,
    "Enter a height up to 300 cm.",
  ),
});
const measurementSchema = z.object({
  weight: z
    .string()
    .trim()
    .refine(
      (v) => Number.isFinite(Number(v)) && Number(v) > 0,
      "Enter a positive weight.",
    ),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((v) => {
      const d = new Date(`${v}T12:00:00`);
      return (
        !Number.isNaN(d.getTime()) &&
        format(d, "yyyy-MM-dd") === v &&
        v <= format(new Date(), "yyyy-MM-dd")
      );
    }, "Choose a valid date up to today."),
});
type ProfileForm = z.infer<typeof profileSchema>;
type WeightForm = z.infer<typeof measurementSchema>;
export function ProfileScreen() {
  const { profile, settings, measurements, sessions, setProfile, load, toast } =
    useApp();
  const [notice, setNotice] = useState("");
  const form = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: profile?.name ?? "",
      goal: profile?.goal ?? "Build strength & feel better",
      height: profile?.heightCm?.toString() ?? "",
    },
  });
  const weightForm = useForm<WeightForm>({
    resolver: zodResolver(measurementSchema),
    defaultValues: { weight: "", date: format(new Date(), "yyyy-MM-dd") },
  });
  const save = async (values: ProfileForm) => {
    try {
      await setProfile({
        name: values.name,
        goal: values.goal,
        heightCm: values.height ? Number(values.height) : undefined,
      });
      toast("Profile saved on this device.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Unable to save profile.");
    }
  };
  const addWeight = async (values: WeightForm) => {
    const weightKg = toKg(Number(values.weight), settings.unit);
    if (weightKg > 700) {
      weightForm.setError("weight", {
        message: `Enter a weight up to ${toDisplay(700, settings.unit)} ${settings.unit}.`,
      });
      return;
    }
    try {
      await db.transaction("rw", [db.measurements, db.profiles], async () => {
        await db.measurements.put({
          ...newEntity(),
          date: values.date,
          weightKg,
        });
        const current = await db.profiles.get("profile");
        if (current)
          await db.profiles.put({
            ...current,
            bodyweightKg: weightKg,
            updatedAt: new Date().toISOString(),
          });
      });
      await load();
      weightForm.reset({ weight: "", date: format(new Date(), "yyyy-MM-dd") });
      toast("Bodyweight recorded.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Unable to record weight.");
    }
  };
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="YOUR SPACE"
        title="Make it yours."
        description="Your goals. Your pace. Your progress."
        action={
          <Button asChild variant="secondary">
            <Link href="/settings">
              <Settings2 size={18} /> Settings
            </Link>
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card className="space-y-6 p-6">
          <div className="flex items-center gap-4">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <UserRound size={30} />
            </div>
            <div>
              <h2 className="text-xl font-semibold">
                {profile?.name || "Your profile"}
              </h2>
              <p className="text-sm text-muted">
                {sessions.filter((s) => s.status === "completed").length}{" "}
                workouts in your story
              </p>
            </div>
          </div>
          <form onSubmit={form.handleSubmit(save)} className="space-y-5">
            <Field label="Your name" hint={form.formState.errors.name?.message}>
              <Input
                {...form.register("name")}
                placeholder="What should we call you?"
                autoComplete="given-name"
                maxLength={100}
              />
            </Field>
            <Field
              label="Training goal"
              hint={form.formState.errors.goal?.message}
            >
              <Select {...form.register("goal")}>
                <option>Build strength & feel better</option>
                <option>Build muscle</option>
                <option>Improve mobility</option>
                <option>Train consistently</option>
                <option>General fitness</option>
              </Select>
            </Field>
            <Field
              label="Height (cm)"
              hint={form.formState.errors.height?.message}
            >
              <Input
                {...form.register("height")}
                type="number"
                min="1"
                max="300"
                step="0.1"
                placeholder="Optional"
                inputMode="decimal"
              />
            </Field>
            <Button disabled={form.formState.isSubmitting} type="submit">
              {form.formState.isSubmitting ? "Saving…" : "Save profile"}
            </Button>
          </form>
        </Card>
        <div className="space-y-6">
          <Card className="space-y-5 p-6">
            <div className="flex items-center gap-3">
              <Scale className="text-primary" size={22} />
              <h2 className="text-xl font-semibold">Bodyweight check-in</h2>
            </div>
            <p className="text-sm text-muted">
              An optional measurement. Trends are more useful than any single
              number.
            </p>
            <form
              onSubmit={weightForm.handleSubmit(addWeight)}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-3">
                <Field
                  label={`Weight (${settings.unit})`}
                  hint={weightForm.formState.errors.weight?.message}
                >
                  <Input
                    {...weightForm.register("weight")}
                    type="number"
                    min="1"
                    step="0.1"
                    inputMode="decimal"
                    placeholder={
                      profile?.bodyweightKg
                        ? String(toDisplay(profile.bodyweightKg, settings.unit))
                        : "0.0"
                    }
                  />
                </Field>
                <Field
                  label="Date"
                  hint={weightForm.formState.errors.date?.message}
                >
                  <Input
                    {...weightForm.register("date")}
                    type="date"
                    max={format(new Date(), "yyyy-MM-dd")}
                  />
                </Field>
              </div>
              <Button
                variant="secondary"
                type="submit"
                disabled={weightForm.formState.isSubmitting}
              >
                Record bodyweight
              </Button>
            </form>
          </Card>
          <Card className="flex items-start gap-3 p-5">
            <ShieldCheck className="mt-1 shrink-0 text-primary" size={22} />
            <div>
              <h3 className="font-medium">Private by default</h3>
              <p className="mt-1 text-sm text-muted">
                Your fitness data stays in this browser. No account, analytics
                trackers, or automatic cloud sync.
              </p>
            </div>
          </Card>
        </div>
      </div>
      {notice && (
        <p role="alert" className="text-red-300">
          {notice}
        </p>
      )}
      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Recent measurements</h2>
          <Badge>{settings.unit}</Badge>
        </div>
        {measurements.length ? (
          <div className="divide-y divide-border">
            {[...measurements]
              .sort(
                (a, b) =>
                  b.date.localeCompare(a.date) ||
                  b.createdAt.localeCompare(a.createdAt),
              )
              .slice(0, 12)
              .map((m) => (
                <div
                  className="flex items-center justify-between py-3"
                  key={m.id}
                >
                  <span className="text-muted">
                    {format(new Date(`${m.date}T12:00:00`), "MMM d, yyyy")}
                  </span>
                  <span className="font-medium tabular-nums">
                    {toDisplay(m.weightKg, settings.unit)} {settings.unit}
                  </span>
                </div>
              ))}
          </div>
        ) : (
          <Empty
            title="No measurements yet"
            description="Record your first check-in whenever you’re ready."
          />
        )}
      </Card>
    </div>
  );
}
