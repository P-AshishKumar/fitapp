"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button, Field, Input, Select } from "@/components/ui";
import { muscleGroups } from "@/data/exercises";
import { db } from "@/lib/db";
import { stamp, uid } from "@/lib/utils";
import { useApp } from "@/stores/app";
import type { Exercise, MuscleGroup } from "@/types";
const muscle = z.enum(muscleGroups as [MuscleGroup, ...MuscleGroup[]]);
const schema = z
  .object({
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().min(10).max(1000),
    primaryMuscle: muscle,
    secondaryMuscles: z.array(muscle).max(6),
    equipment: z.string().trim().min(2).max(100),
    difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
    category: z.enum([
      "Strength",
      "Mobility",
      "Flexibility",
      "Balance",
      "Cardio",
      "Pelvic floor",
    ]),
    measurement: z.enum([
      "weight-reps",
      "bodyweight",
      "weighted-bodyweight",
      "assisted",
      "time",
      "distance",
    ]),
    unilateral: z.boolean(),
    startingPosition: z.string().trim().min(10).max(1500),
    instructions: z.string().trim().min(10).max(3000),
    breathing: z.string().trim().min(10).max(1000),
    mistakes: z.string().trim().min(5).max(1500),
    safety: z.string().trim().min(10).max(1500),
    rest: z.coerce.number().int().min(0).max(1800),
    repRange: z.string().trim().min(1).max(100),
    alternatives: z.array(z.string()).max(10),
  })
  .refine((v) => !v.secondaryMuscles.includes(v.primaryMuscle), {
    message: "Choose secondary muscles different from the primary muscle.",
    path: ["secondaryMuscles"],
  });
