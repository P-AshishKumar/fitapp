import { afterEach, describe, expect, it, vi } from "vitest";
import { animations } from "@/data/exercises";
import {
  ANIMATION_CACHE,
  downloadAnimation,
} from "@/lib/storage/animation-cache";
import {
  playableAnimation,
  resolveAnimation,
  safeMediaUrl,
} from "@/lib/animations/providers";
import type { ExerciseAnimation } from "@/types";
const licensed: ExerciseAnimation = {
  ...animations[0],
  provider: "local",
  license: "Owned example asset; offline permission verified",
  verifiedAt: "2026-12-06T12:00:00.000Z",
  offlineAllowed: true,
  mp4: "/animations/owned-example.mp4",
};
afterEach(() => {
  vi.unstubAllGlobals();
});
function browser() {
  const put = vi.fn().mockResolvedValue(undefined),
    open = vi.fn().mockResolvedValue({ put }),
    fetch = vi.fn().mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3]), {
        headers: { "content-type": "video/mp4" },
      }),
    );
  vi.stubGlobal("location", { origin: "https://fittrack.example" });
  vi.stubGlobal("caches", { open });
  vi.stubGlobal("fetch", fetch);
  return { put, open, fetch };
}
describe("reviewed exercise assets", () => {
  it("keeps the entire seeded library in an honest unavailable state", () => {
    expect(
      animations.every(
        (a) =>
          a.provider === "unavailable" &&
          !a.mp4 &&
          !a.webm &&
          !a.offlineAllowed,
      ),
    ).toBe(true);
    expect(playableAnimation(animations[0])).toBe(false);
    expect(resolveAnimation("unknown", animations)).toBeUndefined();
  });
  it("resolves declared mappings and rejects unsafe URL protocols", () => {
    expect(resolveAnimation(licensed.exerciseId, [licensed])).toEqual(licensed);
    expect(playableAnimation(licensed)).toBe(true);
    expect(safeMediaUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeMediaUrl("//unapproved.example/a.mp4")).toBeUndefined();
    expect(safeMediaUrl("/animations/a.mp4")).toBe("/animations/a.mp4");
  });
  it.each([
    { offlineAllowed: false },
    { verifiedAt: undefined },
    { verifiedAt: "unverified" },
    { license: "" },
    { provider: "unavailable" as const },
  ])(
    "requires offline licensing metadata before any network use: %j",
    async (patch) => {
      const { fetch, open } = browser();
      await expect(
        downloadAnimation({ ...licensed, ...patch }),
      ).rejects.toThrow("not licensed");
      expect(fetch).not.toHaveBeenCalled();
      expect(open).not.toHaveBeenCalled();
    },
  );
  it("validates every declared origin before making any request", async () => {
    const { fetch, open } = browser();
    await expect(
      downloadAnimation({
        ...licensed,
        webm: "https://unapproved.example/a.webm",
      }),
    ).rejects.toThrow("reviewed local");
    expect(fetch).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });
  it("rejects application endpoints masquerading as video mappings", async () => {
    const { fetch } = browser();
    await expect(
      downloadAnimation({ ...licensed, mp4: "/api/private-data.mp4" }),
    ).rejects.toThrow("reviewed local");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("caches only a user-requested verified local video in the dedicated media cache", async () => {
    const { fetch, open, put } = browser();
    await downloadAnimation(licensed);
    expect(fetch).toHaveBeenCalledWith(
      "https://fittrack.example/animations/owned-example.mp4",
      { cache: "no-store", redirect: "error" },
    );
    expect(open).toHaveBeenCalledWith(ANIMATION_CACHE);
    expect(put).toHaveBeenCalledTimes(1);
  });
  it("does not cache HTML fallbacks or failed asset responses", async () => {
    const { fetch, put } = browser();
    fetch.mockResolvedValueOnce(
      new Response("<html/>", { headers: { "content-type": "text/html" } }),
    );
    await expect(downloadAnimation(licensed)).rejects.toThrow(
      "did not return a video",
    );
    expect(put).not.toHaveBeenCalled();
    fetch.mockResolvedValueOnce(new Response(null, { status: 404 }));
    await expect(downloadAnimation(licensed)).rejects.toThrow("404");
    expect(put).not.toHaveBeenCalled();
  });
});

describe("personal reference file mappings", () => {
  it("only maps seeded exercise IDs to present local video, GIF and poster files", async () => {
    const {default: mappings} = await import("../src/lib/animations/personal-gifs.json");
    const {exercises} = await import("../src/data/exercises");
    const {existsSync, readFileSync} = await import("node:fs");
    for (const id of Object.keys(mappings)) {
      expect(exercises.some(exercise => exercise.id === id), id).toBe(true);
      for (const file of [`public/animations/personal/${id}.gif`, `public/animations/personal/${id}.mp4`, `public/posters/personal/${id}.jpg`]) expect(existsSync(file), file).toBe(true);
      expect(readFileSync(`public/animations/personal/${id}.gif`).subarray(0, 3).toString()).toBe("GIF");
    }
  });
});
