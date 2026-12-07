import type { ExerciseAnimation } from "@/types";
export const ANIMATION_CACHE = "fittrack-media-v1";
export async function listDownloadedAnimations(): Promise<
  { url: string; bytes: number }[]
> {
  if (!("caches" in globalThis)) return [];
  const cache = await caches.open(ANIMATION_CACHE);
  return Promise.all(
    (await cache.keys()).map(async (request) => {
      const response = await cache.match(request);
      return {
        url: request.url,
        bytes: response
          ? Number(response.headers.get("content-length")) ||
            (await response.blob()).size
          : 0,
      };
    }),
  );
}
export async function downloadAnimation(
  animation: ExerciseAnimation,
): Promise<void> {
  if (
    !animation.offlineAllowed ||
    !animation.verifiedAt ||
    !Number.isFinite(Date.parse(animation.verifiedAt)) ||
    !animation.license.trim() ||
    animation.provider === "unavailable"
  )
    throw Error("This demonstration is not licensed for offline use.");
  const sources = (
    [
      { url: animation.webm, format: "webm" },
      { url: animation.mp4, format: "mp4" },
    ] as const
  ).filter((s): s is { url: string; format: "webm" | "mp4" } => !!s.url);
  if (!sources.length) throw Error("No licensed video is mapped.");
  // Validate the entire mapping first. Importing a backup cannot add a remote origin.
  const urls = sources.map((source) => {
    const resolved = new URL(source.url, location.origin);
    if (
      resolved.origin !== location.origin ||
      !resolved.pathname.startsWith("/animations/") ||
      !resolved.pathname.toLowerCase().endsWith(`.${source.format}`) ||
      source.url.includes("..") ||
      /%2e/i.test(source.url)
    )
      throw Error(
        "Only reviewed local MP4/WebM animation files can be downloaded.",
      );
    return resolved.href;
  });
  if (!("caches" in globalThis))
    throw Error("Offline downloads are unavailable in this browser.");
  const responses = await Promise.all(
    urls.map(async (url) => {
      const response = await fetch(url, {
        cache: "no-store",
        redirect: "error",
      });
      if (!response.ok || response.redirected)
        throw Error(`Download failed (${response.status}).`);
      const contentType = response.headers.get("content-type")?.split(";")[0];
      if (
        contentType &&
        !["video/mp4", "video/webm", "application/octet-stream"].includes(
          contentType,
        )
      )
        throw Error("The mapped asset did not return a video.");
      return response;
    }),
  );
  const cache = await caches.open(ANIMATION_CACHE);
  for (let i = 0; i < urls.length; i++) await cache.put(urls[i], responses[i]);
}
export async function removeAnimation(url: string): Promise<void> {
  if (!("caches" in globalThis)) return;
  const cache = await caches.open(ANIMATION_CACHE);
  await cache.delete(new URL(url, location.origin));
}
export async function clearDownloadedAnimations(): Promise<void> {
  if ("caches" in globalThis) await caches.delete(ANIMATION_CACHE);
}
