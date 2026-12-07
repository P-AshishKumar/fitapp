import { ExerciseDetail } from "@/features/exercises/exercise-screens";
export default async function ExercisePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ExerciseDetail id={id} />;
}
