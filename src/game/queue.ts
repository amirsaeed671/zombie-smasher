import type { EntityKind, WaveConfig } from "./types";

export function shuffle<T>(arr: T[], random: () => number = Math.random): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Spawn order for one wave: every enemy and human in the config, shuffled. */
export function buildQueue(c: WaveConfig, random: () => number = Math.random): EntityKind[] {
  const q: EntityKind[] = [
    ...Array<EntityKind>(c.zombies).fill("zombie"),
    ...Array<EntityKind>(c.tanks).fill("tank"),
    ...Array<EntityKind>(c.runners).fill("runner"),
    ...Array<EntityKind>(c.humans).fill("human"),
  ];
  shuffle(q, random);
  // never open a wave with a human — keep the first tap honest
  const firstZ = q.findIndex((k) => k !== "human");
  if (firstZ > 0) [q[0], q[firstZ]] = [q[firstZ], q[0]];
  return q;
}
