import { useEffect, useRef } from "react";
import { LEVELS } from "../game/config";
import type { Progress } from "../game/types";
import { IconButton, Stars } from "./ui";
import { ZombieSprite, TankSprite } from "./Sprites";
import { cn } from "../utils/cn";
import { sfx } from "../game/sound";
import graveyardBg from "../assets/graveyard-bg.jpg";

interface Props {
  progress: Progress;
  onBack: () => void;
  onSelect: (level: number) => void;
  onEndless: () => void;
}

const ROW_H = 120;

export default function LevelSelect({ progress, onBack, onSelect, onEndless }: Props) {
  const n = LEVELS.length;
  const currentRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior });
  }, []);

  // Level 1 at bottom, like a classic saga map
  const nodes = LEVELS.map((lvl, i) => {
    const x = 50 + 30 * Math.sin(i * 1.25 + 0.6);
    const y = ((n - 1 - i + 0.5) / n) * 100;
    return { lvl, x, y };
  });
  const pathD = nodes
    .slice()
    .reverse()
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");

  const totalStars = Object.values(progress.stars).reduce((a, b) => a + b, 0);

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden">
      <img src={graveyardBg} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" draggable={false} />
      <div className="absolute inset-0 bg-gradient-to-b from-night/70 via-night/40 to-night/80" />

      {/* header */}
      <div className="relative z-20 flex w-full items-center justify-between px-4 pt-4">
        <IconButton color="gray" onClick={onBack} aria-label="Back">
          ←
        </IconButton>
        <h2 className="text-candy text-outline-sm text-3xl text-toxic md:text-4xl">LEVEL MAP</h2>
        <div className="hud-pill flex items-center gap-1 px-3 py-1.5 text-sm font-extrabold">
          <span className="text-pumpkin">★</span> {totalStars}
        </div>
      </div>

      {/* scrollable map */}
      <div className="scrollbar-hide relative z-10 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-md px-4 py-6">
          {/* Endless card at the top of the map */}
          <button
            onClick={() => {
              sfx.click();
              onEndless();
            }}
            className="panel-candy group relative mb-6 flex w-full items-center gap-4 overflow-hidden !rounded-3xl px-4 py-4 text-left transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <div className="h-20 w-16 shrink-0 anim-bob">
              <TankSprite />
            </div>
            <div className="flex-1">
              <div className="text-candy text-outline-sm text-2xl text-pumpkin">∞ ENDLESS MODE</div>
              <div className="text-xs font-extrabold text-bone/80">Infinite waves. Gets harder every wave.</div>
              <div className="mt-1 text-xs font-extrabold text-toxic">
                Best: Wave {progress.endlessBestWave} · {progress.endlessBestScore.toLocaleString()} pts
              </div>
            </div>
            <div className="btn-candy btn-orange px-4 py-2 text-lg">GO</div>
          </button>

          <div className="relative w-full" style={{ height: n * ROW_H }}>
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <path d={pathD} fill="none" stroke="#1b0f2b" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              <path d={pathD} fill="none" stroke="#7a4a2a" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              <path d={pathD} fill="none" stroke="#c9a06a" strokeWidth="3" strokeDasharray="8 10" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>

            {nodes.map(({ lvl, x, y }) => {
              const unlocked = lvl.id <= progress.unlocked;
              const isCurrent = lvl.id === progress.unlocked;
              const stars = progress.stars[lvl.id] ?? 0;
              return (
                <button
                  key={lvl.id}
                  ref={isCurrent ? currentRef : undefined}
                  disabled={!unlocked}
                  onClick={() => {
                    sfx.click();
                    onSelect(lvl.id);
                  }}
                  className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                  style={{ left: `${x}%`, top: `${y}%` }}
                >
                  {isCurrent && (
                    <div className="absolute -top-16 h-16 w-12 anim-bob">
                      <ZombieSprite variant={lvl.id % 4} />
                    </div>
                  )}
                  <div
                    className={cn(
                      "btn-candy flex h-16 w-16 items-center justify-center text-3xl md:h-[4.5rem] md:w-[4.5rem]",
                      unlocked ? (stars === 3 ? "btn-orange" : "btn-green") : "btn-gray",
                      isCurrent && "anim-glow",
                    )}
                  >
                    {unlocked ? lvl.id : "🔒"}
                  </div>
                  <div className="-mt-2">
                    <Stars count={stars} size="h-5 w-5" />
                  </div>
                  <div className="hud-pill mt-0.5 max-w-[9rem] truncate px-2 py-0.5 text-[10px] font-extrabold text-bone/90">
                    {lvl.name} · {lvl.waves} waves
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
