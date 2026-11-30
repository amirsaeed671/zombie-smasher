import { describe, expect, it } from "vitest";
import { getLevelWave } from "../config";
import { buildQueue, shuffle } from "../queue";

/** Small seeded PRNG so failures can be reproduced. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 2 ** 32;
    return seed / 2 ** 32;
  };
}

const count = <T,>(arr: T[], v: T) => arr.filter((x) => x === v).length;

describe("shuffle", () => {
  it("keeps every element", () => {
    const out = shuffle([1, 2, 3, 4, 5, 6], seeded(1));
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

describe("buildQueue", () => {
  const config = getLevelWave(4, 2);

  it("holds exactly the counts the wave config asks for", () => {
    const q = buildQueue(config, seeded(7));
    expect(q).toHaveLength(config.zombies + config.tanks + config.runners + config.humans);
    expect(count(q, "zombie")).toBe(config.zombies);
    expect(count(q, "tank")).toBe(config.tanks);
    expect(count(q, "runner")).toBe(config.runners);
    expect(count(q, "human")).toBe(config.humans);
  });

  it("never opens a wave with a human", () => {
    for (let seed = 0; seed < 500; seed++) expect(buildQueue(config, seeded(seed))[0]).not.toBe("human");
  });

  it("still opens with a human when the wave has nothing else", () => {
    const q = buildQueue({ ...config, zombies: 0, tanks: 0, runners: 0, humans: 2 });
    expect(q).toEqual(["human", "human"]);
  });
});
