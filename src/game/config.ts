import type { LevelDef, WaveConfig } from "./types";

const LEVEL_NAMES = [
  "Backyard Breakout",
  "Cemetery Gates",
  "Foggy Hollow",
  "Crypt Crawl",
  "Haunted Chapel",
  "Rotten Orchard",
  "Mausoleum Mayhem",
  "Witching Hour",
  "Bone Yard",
  "Plague Pit",
  "Dead Man's Hill",
  "The Final Grave",
];

export const LEVELS: LevelDef[] = LEVEL_NAMES.map((name, i) => ({
  id: i + 1,
  name,
  waves: Math.min(2 + Math.floor((i + 1) / 2), 6),
}));

export const MAX_HEARTS = 3;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/** Wave configuration for a campaign level (1-indexed level, 0-indexed wave). */
export function getLevelWave(level: number, wave: number): WaveConfig {
  const d = 1.5 + level * 1.3 + wave * 0.7; // difficulty scalar (toned down by 1)
  const zombies = 5 + Math.round(d * 1.5);
  const tanks = level >= 2 ? Math.max(1, Math.round(d * 0.45)) : 0;
  const runners = level >= 3 ? Math.max(1, Math.round(d * 0.22)) : 0;
  const humans = Math.max(1, Math.round((zombies + tanks + runners) * 0.2));
  const zombieSpeed = clamp(11 + d * 1.1, 11, 32);
  return {
    zombies,
    tanks,
    runners,
    humans,
    spawnInterval: clamp(1.25 - d * 0.06, 0.38, 1.3),
    zombieSpeed,
    tankSpeed: zombieSpeed * 0.58,
    runnerSpeed: zombieSpeed * 1.85,
    humanSpeed: zombieSpeed * 0.92,
    burstChance: clamp((d - 4) * 0.06, 0, 0.5),
  };
}

/**
 * Wave configuration for endless mode (0-indexed wave).
 * Baseline tuned so wave 1 now matches the old wave 10 difficulty,
 * and keeps climbing every wave from there.
 */
export function getEndlessWave(wave: number): WaveConfig {
  const d = 8.15 + wave * 0.85; // toned down by 1 from the wave-10 baseline
  const zombies = 6 + Math.round(d * 1.6);
  const tanks = Math.round(d * 0.5);
  const runners = Math.max(1, Math.round(d * 0.32));
  const humans = Math.max(1, Math.round((zombies + tanks + runners) * 0.22));
  const zombieSpeed = clamp(12 + d * 1.2, 12, 46);
  return {
    zombies,
    tanks,
    runners,
    humans,
    spawnInterval: clamp(1.2 - d * 0.065, 0.24, 1.2),
    zombieSpeed,
    tankSpeed: zombieSpeed * 0.58,
    runnerSpeed: zombieSpeed * 1.8,
    humanSpeed: zombieSpeed * 0.92,
    burstChance: clamp((d - 3) * 0.07, 0, 0.7),
  };
}

export const SCORE = {
  zombie: 100,
  tank: 250,
  runner: 150,
  tankHit: 50,
};

export const MAX_BOMBS = 3;
export const BOMB_DROP_CHANCE = 0.7;
export const HEART_DROP_CHANCE = 0.2;
export const PICKUP_TTL = 6; // seconds a drop stays on the field
export const BOMB_RADIUS = 26; // % of field width

