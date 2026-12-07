"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Activity,
  Check,
  Clock,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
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
import { db } from "@/lib/db";
import { stamp, uid } from "@/lib/utils";
import { useApp } from "@/stores/app";
import type { MobilityRoutine } from "@/types";
import { GuidedRoutine } from "./guided-routine";
const schema = z.object({
  name: z.string().trim().min(2, "Use at least two characters.").max(80),
  category: z.string().min(1).max(40),
  steps: z
    .array(
      z.object({
        exerciseId: z.string().min(1, "Choose an exercise."),
        seconds: z.coerce.number().int().min(5).max(900),
        reps: z.coerce.number().int().min(0).max(200),
      }),
    )
    .min(1)
    .max(30),
});
type CustomForm = z.infer<typeof schema>;
export function MobilityScreen() {
  const { mobilityRoutines, mobilitySessions, exercises, run, load, toast } =
    useApp();
  const [selected, setSelected] = useState<MobilityRoutine | null>(null),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState("All"),
    [createOpen, setCreateOpen] = useState(false);
  const categories = [
    "All",
    ...new Set(mobilityRoutines.map((r) => r.category)),
  ];
  const filtered = mobilityRoutines.filter(
    (r) =>
      (category === "All" || r.category === category) &&
      `${r.name} ${r.category}`.toLowerCase().includes(query.toLowerCase()),
  );
  const form = useForm<CustomForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      category: "Mobility",
      steps: [{ exerciseId: "cat-cow", seconds: 45, reps: 0 }],
    },
  });
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "steps",
  });
  const choices = useMemo(
    () =>
      exercises.filter(
        (e) =>
          ["Mobility", "Flexibility", "Balance"].includes(e.category) ||
          ["Core", "Forearms", "Grip"].some((m) =>
            e.primaryMuscles.includes(m as "Core" | "Forearms" | "Grip"),
          ),
      ),
    [exercises],
  );
  const save = form.handleSubmit(async (data) => {
    await run(async () => {
      if (
        data.steps.some(
          (step) => !exercises.some((e) => e.id === step.exerciseId),
        )
      )
        throw Error("An exercise is no longer available.");
      const now = stamp();
      await db.mobilityRoutines.put({
        id: uid(),
        createdAt: now,
        updatedAt: now,
        name: data.name,
        category: data.category,
        custom: true,
        steps: data.steps.map((s) => ({
          ...s,
          reps: s.reps || undefined,
          cue: "Keep the movement gentle and controlled. Stop for pain.",
        })),
      });
      await load();
      setCreateOpen(false);
      form.reset();
      toast("Your mobility routine is ready.");
    });
  });
  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="MOVE WELL"
        title="A little room to move."
        description="Unwind tight areas, find your balance and build a movement habit."
        action={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus size={18} />
            Create routine
          </Button>
        }
      />
      <Card className="p-6 md:p-8 overflow-hidden relative">
        <div className="max-w-xl">
          <Badge>Small moments. Better movement.</Badge>
          <h2 className="text-2xl md:text-3xl font-semibold tracking-tight mt-4">
            Make space for recovery.
          </h2>
          <p className="text-muted mt-3 leading-relaxed">
            Choose a focused flow or a full-body reset. Every step includes
            coaching, a timer and a repetition counter. A gentle range is
            enough.
          </p>
          <div className="flex flex-wrap gap-5 mt-5 text-sm text-muted">
            <span className="flex gap-2 items-center">
              <Clock size={17} />
              3–7 minute flows
            </span>
            <span className="flex gap-2 items-center">
              <Activity size={17} />
              Go at your pace
            </span>
          </div>
        </div>
      </Card>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3.5 text-muted" size={18} />
          <Input
            aria-label="Search mobility routines"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a routine"
            className="pl-10"
          />
        </div>
        <Select
          aria-label="Filter routine category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="sm:max-w-52"
        >
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
      </div>
      {filtered.length ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((r) => {
            const done = mobilitySessions.filter(
              (s) => s.routineId === r.id,
            ).length;
            return (
              <Card key={r.id} className="p-6 flex flex-col gap-4">
                <div className="flex justify-between items-center">
                  <span className="w-11 h-11 rounded-2xl bg-primary/10 text-primary grid place-items-center">
                    <Sparkles size={23} />
                  </span>
                  <Badge>{r.category}</Badge>
                </div>
                <div>
                  <h2 className="text-xl font-semibold">{r.name}</h2>
                  <p className="text-muted text-sm mt-2">
                    {r.steps.length} movements ·{" "}
                    {Math.ceil(r.steps.reduce((n, s) => n + s.seconds, 0) / 60)}{" "}
                    min {r.custom ? "· Custom" : ""}
                  </p>
                </div>
                <p className="text-sm text-muted leading-relaxed flex-1">
                  {r.steps
                    .slice(0, 3)
                    .map(
                      (s) =>
                        exercises.find((e) => e.id === s.exerciseId)?.name ??
                        "Exercise",
                    )
                    .join(" · ")}
                  {r.steps.length > 3 ? "…" : ""}
                </p>
                <div className="flex justify-between items-center gap-3">
                  <Button variant="secondary" onClick={() => setSelected(r)}>
                    Start flow
                  </Button>
                  {done > 0 && (
                    <span className="text-sm text-muted flex items-center gap-1">
                      <Check size={15} />
                      {done} completed
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Empty
          title="No matching routines"
          description="Try another search or create a routine with your favorite movements."
        />
      )}
      <section>
        <h2 className="text-xl font-semibold mb-4">Your movement history</h2>
        {mobilitySessions.length ? (
          <div className="space-y-2">
            {[...mobilitySessions]
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .slice(0, 8)
              .map((s) => (
                <Card
                  key={s.id}
                  className="p-4 flex justify-between gap-4 items-center"
                >
                  <div>
                    <h3 className="font-medium">{s.name}</h3>
                    <p className="text-sm text-muted mt-1">
                      {format(new Date(s.createdAt), "MMM d, yyyy · h:mm a")}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p>{s.completedSteps} steps</p>
                    <p className="text-muted">
                      {Math.round((s.duration / 60) * 10) / 10} active min
                    </p>
                  </div>
                </Card>
              ))}
          </div>
        ) : (
          <Empty
            title="Your first flow starts here"
            description="Completed steps and active time will appear here after you save a session."
          />
        )}
      </section>
      <p className="text-sm text-muted leading-relaxed">
        These routines are general movement guidance. Adapt the range and effort
        to you. For persistent pain or limitations, seek qualified assessment.{" "}
        <Link className="underline" href="/exercises">
          Explore individual exercises
        </Link>
        .
      </p>
      <Modal
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        title={selected?.name ?? "Guided flow"}
        description="Move gently and take a break whenever you need one."
      >
        {selected && (
          <GuidedRoutine routine={selected} onClose={() => setSelected(null)} />
        )}
      </Modal>
      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Build your own flow"
        description="Choose movements, timed intervals and optional repetition goals."
      >
        <form onSubmit={save} className="space-y-4">
          <Field label="Routine name">
            <Input {...form.register("name")} placeholder="My evening reset" />
            {form.formState.errors.name && (
              <p role="alert" className="text-red-400 text-sm">
                {form.formState.errors.name.message}
              </p>
            )}
          </Field>
          <Field label="Category">
            <Select {...form.register("category")}>
              {[
                "Mobility",
                "Flexibility",
                "Balance",
                "Core",
                "Functional",
                "Grip",
              ].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          {fields.map((f, i) => (
            <Card key={f.id} className="p-4 space-y-3">
              <div className="flex gap-2">
                <Select
                  aria-label={`Movement ${i + 1}`}
                  {...form.register(`steps.${i}.exerciseId`)}
                >
                  {choices.map((e) => (
                    <option value={e.id} key={e.id}>
                      {e.name}
                    </option>
                  ))}
                </Select>
                <Button
                  variant="ghost"
                  type="button"
                  aria-label={`Remove movement ${i + 1}`}
                  disabled={fields.length === 1}
                  onClick={() => remove(i)}
                >
                  <Trash2 size={17} />
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Seconds">
                  <Input
                    type="number"
                    min={5}
                    max={900}
                    {...form.register(`steps.${i}.seconds`)}
                  />
                </Field>
                <Field label="Reps (0 = timed)">
                  <Input
                    type="number"
                    min={0}
                    max={200}
                    {...form.register(`steps.${i}.reps`)}
                  />
                </Field>
              </div>
            </Card>
          ))}
          {form.formState.errors.steps && (
            <p role="alert" className="text-red-400 text-sm">
              Use 5–900 seconds and 0–200 repetitions for each movement.
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              type="button"
              disabled={fields.length >= 30}
              onClick={() =>
                append({ exerciseId: "cat-cow", seconds: 45, reps: 0 })
              }
            >
              <Plus size={17} />
              Add movement
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              Save routine
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
