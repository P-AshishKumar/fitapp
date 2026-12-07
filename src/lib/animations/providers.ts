import type { ExerciseAnimation } from "@/types";
/** Add purchased/owned assets only after reviewing display, distribution and offline rights.
 * Overrides take effect without changing exercise ids or historical session snapshots.
 * See docs/ANIMATIONS.md. Empty intentionally: no licensed demonstrations were supplied.
 */
export const animationRegistry: Record<string, ExerciseAnimation> = {};
export interface AnimationProvider {
  id: string;
  resolve: (exerciseId: string) => Promise<ExerciseAnimation | undefined>;
}
export const localProvider: AnimationProvider = {
  id: "local",
  resolve: async (id) => animationRegistry[id],
};
export function resolveAnimation(
  exerciseId: string,
  stored: ExerciseAnimation[] = [],
) {
  return (
    animationRegistry[exerciseId] ??
    stored.find((a) => a.exerciseId === exerciseId)
  );
}
export function playableAnimation(animation?: ExerciseAnimation) {
  return (
    !!animation &&
    animation.provider !== "unavailable" &&
    !!animation.verifiedAt &&
    !!animation.license &&
    !!(animation.webm || animation.mp4)
  );
}
export function safeMediaUrl(value?: string) {
  if (!value) return undefined;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes(".."))
    return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}
