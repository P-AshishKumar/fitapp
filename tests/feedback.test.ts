import { afterEach, describe, expect, it, vi } from "vitest";
import { feedback } from "@/lib/feedback";

afterEach(() => vi.unstubAllGlobals());

describe("timer vibration", () => {
  it("only requests the completion pattern when enabled", () => {
    const vibrate = vi.fn(() => true);
    vi.stubGlobal("navigator", { vibrate });
    feedback({ sound: false, vibration: false });
    expect(vibrate).not.toHaveBeenCalled();
    feedback({ sound: false, vibration: true });
    expect(vibrate).toHaveBeenCalledWith([300, 150, 300, 150, 500]);
  });
  it("continues when the browser blocks vibration", () => {
    vi.stubGlobal("navigator", { vibrate: () => { throw new Error("blocked"); } });
    expect(() => feedback({ sound: false, vibration: true })).not.toThrow();
  });
});
