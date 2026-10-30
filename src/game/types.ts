export type EntityKind = "zombie" | "tank" | "runner" | "human";

export interface Entity {
  id: number;
  kind: EntityKind;
  baseX: number; // % of field width
  x: number;
  y: number; // % of field height (-15 .. 110)
  speed: number; // % per second
  hp: number;
  maxHp: number;
  phase: number;
  wobble: number;
  variant: number;
  hitAt: number; // game time of last hit, for flash
}

export type EffectType = "splat" | "score" | "oops" | "miss" | "escape" | "boom" | "pickup";

export type PickupKind = "bomb" | "heart";

export interface Pickup {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  expiresAt: number; // game time
}

export interface Effect {
  id: number;
  type: EffectType;
  x: number;
  y: number;
  text?: string;
  createdAt: number;
  ttl: number;
  color?: string;
  item?: PickupKind;
}

export interface WaveConfig {
  zombies: number;
  tanks: number;
  runners: number;
  humans: number;
  spawnInterval: number; // seconds
  zombieSpeed: number;
  tankSpeed: number;
  runnerSpeed: number;
  humanSpeed: number;
  burstChance: number; // chance to spawn 2 at once
}

export interface LevelDef {
  id: number;
  name: string;
  waves: number;
}

export type GamePhase = "intro" | "running" | "cleared" | "won" | "lost";

export type GameMode = { type: "level"; level: number } | { type: "endless" } | { type: "versus" };

export interface OpponentState {
  score: number;
  hearts: number;
  wave: number;
  over: boolean;
  finalScore: number;
  left: boolean;
  rematch: boolean;
}

export interface Progress {
  unlocked: number;
  stars: Record<number, number>;
  bestScores: Record<number, number>;
  endlessBestWave: number;
  endlessBestScore: number;
  muted: boolean;
}
