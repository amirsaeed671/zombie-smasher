import { useEffect, useReducer, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { Effect, Entity, EntityKind, GameMode, GamePhase, OpponentState, Pickup, PickupKind, Progress, WaveConfig } from "../game/types";
import { BOMB_DROP_CHANCE, BOMB_RADIUS, HEART_DROP_CHANCE, LEVELS, MAX_BOMBS, MAX_HEARTS, PICKUP_TTL, SCORE, getEndlessWave, getLevelWave } from "../game/config";
import { sfx } from "../game/sound";
import { cn } from "../utils/cn";
import type { NetSession } from "../game/net";
import { CandyButton, Hearts, IconButton, Panel, Ribbon, Stars, useFullscreen } from "./ui";
import { BombIcon, Fence, HeartIcon, HumanSprite, RunnerSprite, Splat, TankSprite, TrophyIcon, ZombieSprite } from "./Sprites";
import graveyardBg from "../assets/graveyard-bg.jpg";

interface Props {
  mode: GameMode;
  progress: Progress;
  session?: NetSession | null;
  onExit: () => void;
  onLevelComplete: (level: number, stars: number, score: number) => void;
  onEndlessEnd: (completedWaves: number, score: number) => void;
  onNextLevel: (level: number) => void;
  onToggleMute: () => void;
}

const freshOpponent = (): OpponentState => ({
  score: 0,
  hearts: MAX_HEARTS,
  wave: 0,
  over: false,
  finalScore: 0,
  left: false,
  rematch: false,
});

interface GameState {
  phase: GamePhase;
  paused: boolean;
  t: number;
  phaseUntil: number;
  wave: number;
  totalWaves: number;
  config: WaveConfig;
  queue: EntityKind[];
  spawnTimer: number;
  groanTimer: number;
  entities: Entity[];
  effects: Effect[];
  pickups: Pickup[];
  hearts: number;
  score: number;
  combo: number;
  comboUntil: number;
  bestCombo: number;
  killed: number;
  waveZombies: number;
  bombs: number;
  armed: boolean;
  shakeUntil: number;
  heartLostAt: number;
  nextId: number;
  lossReason: string;
  resultSent: boolean;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const shuffle = <T,>(arr: T[]) => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

function waveConfig(mode: GameMode, wave: number): WaveConfig {
  return mode.type === "level" ? getLevelWave(mode.level, wave) : getEndlessWave(wave);
}

function buildQueue(c: WaveConfig): EntityKind[] {
  const q: EntityKind[] = [
    ...Array<EntityKind>(c.zombies).fill("zombie"),
    ...Array<EntityKind>(c.tanks).fill("tank"),
    ...Array<EntityKind>(c.runners).fill("runner"),
    ...Array<EntityKind>(c.humans).fill("human"),
  ];
  shuffle(q);
  // never open a wave with a human — keep the first tap honest
  const firstZ = q.findIndex((k) => k !== "human");
  if (firstZ > 0) [q[0], q[firstZ]] = [q[firstZ], q[0]];
  return q;
}

function initialState(mode: GameMode): GameState {
  const config = waveConfig(mode, 0);
  return {
    phase: "intro",
    paused: false,
    t: 0,
    phaseUntil: 1.7,
    wave: 0,
    totalWaves: mode.type === "level" ? LEVELS[mode.level - 1].waves : Infinity,
    config,
    queue: buildQueue(config),
    spawnTimer: 0.3,
    groanTimer: 1.2,
    entities: [],
    effects: [],
    pickups: [],
    hearts: MAX_HEARTS,
    score: 0,
    combo: 0,
    comboUntil: 0,
    bestCombo: 0,
    killed: 0,
    waveZombies: config.zombies + config.tanks + config.runners,
    bombs: 0,
    armed: false,
    shakeUntil: 0,
    heartLostAt: 0,
    nextId: 1,
    lossReason: "",
    resultSent: false,
  };
}

const KILL_SCORE: Record<string, number> = { zombie: SCORE.zombie, tank: SCORE.tank, runner: SCORE.runner };

export default function GameScreen({ mode, progress, session, onExit, onLevelComplete, onEndlessEnd, onNextLevel, onToggleMute }: Props) {
  const g = useRef<GameState>(initialState(mode));
  const [, force] = useReducer((x: number) => x + 1, 0);
  const [tutorial, setTutorial] = useState(mode.type === "level" && mode.level === 1);
  const tutorialRef = useRef(tutorial);
  tutorialRef.current = tutorial;
  const { isFullscreen, toggleFullscreen, canFullscreen } = useFullscreen();

  // ---- multiplayer -----------------------------------------------------
  const isVersus = mode.type === "versus";
  const opp = useRef<OpponentState>(freshOpponent());
  const myRematch = useRef(false);
  const lastStateSent = useRef(0);
  const resultSounded = useRef(false);

  useEffect(() => {
    if (!isVersus || !session) return;
    session.setEvents({
      onMessage: (m) => {
        const o = opp.current;
        if (m.t === "state") {
          o.score = m.s;
          o.hearts = m.h;
          o.wave = m.w;
        } else if (m.t === "over") {
          o.over = true;
          o.finalScore = m.s;
          o.wave = m.w;
          o.hearts = 0;
        } else if (m.t === "rematch") {
          o.rematch = true;
          maybeRematch();
        } else if (m.t === "leave") {
          o.left = true;
          o.over = true;
          o.finalScore = o.score;
        }
      },
      onClosed: () => {
        const o = opp.current;
        if (!o.over) {
          o.left = true;
          o.over = true;
          o.finalScore = o.score;
        }
      },
    });
    return () => session.setEvents({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, isVersus]);

  const maybeRematch = () => {
    if (!myRematch.current || !opp.current.rematch) return;
    myRematch.current = false;
    resultSounded.current = false;
    opp.current = freshOpponent();
    g.current = initialState(mode);
    sfx.wave();
  };

  const requestRematch = () => {
    myRematch.current = true;
    session?.send({ t: "rematch" });
    maybeRematch();
    force();
  };

  // ---- game loop -------------------------------------------------------
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const s = g.current;
      if (!s.paused && !tutorialRef.current && s.phase !== "won" && s.phase !== "lost") {
        update(s, dt);
      }
      // versus: broadcast my live state a few times per second
      if (isVersus && session && s.phase !== "lost" && now - lastStateSent.current > 250) {
        lastStateSent.current = now;
        session.send({ t: "state", s: s.score, h: s.hearts, w: s.wave });
      }
      // versus: fanfare the moment the duel is decided
      if (isVersus && s.phase === "lost" && opp.current.over && !resultSounded.current) {
        resultSounded.current = true;
        const mine = s.score;
        const theirs = opp.current.finalScore;
        if (opp.current.left || mine > theirs) sfx.win();
        else if (mine < theirs) sfx.lose();
      }
      if (s.effects.length) s.effects = s.effects.filter((e) => s.t - e.createdAt < e.ttl);
      force();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- state mutation helpers -----------------------------------------
  const addEffect = (s: GameState, e: Omit<Effect, "id" | "createdAt">) => {
    s.effects.push({ ...e, id: s.nextId++, createdAt: s.t });
  };

  const reportEndless = (s: GameState, completedWaves: number) => {
    if (mode.type === "endless") onEndlessEnd(completedWaves, s.score);
  };

  const startWave = (s: GameState, wave: number) => {
    s.wave = wave;
    s.config = waveConfig(mode, wave);
    s.queue = buildQueue(s.config);
    s.spawnTimer = 0.3;
    s.killed = 0;
    s.waveZombies = s.config.zombies + s.config.tanks + s.config.runners;
    s.phase = "intro";
    s.phaseUntil = s.t + 1.7;
    s.entities = [];
    sfx.wave();
  };

  const spawn = (s: GameState) => {
    const kind = s.queue.shift();
    if (!kind) return;
    const c = s.config;
    const speed =
      kind === "zombie"
        ? c.zombieSpeed * rand(0.9, 1.15)
        : kind === "tank"
          ? c.tankSpeed * rand(0.9, 1.1)
          : kind === "runner"
            ? c.runnerSpeed * rand(0.95, 1.15)
            : c.humanSpeed * rand(0.9, 1.1);
    const baseX = rand(12, 88);
    s.entities.push({
      id: s.nextId++,
      kind,
      baseX,
      x: baseX,
      y: -14,
      speed,
      hp: kind === "tank" ? 2 : 1,
      maxHp: kind === "tank" ? 2 : 1,
      phase: Math.random() * Math.PI * 2,
      wobble: kind === "runner" ? rand(7, 12) : rand(2, 6),
      variant: Math.floor(Math.random() * 4),
      hitAt: -10,
    });
  };

  const loseHeart = (s: GameState, reason: string, x: number, y: number, text: string) => {
    s.hearts -= 1;
    s.heartLostAt = s.t;
    s.shakeUntil = s.t + 0.4;
    s.combo = 0;
    s.lossReason = reason;
    addEffect(s, { type: "oops", x, y, text, ttl: 1 });
    sfx.hurt();
    if (s.hearts <= 0) {
      s.phase = "lost";
      s.armed = false;
      sfx.lose();
      if (!s.resultSent) {
        s.resultSent = true;
        reportEndless(s, s.wave); // completed waves = current wave index
        if (isVersus && session) session.send({ t: "over", s: s.score, w: s.wave });
      }
    }
  };

  const registerKill = (s: GameState, e: Entity, withCombo: boolean) => {
    s.killed += 1;
    let mult = 1;
    if (withCombo) {
      s.combo = s.t <= s.comboUntil ? s.combo + 1 : 1;
      s.comboUntil = s.t + 1.6;
      s.bestCombo = Math.max(s.bestCombo, s.combo);
      mult = Math.min(1 + Math.floor(s.combo / 4), 4);
    }
    const pts = KILL_SCORE[e.kind] * mult;
    s.score += pts;
    return { pts, mult };
  };

  // runners may leave a pickup behind; it stays on the field until tapped or expired
  const dropLoot = (s: GameState, e: Entity) => {
    if (e.kind !== "runner") return;
    const pending = (kind: PickupKind) => s.pickups.filter((p) => p.kind === kind).length;
    let kind: PickupKind | null = null;
    if (s.hearts + pending("heart") < MAX_HEARTS && Math.random() < HEART_DROP_CHANCE) kind = "heart";
    else if (s.bombs + pending("bomb") < MAX_BOMBS && Math.random() < BOMB_DROP_CHANCE) kind = "bomb";
    if (!kind) return;
    s.pickups.push({
      id: s.nextId++,
      kind,
      x: Math.max(10, Math.min(90, e.x)),
      y: Math.max(10, Math.min(68, e.y)), // stay clear of the HUD, fence and bomb button
      expiresAt: s.t + PICKUP_TTL,
    });
  };

  const collect = (s: GameState, p: Pickup) => {
    if (p.kind === "heart") s.hearts = Math.min(MAX_HEARTS, s.hearts + 1);
    else s.bombs = Math.min(MAX_BOMBS, s.bombs + 1);
    addEffect(s, { type: "pickup", x: p.x, y: p.y - 10, text: p.kind === "heart" ? "+1 HEART!" : "+1 BOMB!", ttl: 1.1, item: p.kind });
    sfx.pickup();
  };

  const detonate = (s: GameState, x: number, y: number) => {
    if (s.bombs <= 0) return;
    s.bombs -= 1;
    s.armed = false;
    s.shakeUntil = s.t + 0.4;
    sfx.explosion();
    addEffect(s, { type: "boom", x, y, ttl: 0.65 });

    let total = 0;
    let kills = 0;
    const survivors: Entity[] = [];
    for (const e of s.entities) {
      const dx = e.x - x;
      const dy = (e.y - y) * 1.3; // field is taller than wide
      const inBlast = Math.hypot(dx, dy) <= BOMB_RADIUS;
      if (inBlast && e.kind !== "human") {
        const { pts } = registerKill(s, e, false);
        total += pts;
        kills += 1;
        addEffect(s, { type: "splat", x: e.x, y: e.y, ttl: 0.7, color: e.kind === "tank" ? "#a855f7" : "#6fd622" });
        dropLoot(s, e);
      } else {
        if (inBlast && e.kind === "human") {
          addEffect(s, { type: "score", x: e.x, y: e.y - 8, text: "PHEW!", ttl: 0.8, color: "#8fd8ff" });
        }
        survivors.push(e);
      }
    }
    s.entities = survivors;
    if (kills > 0) {
      addEffect(s, { type: "score", x, y: y - 10, text: `+${total} (${kills} smashed!)`, ttl: 1.1, color: "#ffe66d" });
    }
  };

  const update = (s: GameState, dt: number) => {
    s.t += dt;

    if (s.phase === "intro") {
      if (s.t >= s.phaseUntil) s.phase = "running";
      return;
    }
    if (s.phase === "cleared") {
      if (s.t >= s.phaseUntil) {
        if (s.wave + 1 >= s.totalWaves) {
          s.phase = "won";
          sfx.win();
          if (mode.type === "level" && !s.resultSent) {
            s.resultSent = true;
            onLevelComplete(mode.level, s.hearts, s.score);
          }
        } else {
          startWave(s, s.wave + 1);
        }
      }
      return;
    }

    // running: spawn
    s.spawnTimer -= dt;
    if (s.spawnTimer <= 0 && s.queue.length) {
      spawn(s);
      if (Math.random() < s.config.burstChance && s.queue.length) spawn(s);
      s.spawnTimer = s.config.spawnInterval * rand(0.65, 1.35);
    }

    // ambient zombie groans
    s.groanTimer -= dt;
    if (s.groanTimer <= 0) {
      const undead = s.entities.filter((e) => e.kind !== "human").length;
      if (undead > 0) {
        sfx.groan();
        if (undead > 6 && Math.random() < 0.4) sfx.groan(); // horde = overlapping moans
      }
      s.groanTimer = rand(0.8, 2.2) - Math.min(0.45, undead * 0.04);
    }

    // move
    const survivors: Entity[] = [];
    for (const e of s.entities) {
      e.y += e.speed * dt;
      e.x = e.baseX + Math.sin(s.t * (e.kind === "runner" ? 3.2 : 2) + e.phase) * e.wobble;
      if (e.y > 106) {
        if (e.kind === "human") {
          s.score += 20;
          addEffect(s, { type: "score", x: e.x, y: 92, text: "SAFE +20", ttl: 0.9, color: "#8fd8ff" });
        } else {
          loseHeart(s, "A zombie broke through your fence!", e.x, 90, "BRAINS! -1");
          if (s.phase === "lost") survivors.push(e);
        }
        continue;
      }
      survivors.push(e);
    }
    s.entities = survivors;

    s.pickups = s.pickups.filter((p) => s.t < p.expiresAt);

    if (s.combo > 0 && s.t > s.comboUntil) s.combo = 0;

    if (s.phase === "running" && s.queue.length === 0 && s.entities.length === 0) {
      s.phase = "cleared";
      s.phaseUntil = s.t + 1.3;
      // the wave is over, so hand over anything still on the field
      s.pickups.forEach((p) => collect(s, p));
      s.pickups = [];
      reportEndless(s, s.wave + 1); // persist endless progress wave-by-wave
    }
  };

  // ---- input -----------------------------------------------------------
  const hitEntity = (e: Entity, ev: PointerEvent) => {
    ev.stopPropagation();
    ev.preventDefault();
    const s = g.current;
    if (s.phase !== "running" || s.paused) return;

    if (s.armed) {
      detonate(s, e.x, e.y);
      return;
    }

    if (e.kind === "human") {
      s.entities = s.entities.filter((x) => x.id !== e.id);
      loseHeart(s, "You smashed an innocent human!", e.x, e.y, "NOT A ZOMBIE! -1");
      return;
    }

    e.hp -= 1;
    if (e.hp > 0) {
      e.hitAt = s.t;
      s.score += SCORE.tankHit;
      addEffect(s, { type: "score", x: e.x, y: e.y - 6, text: `+${SCORE.tankHit}`, ttl: 0.8, color: "#ffe66d" });
      addEffect(s, { type: "splat", x: e.x, y: e.y, ttl: 0.7, color: "#4a9a2a" });
      sfx.tankHit();
      return;
    }

    // kill
    s.entities = s.entities.filter((x) => x.id !== e.id);
    const { pts, mult } = registerKill(s, e, true);
    addEffect(s, { type: "splat", x: e.x, y: e.y, ttl: 0.7, color: e.kind === "tank" ? "#a855f7" : e.kind === "runner" ? "#ffd166" : "#6fd622" });
    addEffect(s, {
      type: "score",
      x: e.x,
      y: e.y - 6,
      text: mult > 1 ? `+${pts} x${mult}` : `+${pts}`,
      ttl: 0.9,
      color: mult > 1 ? "#ffe66d" : "#b6ff5c",
    });
    if (e.kind === "tank") sfx.tankSplat();
    else sfx.splat();
    if (s.combo > 0 && s.combo % 4 === 0) sfx.combo(mult);

    dropLoot(s, e);
  };

  const hitPickup = (p: Pickup, ev: PointerEvent) => {
    ev.stopPropagation();
    ev.preventDefault();
    const s = g.current;
    if (s.phase !== "running" || s.paused) return;

    if (s.armed) {
      detonate(s, p.x, p.y);
      return;
    }

    s.pickups = s.pickups.filter((x) => x.id !== p.id);
    collect(s, p);
  };

  const fieldTap = (ev: PointerEvent<HTMLDivElement>) => {
    const s = g.current;
    if (s.phase !== "running" || s.paused) return;
    const r = ev.currentTarget.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * 100;
    const y = ((ev.clientY - r.top) / r.height) * 100;
    if (s.armed) {
      detonate(s, x, y);
      return;
    }
    s.combo = 0;
    addEffect(s, { type: "miss", x, y, ttl: 0.4 });
    sfx.miss();
  };

  const toggleArmed = (ev: PointerEvent) => {
    ev.stopPropagation();
    const s = g.current;
    if (s.paused || s.phase === "won" || s.phase === "lost") return;
    if (s.bombs <= 0) return;
    s.armed = !s.armed;
    if (s.armed) sfx.arm();
  };

  const restart = () => {
    g.current = initialState(mode);
    sfx.wave();
  };

  const quit = () => {
    const s = g.current;
    if (mode.type === "endless" && !s.resultSent) {
      s.resultSent = true;
      reportEndless(s, s.wave);
    }
    if (isVersus && session) {
      if (!s.resultSent) session.send({ t: "over", s: s.score, w: s.wave });
      session.send({ t: "leave" });
    }
    onExit();
  };

  const togglePause = () => {
    const s = g.current;
    if (s.phase === "won" || s.phase === "lost") return;
    s.paused = !s.paused;
  };

  // ---- derived ---------------------------------------------------------
  const s = g.current;
  const isEndless = mode.type === "endless";
  const levelDef = mode.type === "level" ? LEVELS[mode.level - 1] : null;
  const shaking = s.t < s.shakeUntil;
  const comboMult = Math.min(1 + Math.floor(s.combo / 4), 4);
  const progressPct = s.waveZombies ? Math.min(100, (s.killed / s.waveZombies) * 100) : 0;
  const stars = s.hearts;
  const highScore = isEndless
    ? Math.max(progress.endlessBestScore, s.score)
    : levelDef
      ? Math.max(progress.bestScores[levelDef.id] ?? 0, 0)
      : s.score;
  const o = opp.current;
  const bothDone = isVersus && s.phase === "lost" && o.over;
  const myFinal = s.score;
  const theirFinal = o.over ? o.finalScore : o.score;
  const iWon = o.left || myFinal > theirFinal; // a fleeing rival forfeits
  const tie = !o.left && myFinal === theirFinal;
  const hudTitle = isVersus ? "VERSUS" : isEndless ? "ENDLESS" : `LEVEL ${levelDef!.id}`;
  const hint =
    mode.type === "level" && mode.level === 2 && s.wave === 0
      ? "New: TANK zombie - tap it twice!"
      : mode.type === "level" && mode.level === 3 && s.wave === 0
        ? "New: RUNNER - tap the 💣 and ❤️ it drops!"
        : isVersus && s.wave === 0
          ? "Outlast and outscore your rival!"
          : isEndless && s.wave === 0
            ? "Smash runners, tap their 💣 and ❤️ drops!"
            : isEndless || isVersus
              ? "It's getting faster..."
              : undefined;

  return (
    <div className="relative h-full w-full overflow-hidden bg-night">
      <div className={cn("relative mx-auto flex h-full w-full max-w-[640px] flex-col", shaking && "anim-shake")}>
        {/* ---------------- HUD ---------------- */}
        <div className="relative z-30 flex flex-col gap-1.5 px-3 pt-3 pb-2">
          <div className="flex items-center justify-between gap-2">
            <div className="hud-pill flex min-w-0 items-center gap-1.5 px-2.5 py-1.5 md:gap-2 md:px-3">
              <span className="text-candy text-sm leading-none text-toxic md:text-base">{hudTitle}</span>
              <span className="h-4 w-px bg-white/20" />
              <span className="text-xs font-black text-bone md:text-sm">
                WAVE {s.wave + 1}
                {levelDef && <span className="text-bone/50"> / {s.totalWaves}</span>}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <div className="hud-pill px-2 py-1">
                <Hearts count={s.hearts} lostAt={s.heartLostAt} size="h-5 w-5 md:h-8 md:w-8" />
              </div>
              {canFullscreen && (
                <IconButton color="blue" className="h-9 w-9 md:h-12 md:w-12" onClick={toggleFullscreen} aria-label="Fullscreen">
                  {isFullscreen ? "⤡" : "⛶"}
                </IconButton>
              )}
              <IconButton color="purple" className="h-9 w-9 md:h-12 md:w-12" onClick={togglePause} aria-label="Pause">
                {s.paused ? "▶" : "❚❚"}
              </IconButton>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <div className="hud-pill flex min-w-[6.5rem] items-center gap-1.5 px-3 py-1">
              <span className="text-pumpkin">★</span>
              <span className="text-candy text-base leading-none text-bone md:text-lg">{s.score.toLocaleString()}</span>
            </div>
            <div
              key={s.bombs}
              aria-label={`${s.bombs} of ${MAX_BOMBS} bombs`}
              className={cn("hud-pill flex items-center gap-1 px-2 py-1 text-sm font-black", s.bombs > 0 ? "anim-pop text-pumpkin" : "text-bone/40")}
            >
              <BombIcon className={cn("h-4 w-4", s.bombs === 0 && "opacity-40 grayscale")} />
              {s.bombs}/{MAX_BOMBS}
            </div>
            {isVersus ? (
              <div className={cn("hud-pill ml-auto flex items-center gap-1.5 px-2.5 py-1", o.over && "opacity-70")}>
                <span className="text-xs">⚔</span>
                <span className="text-[10px] font-black text-pumpkin">RIVAL</span>
                {o.left ? (
                  <span className="text-[10px] font-black text-blood">LEFT</span>
                ) : o.over ? (
                  <span className="text-[10px] font-black text-blood">OUT</span>
                ) : (
                  <Hearts count={o.hearts} size="h-3.5 w-3.5" />
                )}
                <span className="text-candy text-sm leading-none text-bone">{theirFinal.toLocaleString()}</span>
              </div>
            ) : (
              <div className="hud-pill hidden items-center gap-1 px-2.5 py-1 text-[10px] font-black text-bone/70 sm:flex">
                <span className="text-pumpkin">🏆</span> BEST {highScore.toLocaleString()}
              </div>
            )}
            <div className={cn("relative h-5 flex-1 overflow-hidden rounded-full border-2 border-grape/80 bg-night/80 shadow-inner", isVersus && "basis-full")}>
              <div
                className="h-full rounded-full bg-gradient-to-r from-toxic-dark to-toxic transition-[width] duration-200"
                style={{ width: `${progressPct}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center whitespace-nowrap text-[10px] font-black text-white drop-shadow">
                {s.killed} / {s.waveZombies} smashed
              </span>
            </div>
          </div>
        </div>

        {/* ---------------- FIELD ---------------- */}
        <div
          className={cn("relative flex-1 touch-none overflow-hidden", s.paused && "game-paused", s.armed && "cursor-crosshair")}
          onPointerDown={fieldTap}
        >
          <img src={graveyardBg} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover" draggable={false} />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-night/60 via-transparent to-night/30" />
          <div className="fog pointer-events-none absolute inset-x-0 bottom-0 h-32" />

          {/* combo */}
          {s.combo >= 4 && s.phase === "running" && (
            <div key={comboMult} className="anim-pop pointer-events-none absolute left-1/2 top-3 z-40 -translate-x-1/2 text-center">
              <div className="text-candy text-outline-sm text-3xl text-pumpkin md:text-4xl">COMBO x{comboMult}</div>
              <div className="text-xs font-black text-bone/80">{s.combo} in a row!</div>
            </div>
          )}

          {/* rival knocked out while I'm still fighting */}
          {isVersus && o.over && s.phase !== "lost" && (
            <div className="pointer-events-none absolute left-1/2 top-1 z-40 -translate-x-1/2">
              <div className="anim-pop hud-pill px-4 py-1 text-xs font-black text-pumpkin">
                {o.left ? "⚠ RIVAL FLED — FINISH THE WAVE!" : `☠ RIVAL IS OUT AT ${theirFinal.toLocaleString()} — BEAT IT!`}
              </div>
            </div>
          )}

          {/* armed banner */}
          {s.armed && (
            <div className="pointer-events-none absolute inset-x-0 top-10 z-40 text-center">
              <div className="anim-pop text-candy text-outline-sm inline-block text-xl text-pumpkin md:text-3xl">
                💣 TAP ANYWHERE TO BOMB!
              </div>
            </div>
          )}

          {/* entities */}
          {s.entities.map((e) => {
            const sizeCls =
              e.kind === "tank"
                ? "h-[7.5rem] w-24 md:h-[8.5rem] md:w-28"
                : e.kind === "runner"
                  ? "h-[5.25rem] w-16 md:h-24 md:w-[4.5rem]"
                  : "h-[5.5rem] w-[4.25rem] md:h-[6.25rem] md:w-20";
            const recentlyHit = s.t - e.hitAt < 0.25;
            // footstep duration from actual movement speed → natural gait
            const stepDur = Math.min(0.85, Math.max(0.18, 9 / e.speed));
            const style = {
              left: `${e.x}%`,
              top: `${e.y}%`,
              translate: "-50% -50%",
              zIndex: 100 + Math.round(e.y),
              "--step": `${stepDur.toFixed(3)}s`,
            } as CSSProperties;
            return (
              <div key={e.id} onPointerDown={(ev) => hitEntity(e, ev)} className={cn("absolute cursor-pointer p-1", sizeCls)} style={style}>
                <div key={recentlyHit ? "hit" : "idle"} className={cn("h-full w-full", recentlyHit && "anim-hit")}>
                  <div className="anim-stride h-full w-full">
                    <div className={cn("h-full w-full", e.kind === "tank" ? "anim-sway-heavy" : "anim-sway")}>
                      {e.kind === "zombie" && <ZombieSprite variant={e.variant} />}
                      {e.kind === "tank" && <TankSprite damaged={e.hp < e.maxHp} />}
                      {e.kind === "runner" && <RunnerSprite />}
                      {e.kind === "human" && <HumanSprite variant={e.variant} />}
                    </div>
                  </div>
                </div>
                {e.kind === "tank" && (
                  <div className="absolute -top-1 left-1/2 flex -translate-x-1/2 gap-0.5">
                    {[0, 1].map((i) => (
                      <span key={i} className={cn("h-2 w-4 rounded-full border border-night", i < e.hp ? "bg-toxic" : "bg-night/70")} />
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* pickups */}
          {s.phase === "running" &&
            s.pickups.map((p) => (
              <div
                key={p.id}
                onPointerDown={(ev) => hitPickup(p, ev)}
                aria-label={p.kind === "heart" ? "Collect heart" : "Collect bomb"}
                className="absolute z-[280] flex h-16 w-16 cursor-pointer items-center justify-center"
                style={{ left: `${p.x}%`, top: `${p.y}%`, translate: "-50% -50%" }}
              >
                <div key={s.t > p.expiresAt - 1.5 ? "expiring" : "fresh"} className={cn("pickup-orb flex h-14 w-14 items-center justify-center rounded-full", s.t > p.expiresAt - 1.5 ? "anim-pickup-expire" : "anim-pickup")}>
                  {p.kind === "heart" ? <HeartIcon className="h-9 w-9" /> : <BombIcon className="h-9 w-9" />}
                </div>
              </div>
            ))}

          {/* effects */}
          {s.effects.map((fx) => {
            if (fx.type === "splat")
              return (
                <div key={fx.id} className="anim-splat pointer-events-none absolute z-[250] h-24 w-24 md:h-28 md:w-28" style={{ left: `${fx.x}%`, top: `${fx.y}%`, translate: "-50% -50%" }}>
                  <Splat color={fx.color} />
                </div>
              );
            if (fx.type === "boom")
              return (
                <div key={fx.id} className="pointer-events-none absolute z-[260]" style={{ left: `${fx.x}%`, top: `${fx.y}%`, translate: "-50% -50%" }}>
                  <div className="anim-boom h-56 w-56 md:h-64 md:w-64" />
                  <div className="anim-boom-ring absolute inset-0" />
                </div>
              );
            if (fx.type === "miss")
              return (
                <div key={fx.id} className="anim-splat pointer-events-none absolute z-[250] h-10 w-10 rounded-full border-4 border-white/50" style={{ left: `${fx.x}%`, top: `${fx.y}%`, translate: "-50% -50%" }} />
              );
            if (fx.type === "oops")
              return (
                <div key={fx.id} className="anim-float pointer-events-none absolute z-[300] whitespace-nowrap text-center" style={{ left: `${fx.x}%`, top: `${fx.y}%`, translate: "-50% -50%" }}>
                  <div className="text-4xl">💔</div>
                  <div className="text-candy text-outline-sm text-2xl text-blood md:text-3xl">{fx.text}</div>
                </div>
              );
            if (fx.type === "pickup")
              return (
                <div key={fx.id} className="anim-float pointer-events-none absolute z-[300] whitespace-nowrap text-center" style={{ left: `${fx.x}%`, top: `${fx.y}%`, translate: "-50% -50%" }}>
                  {fx.item === "heart" ? <HeartIcon className="mx-auto h-10 w-10" /> : <BombIcon className="mx-auto h-10 w-10" />}
                  <div className="text-candy text-outline-sm text-xl text-pumpkin md:text-2xl">{fx.text}</div>
                </div>
              );
            return (
              <div key={fx.id} className="anim-float text-candy text-outline-sm pointer-events-none absolute z-[300] whitespace-nowrap text-xl md:text-2xl" style={{ left: `${fx.x}%`, top: `${fx.y}%`, translate: "-50% -50%", color: fx.color }}>
                {fx.text}
              </div>
            );
          })}

          {/* bomb button */}
          <div className="absolute bottom-16 right-3 z-[320] md:bottom-20">
            <button
              onPointerDown={toggleArmed}
              disabled={s.bombs <= 0}
              aria-label="Use bomb"
              className={cn(
                "btn-candy flex h-16 w-16 flex-col items-center justify-center md:h-[4.5rem] md:w-[4.5rem]",
                s.armed ? "btn-red anim-armed" : "btn-orange",
              )}
            >
              <BombIcon className="h-8 w-8 md:h-9 md:w-9" />
              <span key={s.bombs} className="anim-pop absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-night bg-pumpkin text-sm font-black text-night">
                {s.bombs}
              </span>
            </button>
          </div>

          {/* fence */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[220] h-12 md:h-14">
            <Fence />
          </div>

          {/* ---------- banners ---------- */}
          {s.phase === "intro" && !tutorial && (
            <div key={`intro-${s.wave}`} className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center">
              <div className="anim-banner w-full bg-gradient-to-r from-transparent via-night/85 to-transparent py-6 text-center">
                <div className="text-candy text-outline text-5xl text-toxic md:text-6xl">WAVE {s.wave + 1}</div>
                {levelDef && <div className="text-candy text-xl text-bone/80">of {s.totalWaves}</div>}
                {hint && <div className="mt-1 text-sm font-black text-pumpkin">{hint}</div>}
              </div>
            </div>
          )}
          {s.phase === "cleared" && (
            <div key={`cleared-${s.wave}`} className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center">
              <div className="anim-pop text-center">
                <div className="text-candy text-outline text-5xl text-pumpkin md:text-6xl">WAVE CLEARED!</div>
                {s.bestCombo >= 4 && <div className="text-candy text-xl text-bone/90">Best combo: {s.bestCombo}</div>}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ---------------- OVERLAYS ---------------- */}
      {tutorial && (
        <Overlay>
          <Panel className="w-full max-w-sm">
            <Ribbon tone="purple">HOW TO PLAY</Ribbon>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <TutorialCard label="TAP!" sub="Smash zombies" tone="green">
                <ZombieSprite variant={0} />
              </TutorialCard>
              <TutorialCard label="TAP x2" sub="Slow but tough" tone="purple">
                <TankSprite />
              </TutorialCard>
              <TutorialCard label="FAST!" sub="May drop 💣 or ❤️" tone="orange">
                <RunnerSprite />
              </TutorialCard>
              <TutorialCard label="DON'T!" sub="Costs a heart" tone="red">
                <HumanSprite variant={0} />
              </TutorialCard>
            </div>
            <p className="mt-3 text-sm font-extrabold text-bone/90">
              Collected 💣? Tap the bomb button, then tap anywhere to wipe out the whole area — humans are spared!
            </p>
            <p className="mt-2 text-sm font-extrabold text-bone/90">
              Zombies that reach your fence cost a <span className="text-blood">❤</span>. Lose all 3 and the level restarts!
            </p>
            <CandyButton color="green" size="lg" className="mt-4 w-full" onClick={() => setTutorial(false)}>
              LET'S SMASH!
            </CandyButton>
          </Panel>
        </Overlay>
      )}

      {s.paused && s.phase !== "won" && s.phase !== "lost" && (
        <Overlay>
          <Panel className="w-full max-w-xs">
            <Ribbon tone="purple">PAUSED</Ribbon>
            <div className="mb-4 mt-1 text-sm font-extrabold text-bone/80">
              {isEndless ? "Endless" : levelDef!.name} · Wave {s.wave + 1}
            </div>
            <div className="flex flex-col gap-3">
              <CandyButton color="green" onClick={togglePause}>
                ▶ RESUME
              </CandyButton>
              {!isVersus && (
                <CandyButton color="orange" onClick={restart}>
                  ↻ RESTART
                </CandyButton>
              )}
              <CandyButton color="gray" onClick={quit}>
                ✕ QUIT
              </CandyButton>
              <div className="mt-1 flex items-center justify-center gap-4">
                <button onClick={onToggleMute} className="rounded-full px-3 py-1 text-xs font-extrabold text-bone/70 hover:text-bone">
                  {progress.muted ? "🔇 Sound off" : "🔊 Sound on"}
                </button>
                {canFullscreen && (
                  <button onClick={toggleFullscreen} className="rounded-full px-3 py-1 text-xs font-extrabold text-bone/70 hover:text-bone">
                    {isFullscreen ? "⤡ Exit fullscreen" : "⛶ Fullscreen"}
                  </button>
                )}
              </div>
            </div>
          </Panel>
        </Overlay>
      )}

      {s.phase === "won" && levelDef && (
        <Overlay>
          <Panel className="w-full max-w-sm">
            <Ribbon tone="green">LEVEL CLEARED!</Ribbon>
            <div className="text-candy text-outline-sm mt-1 text-2xl text-bone">{levelDef.name}</div>
            <div className="my-4">
              <Stars count={stars} size="h-16 w-16" animate />
            </div>
            {s.score > (progress.bestScores[levelDef.id] ?? 0) && (
              <div className="text-candy anim-pop mb-1 text-xl text-pumpkin">🏆 NEW HIGH SCORE!</div>
            )}
            <ScoreLine label="Score" value={s.score.toLocaleString()} />
            <ScoreLine label="High score" value={Math.max(s.score, progress.bestScores[levelDef.id] ?? 0).toLocaleString()} />
            <ScoreLine label="Best combo" value={`${s.bestCombo}`} />
            <div className="mt-5 flex flex-col gap-3">
              {levelDef.id < LEVELS.length ? (
                <CandyButton color="green" size="lg" onClick={() => onNextLevel(levelDef.id + 1)}>
                  NEXT LEVEL ▶
                </CandyButton>
              ) : (
                <div className="text-candy text-xl text-pumpkin">You cleared every grave! 🏆</div>
              )}
              <div className="flex gap-3">
                <CandyButton color="orange" className="flex-1" onClick={restart}>
                  ↻ REPLAY
                </CandyButton>
                <CandyButton color="gray" className="flex-1" onClick={quit}>
                  MAP
                </CandyButton>
              </div>
            </div>
          </Panel>
        </Overlay>
      )}

      {s.phase === "lost" && !isVersus && (
        <Overlay>
          <Panel className="w-full max-w-sm">
            <Ribbon tone="red">OVERRUN!</Ribbon>
            <div className="mx-auto mt-1 h-24 w-20 anim-wobble">
              <ZombieSprite variant={1} />
            </div>
            <div className="mt-1 text-sm font-extrabold text-bone/85">{s.lossReason}</div>
            <div className="mt-3">
              <Hearts count={0} lostAt={0} />
            </div>
            <div className="mt-3">
              {isEndless && s.score > progress.endlessBestScore && (
                <div className="text-candy anim-pop mb-1 text-xl text-pumpkin">🏆 NEW HIGH SCORE!</div>
              )}
              <ScoreLine label={isEndless ? "Waves survived" : "Reached wave"} value={`${isEndless ? s.wave : s.wave + 1}${!isEndless ? ` / ${s.totalWaves}` : ""}`} />
              <ScoreLine label="Score" value={s.score.toLocaleString()} />
              <ScoreLine
                label="High score"
                value={
                  isEndless
                    ? `Wave ${Math.max(progress.endlessBestWave, s.wave)} · ${Math.max(progress.endlessBestScore, s.score).toLocaleString()}`
                    : (Math.max(progress.bestScores[levelDef!.id] ?? 0, 0)).toLocaleString()
                }
              />
            </div>
            <p className="mt-3 text-xs font-extrabold text-bone/60">{isEndless ? "Start again from wave 1." : "Levels restart from wave 1 when you lose all hearts."}</p>
            <div className="mt-4 flex flex-col gap-3">
              <CandyButton color="green" size="lg" onClick={restart}>
                ↻ TRY AGAIN
              </CandyButton>
              <CandyButton color="gray" onClick={quit}>
                {isEndless ? "MENU" : "MAP"}
              </CandyButton>
            </div>
          </Panel>
        </Overlay>
      )}

      {/* versus: I'm out, rival still fighting */}
      {isVersus && s.phase === "lost" && !o.over && (
        <Overlay>
          <Panel className="w-full max-w-sm">
            <Ribbon tone="red">YOU'RE OUT!</Ribbon>
            <div className="mx-auto mt-1 h-24 w-20 anim-wobble">
              <ZombieSprite variant={1} />
            </div>
            <div className="mt-2 flex items-center justify-center gap-2 text-sm font-extrabold text-bone/85">
              <span>Your rival is still fighting</span>
              {[0, 1, 2].map((i) => (
                <span key={i} className="anim-dot h-2 w-2 rounded-full bg-toxic" style={{ animationDelay: `${i * 0.25}s` }} />
              ))}
            </div>
            <div className="mt-4 space-y-2">
              <VersusRow label="YOU" score={myFinal} hearts={0} done highlight={myFinal > o.score} />
              <VersusRow label="RIVAL" score={o.score} hearts={o.hearts} done={false} highlight={o.score >= myFinal} live />
            </div>
            <p className="mt-3 text-xs font-extrabold text-bone/60">The winner is decided when both players fall!</p>
            <CandyButton color="gray" size="sm" className="mt-4" onClick={quit}>
              FORFEIT & LEAVE
            </CandyButton>
          </Panel>
        </Overlay>
      )}

      {/* versus: both done → crown the winner */}
      {bothDone && (
        <Overlay>
          {iWon && !tie && <Confetti />}
          <Panel className="w-full max-w-sm">
            <Ribbon tone={tie ? "purple" : iWon ? "green" : "red"}>{tie ? "DEAD HEAT!" : iWon ? "VICTORY!" : "DEFEAT!"}</Ribbon>
            <div className="relative mx-auto mt-2 h-32 w-32">
              {!tie && iWon && (
                <>
                  <svg viewBox="0 0 100 100" className="anim-rays absolute inset-[-30%] opacity-60">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <path
                        key={i}
                        d="M50 50 L46 0 L54 0 Z"
                        fill="#ffe66d"
                        transform={`rotate(${i * 30} 50 50)`}
                        opacity={i % 2 ? 0.35 : 0.7}
                      />
                    ))}
                  </svg>
                  <div className="anim-trophy relative h-full w-full">
                    <TrophyIcon className="h-full w-full drop-shadow-[0_10px_16px_rgba(0,0,0,0.6)]" />
                  </div>
                </>
              )}
              {!tie && !iWon && (
                <div className="anim-wobble h-full w-full pt-2">
                  <ZombieSprite variant={3} />
                </div>
              )}
              {tie && <div className="flex h-full w-full items-center justify-center text-7xl">🤝</div>}
            </div>
            <div className="text-candy text-outline-sm mt-2 text-2xl text-bone">
              {tie ? "Perfectly matched!" : iWon ? "The trophy is yours!" : o.left ? "Rival fled, but you fell too!" : "Your rival out-smashed you!"}
            </div>
            <div className="mt-4 space-y-2">
              <VersusRow label="YOU" score={myFinal} hearts={0} done highlight={iWon && !tie} trophy={iWon && !tie} />
              <VersusRow label="RIVAL" score={theirFinal} hearts={0} done highlight={!iWon && !tie} trophy={!iWon && !tie} gone={o.left} />
            </div>
            <div className="mt-5 flex flex-col gap-3">
              {!o.left && (
                <CandyButton color="green" size="lg" onClick={requestRematch} disabled={myRematch.current}>
                  {myRematch.current ? (o.rematch ? "STARTING…" : "WAITING FOR RIVAL…") : "⚔ REMATCH"}
                </CandyButton>
              )}
              <CandyButton color="gray" onClick={quit}>
                LEAVE
              </CandyButton>
            </div>
          </Panel>
        </Overlay>
      )}
    </div>
  );
}

const CONFETTI_COLORS = ["#8ef43a", "#ff9f1c", "#e0354b", "#c58bff", "#8fd8ff", "#ffe66d"];

function Confetti() {
  const pieces = useRef(
    Array.from({ length: 48 }).map((_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 2.5,
      dur: 2.6 + Math.random() * 2,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      w: 7 + Math.random() * 7,
      h: 10 + Math.random() * 8,
    })),
  );
  return (
    <div className="pointer-events-none absolute inset-0 z-[510] overflow-hidden">
      {pieces.current.map((p, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            width: p.w,
            height: p.h,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
          }}
        />
      ))}
    </div>
  );
}

function VersusRow({
  label,
  score,
  hearts,
  done,
  highlight,
  live = false,
  trophy = false,
  gone = false,
}: {
  label: string;
  score: number;
  hearts: number;
  done: boolean;
  highlight: boolean;
  live?: boolean;
  trophy?: boolean;
  gone?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between rounded-2xl border-2 px-4 py-2",
        highlight ? "border-toxic/70 bg-toxic/10" : "border-white/10 bg-night/50",
      )}
    >
      <div className="flex items-center gap-2">
        {trophy && <TrophyIcon className="h-6 w-6" />}
        <span className={cn("text-candy text-lg", highlight ? "text-toxic" : "text-bone/80")}>{label}</span>
        {live && <span className="anim-dot h-2 w-2 rounded-full bg-toxic" />}
      </div>
      <div className="flex items-center gap-3">
        {gone ? (
          <span className="text-[10px] font-black text-blood">LEFT</span>
        ) : done ? (
          <span className="text-[10px] font-black text-bone/50">FINAL</span>
        ) : (
          <Hearts count={hearts} size="h-4 w-4" />
        )}
        <span className="text-candy text-xl text-bone">{score.toLocaleString()}</span>
      </div>
    </div>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-[500] flex items-center justify-center bg-night/75 p-4 backdrop-blur-[2px]">
      {children}
    </div>
  );
}

function ScoreLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-white/10 py-1.5 text-sm font-extrabold">
      <span className="text-bone/70">{label}</span>
      <span className="text-candy text-lg text-bone">{value}</span>
    </div>
  );
}

function TutorialCard({ children, label, sub, tone }: { children: React.ReactNode; label: string; sub: string; tone: "green" | "purple" | "red" | "orange" }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border-2 border-white/10 bg-night/50 p-2">
      <div className="h-20 w-16">{children}</div>
      <div
        className={cn(
          "text-candy mt-1 text-lg",
          tone === "green" && "text-toxic",
          tone === "purple" && "text-[#c58bff]",
          tone === "red" && "text-blood",
          tone === "orange" && "text-pumpkin",
        )}
      >
        {label}
      </div>
      <div className="text-[10px] font-extrabold leading-tight text-bone/70">{sub}</div>
    </div>
  );
}