type Values = z.infer<typeof schema>;
const defaults: Values = {
  name: "",
  description: "",
  primaryMuscle: "Chest",
  secondaryMuscles: [],
  equipment: "Bodyweight",
  difficulty: "Beginner",
  category: "Strength",
  measurement: "weight-reps",
  unilateral: false,
  startingPosition: "",
  instructions: "",
  breathing: "Breathe steadily throughout and avoid prolonged breath holding.",
  mistakes:
    "Using momentum or a range you cannot control.\nContinuing through pain.",
  safety:
    "Choose a manageable effort and a comfortable range. Stop for pain, dizziness or unusual symptoms.",
  rest: 90,
  repRange: "8–12",
  alternatives: [],
};
export function CustomExercise({
  onCreated,
}: {
  onCreated: (id: string) => void;
}) {
  const { exercises, run, load, toast } = useApp();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });
  const save = form.handleSubmit(async (data) => {
    await run(async () => {
      if (data.alternatives.some((id) => !exercises.some((e) => e.id === id)))
        throw Error("An alternative is no longer available.");
      const id = uid(),
        now = stamp(),
        animationId = `animation-${id}`;
      const exercise: Exercise = {
        id,
        createdAt: now,
        updatedAt: now,
        name: data.name,
        description: data.description,
        primaryMuscles: [data.primaryMuscle],
        secondaryMuscles: data.secondaryMuscles,
        equipment: data.equipment,
        difficulty: data.difficulty,
        category: data.category,
        measurement: data.measurement,
        unilateral: data.unilateral,
        animationId,
        startingPosition: data.startingPosition,
        instructions: data.instructions
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        breathing: data.breathing,
        mistakes: data.mistakes
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        safety: data.safety,
        alternatives: data.alternatives,
        rest: data.rest,
        repRange: data.repRange,
        custom: true,
      };
      await db.transaction("rw", [db.exercises, db.animations], async () => {
        await db.exercises.put(exercise);
        await db.animations.put({
          id: animationId,
          exerciseId: id,
          createdAt: now,
          updatedAt: now,
          provider: "unavailable",
          poster: "/posters/exercise-placeholder.svg",
          license:
            "No demonstration licensed. Original FitTrack placeholder graphic only.",
          offlineAllowed: false,
        });
      });
      await load();
      toast("Custom exercise saved on this device.");
      onCreated(id);
    });
  });
  return (
    <form className="space-y-4" onSubmit={save}>
      <Field label="Exercise name">
        <Input
          {...form.register("name")}
          placeholder="e.g. Neutral-grip dumbbell press"
        />
      </Field>
      <Field label="Description">
        <textarea
          className="input"
          {...form.register("description")}
          placeholder="Describe the exercise and its purpose."
        />
      </Field>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Primary muscle">
          <Select {...form.register("primaryMuscle")}>
            {muscleGroups.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </Select>
        </Field>
        <Field label="Equipment">
          <Input
            {...form.register("equipment")}
            placeholder="Dumbbells, cable, bodyweight…"
          />
        </Field>
        <Field label="Exercise category">
          <Select {...form.register("category")}>
            {[
              "Strength",
              "Mobility",
              "Flexibility",
              "Balance",
              "Cardio",
              "Pelvic floor",
            ].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Field label="Difficulty">
          <Select {...form.register("difficulty")}>
            {["Beginner", "Intermediate", "Advanced"].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Field label="Tracking type">
          <Select {...form.register("measurement")}>
            <option value="weight-reps">Weight × repetitions</option>
            <option value="bodyweight">Bodyweight repetitions</option>
            <option value="weighted-bodyweight">
              Added weight + repetitions
            </option>
            <option value="assisted">Assistance + repetitions</option>
            <option value="time">Timed exercise</option>
            <option value="distance">Distance + time</option>
          </Select>
        </Field>
        <Field label="Rest (seconds)">
          <Input type="number" min={0} max={1800} {...form.register("rest")} />
        </Field>
      </div>
      <label className="flex items-center gap-3 text-sm">
        <input
          className="w-5 h-5 accent-[#C4ED65]"
          type="checkbox"
          {...form.register("unilateral")}
        />
        Track left and right sides
      </label>
      <Field label="Starting position">
        <textarea
          className="input"
          {...form.register("startingPosition")}
          placeholder="Explain a stable, comfortable setup."
        />
      </Field>
      <Field label="Movement instructions (one step per line)">
        <textarea
          className="input min-h-28"
          {...form.register("instructions")}
          placeholder={
            "Set up with control.\nPerform the movement through a comfortable range.\nReturn slowly."
          }
        />
      </Field>
      <details className="rounded-xl border border-border p-4">
        <summary className="cursor-pointer font-medium text-sm">
          Coaching, muscles & alternatives
        </summary>
        <div className="mt-4 space-y-4">
          <fieldset>
            <legend className="text-sm text-muted mb-3">
              Secondary muscles (up to six)
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {muscleGroups.map((m) => (
                <label key={m} className="flex gap-2 items-center text-sm">
                  <input
                    type="checkbox"
                    className="accent-[#C4ED65]"
                    value={m}
                    {...form.register("secondaryMuscles")}
                  />
                  {m}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="Breathing guidance">
            <textarea className="input" {...form.register("breathing")} />
          </Field>
          <Field label="Common mistakes (one per line)">
            <textarea className="input" {...form.register("mistakes")} />
          </Field>
          <Field label="Safety considerations">
            <textarea className="input" {...form.register("safety")} />
          </Field>
          <Field label="Recommended repetition range">
            <Input {...form.register("repRange")} />
          </Field>
          <Field
            label="Alternative exercises (optional)"
            hint="Select up to ten alternatives. Hold Command or Control to select several on desktop."
          >
            <select
              multiple
              className="input min-h-28"
              {...form.register("alternatives")}
            >
              {exercises.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </details>
      <p className="text-sm text-muted leading-relaxed">
        Your exercise starts with an explicitly labeled animation fallback.
        Licensed media can be mapped later; creating an exercise does not add a
        demonstration.
      </p>
      {Object.keys(form.formState.errors).length > 0 && (
        <div
          className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300"
          role="alert"
        >
          {Object.entries(form.formState.errors).map(([key, error]) => (
            <p key={key}>
              {key.replace(/([A-Z])/g, " $1")}:{" "}
              {error?.message ?? "Check this value."}
            </p>
          ))}
        </div>
      )}
      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Saving…" : "Create exercise"}
      </Button>
    </form>
  );
}
