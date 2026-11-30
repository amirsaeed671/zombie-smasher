import { beforeEach, describe, expect, it, vi } from "vitest";
import { defaultProgress, loadProgress, recordEndlessResult, recordLevelResult, saveProgress } from "../storage";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    clear: () => data.clear(),
  };
}

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage());
});

describe("loadProgress / saveProgress", () => {
  it("returns defaults when nothing is saved", () => {
    expect(loadProgress()).toEqual(defaultProgress);
  });

  it("round-trips saved progress", () => {
    const p = { ...defaultProgress, unlocked: 4, stars: { 1: 3, 2: 2, 3: 1 }, muted: true };
    saveProgress(p);
    expect(loadProgress()).toEqual(p);
  });

  it("fills in fields missing from older saves", () => {
    localStorage.setItem("zombie-smasher-progress-v1", JSON.stringify({ unlocked: 3 }));
    expect(loadProgress()).toEqual({ ...defaultProgress, unlocked: 3 });
  });

  it("falls back to defaults on corrupt data", () => {
    localStorage.setItem("zombie-smasher-progress-v1", "{not json");
    expect(loadProgress()).toEqual(defaultProgress);
  });

  it("doesn't throw when storage is unavailable", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    });
    expect(loadProgress()).toEqual(defaultProgress);
    expect(() => saveProgress(defaultProgress)).not.toThrow();
  });
});

describe("recordLevelResult", () => {
  it("unlocks the next level and records stars and score", () => {
    const p = recordLevelResult(defaultProgress, 1, 2, 1500);
    expect(p).toMatchObject({ unlocked: 2, stars: { 1: 2 }, bestScores: { 1: 1500 } });
  });

  it("keeps the best stars and score when replaying a level", () => {
    let p = recordLevelResult(defaultProgress, 1, 3, 2000);
    p = recordLevelResult(p, 1, 1, 900);
    expect(p.stars[1]).toBe(3);
    expect(p.bestScores[1]).toBe(2000);
  });

  it("doesn't re-lock levels when an earlier one is replayed", () => {
    const p = recordLevelResult({ ...defaultProgress, unlocked: 6 }, 2, 1, 100);
    expect(p.unlocked).toBe(6);
  });

  it("never unlocks past the last level", () => {
    expect(recordLevelResult({ ...defaultProgress, unlocked: 12 }, 12, 3, 100).unlocked).toBe(12);
  });

  it("doesn't mutate its input", () => {
    const before = structuredClone(defaultProgress);
    recordLevelResult(defaultProgress, 1, 3, 100);
    expect(defaultProgress).toEqual(before);
  });
});

describe("recordEndlessResult", () => {
  it("keeps the best wave and best score independently", () => {
    let p = recordEndlessResult(defaultProgress, 5, 3000);
    p = recordEndlessResult(p, 3, 4000);
    expect(p).toMatchObject({ endlessBestWave: 5, endlessBestScore: 4000 });
  });
});
