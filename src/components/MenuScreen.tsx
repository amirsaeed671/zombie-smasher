import { useState } from "react";
import { CandyButton, IconButton, InstallHint, useFullscreen } from "./ui";
import { ZombieSprite, TankSprite, HumanSprite, RunnerSprite } from "./Sprites";
import type { Progress } from "../game/types";
import { sfx } from "../game/sound";
import { cn } from "../utils/cn";
import menuBg from "../assets/menu-bg.jpg";

const BUG_REPORT_URL = "mailto:amirali671@proton.me?subject=Bug%20report%20-%20zombie%20smasher";
const PORTFOLIO_URL = "https://amir-ali.me";

interface Props {
  progress: Progress;
  onPlay: () => void;
  onEndless: () => void;
  onVersus: () => void;
  onToggleMute: () => void;
}

export default function MenuScreen({ progress, onPlay, onEndless, onVersus, onToggleMute }: Props) {
  const totalStars = Object.values(progress.stars).reduce((a, b) => a + b, 0);
  const { isFullscreen, toggleFullscreen, canFullscreen, needsInstall } = useFullscreen();
  const [installHint, setInstallHint] = useState(false);
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden">
      <img src={menuBg} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
      <div className="absolute inset-0 bg-gradient-to-b from-night/30 via-transparent to-night/90" />
      <div className="fog pointer-events-none absolute inset-x-0 bottom-0 h-40" />

      {/* top bar */}
      <div className="relative z-10 flex w-full max-w-xl items-center justify-between px-4 pt-4">
        <div className="hud-pill flex items-center gap-2 px-4 py-1.5 text-sm font-extrabold">
          <span className="text-pumpkin">★</span> {totalStars} / 36
        </div>
        <div className="flex items-center gap-2">
          {(canFullscreen || needsInstall) && (
            <IconButton color="blue" onClick={canFullscreen ? toggleFullscreen : () => setInstallHint(true)} aria-label="Toggle fullscreen">
              {isFullscreen ? "⤡" : "⛶"}
            </IconButton>
          )}
          <IconButton color="purple" onClick={onToggleMute} aria-label="Toggle sound">
            {progress.muted ? "🔇" : "🔊"}
          </IconButton>
        </div>
      </div>

      {/* title */}
      <div className="relative z-10 flex flex-col items-center px-4 text-center">
        <div className="anim-wobble">
          <h1 className="text-candy text-outline text-[3.4rem] leading-[0.9] text-toxic sm:text-7xl md:text-8xl">
            ZOMBIE
          </h1>
          <h1 className="text-candy text-outline -mt-1 text-[3.4rem] leading-[0.9] text-pumpkin sm:text-7xl md:text-8xl">
            SMASHER
          </h1>
        </div>
        <p className="mt-3 max-w-xs text-base font-extrabold text-bone/90 drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)] md:text-lg">
          Tap the undead before they reach your fence. Spare the humans!
        </p>

        {/* character parade */}
        <div className="mt-5 flex items-end gap-2">
          <div className="anim-bob h-20 w-16" style={{ animationDelay: "0s" }}>
            <ZombieSprite variant={0} />
          </div>
          <div className="anim-bob h-28 w-24" style={{ animationDelay: "0.3s" }}>
            <TankSprite />
          </div>
          <div className="anim-bob h-20 w-16" style={{ animationDelay: "0.6s" }}>
            <RunnerSprite />
          </div>
          <div className="anim-bob h-20 w-16" style={{ animationDelay: "0.9s" }}>
            <HumanSprite variant={1} />
          </div>
          <div className="anim-bob h-20 w-16" style={{ animationDelay: "1.2s" }}>
            <ZombieSprite variant={2} />
          </div>
        </div>
      </div>

      {/* buttons: fullscreen raises them above the browser's exit-fullscreen notice */}
      <div className={cn("relative z-10 flex w-full max-w-sm flex-col items-center gap-4 px-6", isFullscreen ? "pb-24" : "pb-14")}>
        <CandyButton color="green" size="lg" className="anim-glow w-full" onClick={onPlay}>
          ▶ PLAY
        </CandyButton>
        <CandyButton color="purple" size="md" className="w-full" onClick={onEndless}>
          ∞ ENDLESS MODE
        </CandyButton>
        <CandyButton color="blue" size="md" className="w-full" onClick={onVersus}>
          ⚔ 1v1 VERSUS
        </CandyButton>
        {progress.endlessBestWave > 0 && (
          <div className="hud-pill px-4 py-1 text-xs font-extrabold text-bone/90">
            Endless best: Wave {progress.endlessBestWave} · {progress.endlessBestScore.toLocaleString()} pts
          </div>
        )}
      </div>

      {installHint && <InstallHint onClose={() => setInstallHint(false)} />}

      {/* footer links */}
      <a
        href={BUG_REPORT_URL}
        onClick={() => sfx.click()}
        className="hud-pill absolute bottom-2 left-3 z-10 px-3 py-0.5 text-xs font-extrabold text-bone/90"
      >
        🐞 Report a bug
      </a>
      <a
        href={PORTFOLIO_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => sfx.click()}
        aria-label="Visit Amir Ali's portfolio"
        className="brand-link absolute bottom-2 right-3 z-10 flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-extrabold text-bone"
      >
        🧠 Meet the brains: <span className="text-pumpkin">Amir Ali</span>
        <span className="brand-arrow">→</span>
      </a>
    </div>
  );
}
