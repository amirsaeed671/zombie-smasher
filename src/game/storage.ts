import { LEVELS } from "./config";
import type { Progress } from "./types";

const KEY = "zombie-smasher-progress-v1";

export const defaultProgress: Progress = {
  unlocked: 1,
  stars: {},
  bestScores: {},
  endlessBestWave: 0,
  endlessBestScore: 0,
  muted: false,
};

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...defaultProgress };
    const parsed = JSON.parse(raw);
    return { ...defaultProgress, ...parsed };
  } catch {
    return { ...defaultProgress };
  }
}

export function saveProgress(p: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}

/** Merge a cleared campaign level into progress, keeping the best stars and score. */
export function recordLevelResult(p: Progress, level: number, stars: number, score: number): Progress {
  return {
    ...p,
    unlocked: Math.max(p.unlocked, Math.min(level + 1, LEVELS.length)),
    stars: { ...p.stars, [level]: Math.max(p.stars[level] ?? 0, stars) },
    bestScores: { ...p.bestScores, [level]: Math.max(p.bestScores[level] ?? 0, score) },
  };
}

/** Merge an endless run into progress, keeping the best wave and score. */
export function recordEndlessResult(p: Progress, completedWaves: number, score: number): Progress {
  return {
    ...p,
    endlessBestWave: Math.max(p.endlessBestWave, completedWaves),
    endlessBestScore: Math.max(p.endlessBestScore, score),
  };
}
