"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock3,
  Dumbbell,
  Flame,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { useApp, newEntity } from "@/stores/app";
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
import { plannedSet } from "@/data/routines";
import { uid } from "@/lib/utils";
import { toDisplay, toKg } from "@/lib/calculations";
import type { GuideStep, WorkoutRoutine } from "@/types";
const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export function RoutineList() {
  const app = useApp(),
    router = useRouter();
  const [open, setOpen] = useState(false),
    [name, setName] = useState("");
  return (
    <>
      <PageHeader
        eyebrow="MAKE IT YOURS"
        title="Your routines"
        description="A plan that grows with you."
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus size={17} />
            New routine
          </Button>
        }
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {app.routines.map((r) => (
          <Card key={r.id} className="p-6">
            <div className="flex justify-between">
              <div className="mb-5 rounded-xl bg-primary/10 p-3 text-primary w-fit">
                <Dumbbell size={24} />
              </div>
              <Badge>{days[r.day]}</Badge>
            </div>
            <h2 className="text-2xl font-semibold mb-1">{r.name}</h2>
            <p className="text-sm text-muted mb-4">{r.subtitle}</p>
            <div className="flex flex-wrap gap-1 mb-5">
              {r.muscles.slice(0, 4).map((m) => (
                <Badge key={m}>{m}</Badge>
              ))}
            </div>
            <p className="text-sm text-muted mb-5">
              {r.exercises.filter((e) => !e.optional).length} exercises ·{" "}
              {r.duration} min target
            </p>
            <Button variant="secondary" className="w-full" asChild>
              <Link href={`/routines/${r.id}`}>View & edit routine</Link>
            </Button>
          </Card>
        ))}
      </div>
      <Modal open={open} onOpenChange={setOpen} title="Create a routine">
        <Field label="Routine name">
          <Input
            value={name}
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
            placeholder="My strength session"
          />
        </Field>
        <Button
          className="mt-4"
          disabled={!name.trim()}
          onClick={() =>
            void app.run(async () => {
              const routine: WorkoutRoutine = {
                ...newEntity(),
                name: name.trim(),
                subtitle: "Your custom training plan",
                day: 1,
                duration: 60,
                muscles: [],
                exercises: [
                  {
                    id: uid(),
                    exerciseId: "bench-press",
                    rest: app.settings.defaultRest,
                    optional: false,
                    notes: "",
                    sets: Array.from({ length: 3 }, () =>
                      plannedSet(uid(), 8, 12),
                    ),
                  },
                ],
                warmup: [
                  { exerciseId: "walking", seconds: 300, cue: "Start gently." },
                ],
                cooldown: [
                  {
                    exerciseId: "breathing",
                    seconds: 180,
                    cue: "Breathe comfortably.",
                  },
                ],
              };
              await app.saveRoutine(routine);
              router.push(`/routines/${routine.id}`);
            })
          }
        >
          Create routine
        </Button>
      </Modal>
    </>
  );
}
export function RoutineDetail({ id }: { id: string }) {
  const app = useApp(),
    router = useRouter(),
    source = app.routines.find((r) => r.id === id);
  const [draft, setDraft] = useState<WorkoutRoutine | null>(null),
    [editing, setEditing] = useState(false),
    [add, setAdd] = useState(""),
    [saveBusy, setSaveBusy] = useState(false);
  useEffect(() => {
    if (source) setDraft(structuredClone(source));
  }, [source]);
  if (!app.ready) return null;
  if (!source || !draft)
    return (
      <Empty
        title="Routine not found"
        action={
          <Button asChild>
            <Link href="/routines">All routines</Link>
          </Button>
        }
      />
    );
  const update = (fn: (r: WorkoutRoutine) => void) =>
    setDraft((old) => {
      const next = structuredClone(old!);
      fn(next);
      return next;
    });
  const setCount = draft.exercises
    .filter((e) => !e.optional)
    .flatMap((e) => e.sets)
    .filter((s) => s.type !== "warmup").length;
  const valid =
    draft.name.trim().length > 0 &&
    draft.exercises.length > 0 &&
    draft.duration >= 5 &&
    draft.duration <= 240 &&
    draft.exercises.every(
      (e) =>
        e.rest >= 0 &&
        e.rest <= 1800 &&
        e.sets.length > 0 &&
        e.sets.length <= 20 &&
        e.sets.every(
          (s) =>
            s.reps >= 0 &&
            s.maxReps >= s.reps &&
            s.weightKg >= 0 &&
            s.rir >= 0 &&
            s.rir <= 10,
        ),
    );
  return (
    <>
      <PageHeader
        eyebrow="YOUR TRAINING PLAN"
        title={source.name}
        description={`${source.subtitle} · ${days[source.day]}`}
        action={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setEditing(!editing);
                setDraft(structuredClone(source));
              }}
            >
              {editing ? "Cancel" : "Edit routine"}
            </Button>
            {!editing && (
              <Button
                onClick={() =>
                  void app.run(async () => {
                    await app.start(source);
                    router.push("/workout/active");
                  })
                }
              >
                Start workout
              </Button>
            )}
          </div>
        }
      />
      {editing && (
        <Card className="p-5 mb-5 grid gap-4 sm:grid-cols-2">
          <Field label="Routine name">
            <Input
              value={draft.name}
              maxLength={80}
              onChange={(e) =>
                update((r) => {
                  r.name = e.target.value;
                })
              }
            />
          </Field>
          <Field label="Session target (minutes)">
            <Input
              type="number"
              min="5"
              max="240"
              value={draft.duration}
              onChange={(e) =>
                update((r) => {
                  r.duration = Number(e.target.value);
                })
              }
            />
          </Field>
          <Field label="Default day">
            <Select
              value={draft.day}
              onChange={(e) =>
                update((r) => {
                  r.day = Number(e.target.value);
                })
              }
            >
              {days.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Subtitle">
            <Input
              value={draft.subtitle}
              onChange={(e) =>
                update((r) => {
                  r.subtitle = e.target.value;
                })
              }
            />
          </Field>
        </Card>
      )}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <Card className="p-4">
          <Clock3 size={18} className="text-primary mb-2" />
          <p className="text-2xl font-semibold">
            {draft.duration}
            <span className="text-sm text-muted"> min</span>
          </p>
          <span className="text-xs text-muted">Planning target</span>
        </Card>
        <Card className="p-4">
          <Dumbbell size={18} className="text-primary mb-2" />
          <p className="text-2xl font-semibold">
            {draft.exercises.filter((e) => !e.optional).length}
          </p>
          <span className="text-xs text-muted">Main exercises</span>
        </Card>
        <Card className="p-4">
          <Flame size={18} className="text-primary mb-2" />
          <p className="text-2xl font-semibold">{setCount}</p>
          <span className="text-xs text-muted">Working sets</span>
        </Card>
      </div>
      <div className="space-y-4">
        {draft.exercises.map((rx, i) => {
          const exercise = app.exercises.find((e) => e.id === rx.exerciseId);
          return (
            <Card className="p-5" key={rx.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted mb-1">
                    {rx.optional ? "Optional accessory" : `Exercise ${i + 1}`}
                  </p>
                  <h2 className="font-semibold text-lg">
                    <Link href={`/exercises/${rx.exerciseId}`}>
                      {exercise?.name ?? rx.exerciseId}
                    </Link>
                  </h2>
                  <p className="text-sm text-muted mt-1">
                    {rx.sets.length} sets ·{" "}
                    {rx.sets[0]?.seconds
                      ? `${rx.sets[0].seconds} sec`
                      : `${rx.sets[0]?.reps}–${rx.sets[0]?.maxReps} reps`}{" "}
                    · {rx.rest}s rest {exercise?.unilateral && "· each side"}
                  </p>
                </div>
                {editing && (
                  <div className="flex">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Move ${exercise?.name} up`}
                      disabled={i === 0}
                      onClick={() =>
                        update((r) => {
                          [r.exercises[i - 1], r.exercises[i]] = [
                            r.exercises[i],
                            r.exercises[i - 1],
                          ];
                        })
                      }
                    >
                      <ChevronUp size={17} />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Move ${exercise?.name} down`}
                      disabled={i === draft.exercises.length - 1}
                      onClick={() =>
                        update((r) => {
                          [r.exercises[i + 1], r.exercises[i]] = [
                            r.exercises[i],
                            r.exercises[i + 1],
                          ];
                        })
                      }
                    >
                      <ChevronDown size={17} />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Remove ${exercise?.name}`}
                      onClick={() =>
                        update((r) => {
                          r.exercises.splice(i, 1);
                        })
                      }
                    >
                      <Trash2 size={17} />
                    </Button>
                  </div>
                )}
              </div>
              {editing && (
                <div className="mt-4 space-y-3 border-t border-border pt-4">
                  <div className="grid sm:grid-cols-3 gap-3">
                    <Field label="Exercise">
                      <Select
                        value={rx.exerciseId}
                        onChange={(e) =>
                          update((r) => {
                            r.exercises[i].exerciseId = e.target.value;
                          })
                        }
                      >
                        {app.exercises.map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.name}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Rest (seconds)">
                      <Input
                        type="number"
                        min="0"
                        max="1800"
                        value={rx.rest}
                        onChange={(e) =>
                          update((r) => {
                            r.exercises[i].rest = Number(e.target.value);
                          })
                        }
                      />
                    </Field>
                    <Field label="Superset group">
                      <Input
                        placeholder="A, B…"
                        value={rx.superset ?? ""}
                        onChange={(e) =>
                          update((r) => {
                            r.exercises[i].superset =
                              e.target.value || undefined;
                          })
                        }
                      />
                    </Field>
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={rx.optional}
                      onChange={(e) =>
                        update((r) => {
                          r.exercises[i].optional = e.target.checked;
                        })
                      }
                    />
                    Optional accessory
                  </label>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm min-w-[560px]">
                      <thead>
                        <tr className="text-xs text-muted text-left">
                          <th>Type</th>
                          <th>Min reps</th>
                          <th>Max reps</th>
                          <th>{app.settings.unit}</th>
                          <th>Seconds</th>
                          <th>RIR</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {rx.sets.map((s, n) => (
                          <tr key={s.id}>
                            <td className="pr-2 py-2">
                              <Select
                                aria-label={`Exercise ${i + 1} set ${n + 1} type`}
                                value={s.type}
                                onChange={(e) =>
                                  update((r) => {
                                    r.exercises[i].sets[n].type = e.target
                                      .value as typeof s.type;
                                  })
                                }
                              >
                                <option value="working">Working</option>
                                <option value="warmup">Warm-up</option>
                                <option value="drop">Drop</option>
                                <option value="failure">Failure</option>
                              </Select>
                            </td>
                            {(
                              [
                                "reps",
                                "maxReps",
                                "weightKg",
                                "seconds",
                                "rir",
                              ] as const
                            ).map((k) => (
                              <td key={k} className="pr-2">
                                <Input
                                  className="min-w-16"
                                  aria-label={`Exercise ${i + 1} set ${n + 1} ${k}`}
                                  type="number"
                                  min="0"
                                  max={k === "rir" ? 10 : undefined}
                                  step="any"
                                  value={
                                    k === "weightKg"
                                      ? toDisplay(s[k], app.settings.unit)
                                      : s[k]
                                  }
                                  onChange={(e) =>
                                    update((r) => {
                                      r.exercises[i].sets[n][k] =
                                        k === "weightKg"
                                          ? toKg(
                                              Number(e.target.value),
                                              app.settings.unit,
                                            )
                                          : Number(e.target.value);
                                    })
                                  }
                                />
                              </td>
                            ))}
                            <td>
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label={`Remove planned set ${n + 1}`}
                                onClick={() =>
                                  update((r) => {
                                    r.exercises[i].sets.splice(n, 1);
                                  })
                                }
                              >
                                <Trash2 size={14} />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      update((r) => {
                        r.exercises[i].sets.push(plannedSet(uid(), 8, 12));
                      })
                    }
                  >
                    <Plus size={15} />
                    Add planned set
                  </Button>
                  <Field label="Exercise note">
                    <Input
                      value={rx.notes}
                      onChange={(e) =>
                        update((r) => {
                          r.exercises[i].notes = e.target.value;
                        })
                      }
                    />
                  </Field>
                </div>
              )}
            </Card>
          );
        })}
      </div>
      {editing && (
        <Card className="mt-4 p-5">
          <Field label="Add exercise">
            <Select value={add} onChange={(e) => setAdd(e.target.value)}>
              <option value="">Select an exercise</option>
              {app.exercises.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </Select>
          </Field>
          <Button
            className="mt-3"
            variant="secondary"
            disabled={!add}
            onClick={() => {
              update((r) => {
                r.exercises.push({
                  id: uid(),
                  exerciseId: add,
                  sets: Array.from({ length: 3 }, () =>
                    plannedSet(uid(), 8, 12),
                  ),
                  rest: app.settings.defaultRest,
                  optional: false,
                  notes: "",
                });
              });
              setAdd("");
            }}
          >
            <Plus size={16} />
            Add to routine
          </Button>
        </Card>
      )}
      <div className="grid md:grid-cols-2 gap-4 mt-6">
        {(["warmup", "cooldown"] as const).map((phase) => (
          <Card className="p-5" key={phase}>
            <h2 className="font-semibold mb-3">
              {phase === "warmup" ? "Warm-up & activation" : "Cooldown"}
            </h2>
            <div className="space-y-3">
              {draft[phase].map((step, n) => (
                <div
                  key={`${step.exerciseId}-${n}`}
                  className="flex gap-2 items-center"
                >
                  {editing ? (
                    <>
                      <Select
                        aria-label={`${phase} step ${n + 1}`}
                        value={step.exerciseId}
                        onChange={(e) =>
                          update((r) => {
                            r[phase][n].exerciseId = e.target.value;
                          })
                        }
                      >
                        {app.exercises.map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.name}
                          </option>
                        ))}
                      </Select>
                      <Input
                        className="w-20"
                        type="number"
                        min="1"
                        aria-label={`${phase} step ${n + 1} seconds`}
                        value={step.seconds}
                        onChange={(e) =>
                          update((r) => {
                            r[phase][n].seconds = Math.max(
                              1,
                              Number(e.target.value),
                            );
                          })
                        }
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${phase} step ${n + 1}`}
                        onClick={() =>
                          update((r) => {
                            r[phase].splice(n, 1);
                          })
                        }
                      >
                        <Trash2 size={14} />
                      </Button>
                    </>
                  ) : (
                    <>
                      <span className="text-sm flex-1">
                        {
                          app.exercises.find((e) => e.id === step.exerciseId)
                            ?.name
                        }
                      </span>
                      <span className="text-xs text-muted">
                        {step.reps ? `${step.reps} reps` : `${step.seconds}s`}
                      </span>
                    </>
                  )}
                </div>
              ))}
            </div>
            {editing && (
              <Button
                className="mt-3"
                size="sm"
                variant="ghost"
                onClick={() =>
                  update((r) => {
                    r[phase].push({
                      exerciseId: "arm-circles",
                      seconds: 45,
                      cue: "Move comfortably.",
                    } satisfies GuideStep);
                  })
                }
              >
                <Plus size={14} />
                Add step
              </Button>
            )}
          </Card>
        ))}
      </div>
      <Card className="mt-5 p-5 text-sm text-muted leading-relaxed">
        Session structure: 5 min general warm-up · 5 min activation · 20 min
        compound strength · 20 min hypertrophy · 7 min core, forearms or
        functional work · 3 min cooldown. Use progressively heavier ramp-up sets
        for heavy compounds. Move experienced low box jumps before heavy
        lifting. Take adequate rest, and adjust the target duration to your
        needs.
      </Card>
      {editing && (
        <div className="sticky bottom-24 md:bottom-6 mt-6 rounded-2xl border border-primary/30 bg-card p-4 shadow-xl flex items-center gap-3">
          <p className="text-sm flex-1">
            {valid
              ? "Changes affect future workouts. Completed history stays intact."
              : "Check the routine name, target time and set values."}
          </p>
          <Button
            disabled={!valid || saveBusy}
            onClick={() => {
              setSaveBusy(true);
              void app
                .run(async () => {
                  const muscles = [
                    ...new Set(
                      draft.exercises.flatMap(
                        (e) =>
                          app.exercises.find((x) => x.id === e.exerciseId)
                            ?.primaryMuscles ?? [],
                      ),
                    ),
                  ];
                  await app.saveRoutine({ ...draft, muscles });
                  setEditing(false);
                  app.toast("Routine updated.");
                })
                .finally(() => setSaveBusy(false));
            }}
          >
            <Save size={16} />
            {saveBusy ? "Saving…" : "Save routine"}
          </Button>
        </div>
      )}
    </>
  );
}
