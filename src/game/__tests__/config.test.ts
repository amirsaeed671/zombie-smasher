import { describe, expect, it } from "vitest";
import { LEVELS, getEndlessWave, getLevelWave } from "../config";

const enemies = (c: ReturnType<typeof getLevelWave>) => c.zombies + c.tanks + c.runners;

describe("LEVELS", () => {
  it("has 12 levels with ids 1..12", () => {
    expect(LEVELS.map((l) => l.id)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
  });

  it("never loses waves as levels go on, and caps at 6", () => {
    for (let i = 1; i < LEVELS.length; i++) expect(LEVELS[i].waves).toBeGreaterThanOrEqual(LEVELS[i - 1].waves);
    expect(Math.max(...LEVELS.map((l) => l.waves))).toBe(6);
  });
});

describe("getLevelWave", () => {
  it("introduces tanks at level 2 and runners at level 3", () => {
    expect(getLevelWave(1, 0)).toMatchObject({ tanks: 0, runners: 0 });
    expect(getLevelWave(2, 0).tanks).toBeGreaterThan(0);
    expect(getLevelWave(2, 0).runners).toBe(0);
    expect(getLevelWave(3, 0).runners).toBeGreaterThan(0);
  });

  it("always has at least one human to avoid", () => {
    for (const l of LEVELS) for (let w = 0; w < l.waves; w++) expect(getLevelWave(l.id, w).humans).toBeGreaterThanOrEqual(1);
  });

  it("gets harder with every wave and level", () => {
    expect(enemies(getLevelWave(5, 1))).toBeGreaterThan(enemies(getLevelWave(5, 0)));
    expect(enemies(getLevelWave(6, 0))).toBeGreaterThan(enemies(getLevelWave(5, 0)));
    expect(getLevelWave(6, 0).spawnInterval).toBeLessThan(getLevelWave(1, 0).spawnInterval);
  });

  it("keeps speeds, spawn interval and burst chance inside their clamps", () => {
    for (const l of LEVELS) {
      for (let w = 0; w < l.waves; w++) {
        const c = getLevelWave(l.id, w);
        expect(c.zombieSpeed).toBeGreaterThanOrEqual(11);
        expect(c.zombieSpeed).toBeLessThanOrEqual(32);
        expect(c.spawnInterval).toBeGreaterThanOrEqual(0.38);
        expect(c.spawnInterval).toBeLessThanOrEqual(1.3);
        expect(c.burstChance).toBeGreaterThanOrEqual(0);
        expect(c.burstChance).toBeLessThanOrEqual(0.5);
        expect(c.runnerSpeed).toBeGreaterThan(c.zombieSpeed);
        expect(c.tankSpeed).toBeLessThan(c.zombieSpeed);
      }
    }
  });
});

describe("getEndlessWave", () => {
  it("throws every enemy type and a human at you from wave 1", () => {
    const first = getEndlessWave(0);
    expect(first.tanks).toBeGreaterThan(0);
    expect(first.runners).toBeGreaterThan(0);
    expect(first.humans).toBeGreaterThanOrEqual(1);
  });

  it("keeps climbing and stays within its clamps deep into a run", () => {
    expect(enemies(getEndlessWave(10))).toBeGreaterThan(enemies(getEndlessWave(0)));
    const late = getEndlessWave(200);
    expect(late.zombieSpeed).toBe(46);
    expect(late.spawnInterval).toBe(0.24);
    expect(late.burstChance).toBe(0.7);
  });
});
