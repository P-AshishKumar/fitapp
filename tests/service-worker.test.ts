import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const origin = "https://fittrack.test";
const template = readFileSync(
  new URL("../src/lib/storage/sw-template.js", import.meta.url),
  "utf8",
);
type CacheStore = Map<string, Response>;
let buckets: Map<string, CacheStore>,
  listeners: Record<string, (event: unknown) => void>,
  network: ReturnType<typeof vi.fn>,
  claimed: ReturnType<typeof vi.fn>;
const key = (request: string | Request) =>
  new URL(typeof request === "string" ? request : request.url, origin).href;
async function open(name: string) {
  if (!buckets.has(name)) buckets.set(name, new Map());
  const bucket = buckets.get(name)!;
  return {
    match: async (request: string | Request) =>
      bucket.get(key(request))?.clone(),
    put: async (request: string | Request, response: Response) => {
      bucket.set(key(request), response.clone());
    },
    addAll: async (requests: Request[]) => {
      for (const r of requests) bucket.set(key(r), (await network(r)).clone());
    },
  };
}
beforeEach(() => {
  buckets = new Map();
  listeners = {};
  network = vi.fn(async () => new Response("online"));
  claimed = vi.fn();
  class LocalRequest extends Request {
    constructor(input: string | Request, init?: RequestInit) {
      super(typeof input === "string" ? new URL(input, origin) : input, init);
    }
  }
  vm.runInNewContext(
    template
      .replace("__BUILD_VERSION__", JSON.stringify("test-build"))
      .replace(
        "__PRECACHE__",
        JSON.stringify([
          "/",
          "/workout/active",
          "/offline",
          "/_next/static/main.js",
        ]),
      ),
    {
      self: {
        location: { origin },
        clients: { claim: claimed },
        addEventListener: (
          type: string,
          callback: (event: unknown) => void,
        ) => {
          listeners[type] = callback;
        },
      },
      caches: {
        open,
        keys: async () => [...buckets.keys()],
        delete: async (name: string) => buckets.delete(name),
      },
      fetch: network,
      URL,
      Request: LocalRequest,
      Response,
    },
  );
});
function request(
  path: string,
  mode = "cors",
  headers: Record<string, string> = {},
) {
  return {
    url: new URL(path, origin).href,
    method: "GET",
    mode,
    headers: new Headers(headers),
  };
}
async function dispatch(
  req: ReturnType<typeof request>,
): Promise<Response | undefined> {
  let result: Promise<Response> | undefined;
  listeners.fetch({
    request: req,
    respondWith: (promise: Promise<Response>) => {
      result = promise;
    },
  });
  return result;
}
async function life(type: string) {
  let pending: Promise<void> | undefined;
  listeners[type]({
    waitUntil: (promise: Promise<void>) => {
      pending = promise;
    },
  });
  await pending;
}
describe("production offline worker", () => {
  it("installs versioned application pages and assets", async () => {
    await life("install");
    const shell = buckets.get("fittrack-shell-test-build")!;
    expect(shell.has(`${origin}/workout/active`)).toBe(true);
    expect(shell.has(`${origin}/_next/static/main.js`)).toBe(true);
  });
  it("keeps HTML documents separate from Next flight payloads", async () => {
    network.mockImplementation(
      async (r: { headers: Headers }) =>
        new Response(r.headers.get("RSC") === "1" ? "FLIGHT" : "HTML"),
    );
    expect(
      await (await dispatch(request("/workout", "navigate")))!.text(),
    ).toBe("HTML");
    expect(
      await (await dispatch(
        request("/workout?_rsc=123", "cors", { RSC: "1" }),
      ))!.text(),
    ).toBe("FLIGHT");
    network.mockRejectedValue(new Error("offline"));
    expect(
      await (await dispatch(request("/workout", "navigate")))!.text(),
    ).toBe("HTML");
    expect(
      await (await dispatch(
        request("/workout?_rsc=456", "cors", { RSC: "1" }),
      ))!.text(),
    ).toBe("FLIGHT");
  });
  it("serves a cached workout and the generic local detail router offline", async () => {
    await (
      await open("fittrack-shell-test-build")
    ).put("/workout/active", new Response("WORKOUT"));
    await (
      await open("fittrack-shell-test-build")
    ).put("/offline", new Response("LOCAL DETAIL ROUTER"));
    network.mockRejectedValue(new Error("offline"));
    expect(
      await (await dispatch(request("/workout/active", "navigate")))!.text(),
    ).toBe("WORKOUT");
    expect(
      await (await dispatch(request("/history/custom-id", "navigate")))!.text(),
    ).toBe("LOCAL DETAIL ROUTER");
  });
  it("only removes obsolete FitTrack application caches", async () => {
    buckets.set("fittrack-shell-old", new Map());
    buckets.set("fittrack-flight-old", new Map());
    buckets.set("fittrack-runtime-old", new Map());
    buckets.set("fittrack-media-v1", new Map());
    buckets.set("unrelated", new Map());
    await life("activate");
    expect([...buckets.keys()]).toEqual(["fittrack-media-v1", "unrelated"]);
    expect(claimed).toHaveBeenCalledOnce();
  });
  it("uses cached static chunks without network", async () => {
    await (
      await open("fittrack-shell-test-build")
    ).put("/_next/static/app.js", new Response("JAVASCRIPT"));
    expect(
      await (await dispatch(request("/_next/static/app.js")))!.text(),
    ).toBe("JAVASCRIPT");
    expect(network).not.toHaveBeenCalled();
  });
  it("never intercepts external media or API requests or unreviewed posters", async () => {
    expect(
      await dispatch(request("https://external.test/video.mp4")),
    ).toBeUndefined();
    expect(await dispatch(request("/api/private"))).toBeUndefined();
    expect(
      await dispatch(request("/posters/not-reviewed.svg")),
    ).toBeUndefined();
    expect(network).not.toHaveBeenCalled();
  });
  it("does not automatically cache media that has not been downloaded", async () => {
    expect(
      await (await dispatch(request("/animations/unlicensed.mp4")))!.text(),
    ).toBe("online");
    expect(buckets.get("fittrack-media-v1")?.size).toBe(0);
  });
  it("supports byte ranges for explicitly downloaded video and rejects out-of-range reads", async () => {
    await (
      await open("fittrack-media-v1")
    ).put(
      "/animations/licensed.mp4",
      new Response("0123456789", { headers: { "Content-Type": "video/mp4" } }),
    );
    const response = await dispatch(
      request("/animations/licensed.mp4", "cors", { range: "bytes=2-5" }),
    );
    expect(response?.status).toBe(206);
    expect(response?.headers.get("Content-Range")).toBe("bytes 2-5/10");
    expect(await response?.text()).toBe("2345");
    expect(
      (
        await dispatch(
          request("/animations/licensed.mp4", "cors", { range: "bytes=25-30" }),
        )
      )?.status,
    ).toBe(416);
    expect(network).not.toHaveBeenCalled();
  });
});
