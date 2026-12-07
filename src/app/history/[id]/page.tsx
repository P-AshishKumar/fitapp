import { WorkoutHistoryDetail } from "@/features/history/history";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <WorkoutHistoryDetail id={id} />;
}
