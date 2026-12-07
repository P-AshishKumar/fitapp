"use client";
import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dumbbell, Plus, Search, SlidersHorizontal } from "lucide-react";
import { AnimationPlayer } from "@/components/exercise/animation-player";
import {
  Badge,
  Button,
  Card,
  Empty,
  Input,
  Modal,
  PageHeader,
  Select,
} from "@/components/ui";
import { muscleGroups } from "@/data/exercises";
import { useApp } from "@/stores/app";
import { CustomExercise } from "./custom-exercise";
export function ExerciseLibrary() {
  const { exercises } = useApp(),
    router = useRouter();
  const [query, setQuery] = useState(""),
    [muscle, setMuscle] = useState(""),
    [equipment, setEquipment] = useState(""),
    [difficulty, setDifficulty] = useState(""),
    [category, setCategory] = useState(""),
    [limit, setLimit] = useState(24),
    [custom, setCustom] = useState(false);
  const search = useDeferredValue(query);
  const equipments = useMemo(
    () => [...new Set(exercises.map((e) => e.equipment))].sort(),
    [exercises],
  );
  const categories = useMemo(
    () => [...new Set(exercises.map((e) => e.category))].sort(),
    [exercises],
  );
  const filtered = useMemo(
    () =>
      exercises
        .filter(
          (e) =>
            (!muscle ||
              e.primaryMuscles.includes(
                muscle as (typeof muscleGroups)[number],
              ) ||
              e.secondaryMuscles.includes(
                muscle as (typeof muscleGroups)[number],
              )) &&
            (!equipment || e.equipment === equipment) &&
            (!difficulty || e.difficulty === difficulty) &&
            (!category || e.category === category) &&
            `${e.name} ${e.description} ${e.primaryMuscles.join(" ")} ${e.equipment}`
              .toLowerCase()
              .includes(search.trim().toLowerCase()),
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [exercises, muscle, equipment, difficulty, category, search],
  );
  const reset = () => {
    setQuery("");
    setMuscle("");
    setEquipment("");
    setDifficulty("");
    setCategory("");
    setLimit(24);
  };
  const active = !!(query || muscle || equipment || difficulty || category);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="THE MOVEMENT LIBRARY"
        title="Find your next good move."
        description="Clear coaching for strength, mobility, recovery and everything in between."
        action={
          <Button onClick={() => setCustom(true)}>
            <Plus size={18} />
            Custom exercise
          </Button>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-52">
          <Search size={18} className="text-muted absolute left-3 top-3.5" />
          <Input
            className="pl-10"
            aria-label="Search exercises"
            placeholder="Search exercises, muscles or equipment"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(24);
            }}
          />
        </div>
        <Badge>{exercises.length} exercises</Badge>
      </div>
      <Card className="p-4">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <Select
            aria-label="Filter by muscle"
            value={muscle}
            onChange={(e) => {
              setMuscle(e.target.value);
              setLimit(24);
            }}
          >
            <option value="">All muscles</option>
            {muscleGroups.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </Select>
          <Select
            aria-label="Filter by equipment"
            value={equipment}
            onChange={(e) => {
              setEquipment(e.target.value);
              setLimit(24);
            }}
          >
            <option value="">All equipment</option>
            {equipments.map((e) => (
              <option key={e}>{e}</option>
            ))}
          </Select>
          <Select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value);
              setLimit(24);
            }}
          >
            <option value="">All levels</option>
            {["Beginner", "Intermediate", "Advanced"].map((d) => (
              <option key={d}>{d}</option>
            ))}
          </Select>
          <Select
            aria-label="Filter by exercise type"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setLimit(24);
            }}
          >
            <option value="">All exercise types</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </div>
      </Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted flex items-center gap-2">
          <SlidersHorizontal size={16} />
          {filtered.length} {filtered.length === 1 ? "exercise" : "exercises"}{" "}
          found
        </p>
        {active && (
          <Button variant="ghost" size="sm" onClick={reset}>
            Clear filters
          </Button>
        )}
      </div>
      {filtered.length ? (
        <>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.slice(0, limit).map((exercise) => (
              <Card key={exercise.id} className="p-3 flex flex-col gap-3">
                <Link
                  href={`/exercises/${exercise.id}`}
                  aria-label={`View ${exercise.name}`}
                >
                  <AnimationPlayer exercise={exercise} compact />
                </Link>
                <div className="p-2 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge>{exercise.category}</Badge>
                    {exercise.custom && <Badge>Custom</Badge>}
                  </div>
                  <Link
                    href={`/exercises/${exercise.id}`}
                    className="block mt-3"
                  >
                    <h2 className="text-lg font-semibold">{exercise.name}</h2>
                  </Link>
                  <p className="text-sm text-muted mt-2 flex items-center gap-2">
                    <Dumbbell size={15} />
                    {exercise.equipment} · {exercise.difficulty}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-3">
                    {exercise.primaryMuscles.slice(0, 3).map((m) => (
                      <Badge key={m}>{m}</Badge>
                    ))}
                  </div>
                </div>
              </Card>
            ))}
          </div>
          {limit < filtered.length && (
            <div className="text-center pt-3">
              <Button
                variant="secondary"
                onClick={() => setLimit((n) => n + 24)}
              >
                Show more exercises
              </Button>
            </div>
          )}
        </>
      ) : (
        <Empty
          title="No matching movements"
          description="Try fewer filters or add an exercise that fits your training."
          action={
            <Button variant="secondary" onClick={reset}>
              Clear filters
            </Button>
          }
        />
      )}
      <p className="text-sm text-muted leading-relaxed">
        Exercise videos require a verified license. Unavailable demonstrations
        are clearly labeled; written setup, movement and safety coaching are
        available for every exercise.
      </p>
      <Modal
        open={custom}
        onOpenChange={setCustom}
        title="Add your own movement"
        description="Create an exercise with coaching and tracking that fits your training."
      >
        <CustomExercise
          onCreated={(id) => {
            setCustom(false);
            router.push(`/exercises/${id}`);
          }}
        />
      </Modal>
    </div>
  );
}
