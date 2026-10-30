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
