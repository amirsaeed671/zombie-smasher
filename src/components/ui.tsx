import { useCallback, useEffect, useState, type ReactNode, type ButtonHTMLAttributes } from "react";
import { cn } from "../utils/cn";
import { HeartIcon, StarIcon } from "./Sprites";
import { sfx } from "../game/sound";

type Color = "green" | "purple" | "orange" | "red" | "blue" | "gray";

interface CandyButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  color?: Color;
  size?: "sm" | "md" | "lg";
  children: ReactNode;
}

export function CandyButton({ color = "green", size = "md", className, children, onClick, ...rest }: CandyButtonProps) {
  return (
    <button
      {...rest}
      onClick={(e) => {
        sfx.click();
        onClick?.(e);
      }}
      className={cn(
        "btn-candy",
        `btn-${color}`,
        size === "sm" && "px-4 py-1.5 text-base",
        size === "md" && "px-7 py-3 text-xl",
        size === "lg" && "px-10 py-4 text-2xl md:text-3xl",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function IconButton({ className, children, color = "purple", onClick, ...rest }: CandyButtonProps) {
  return (
    <button
      {...rest}
      onClick={(e) => {
        sfx.click();
        onClick?.(e);
      }}
      className={cn("btn-candy flex h-11 w-11 items-center justify-center text-xl md:h-12 md:w-12", `btn-${color}`, className)}
    >
      {children}
    </button>
  );
}

const isInstalled = () =>
  typeof window !== "undefined" &&
  !document.fullscreenElement &&
  (window.matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true);

/** Fullscreen toggle backed by the Fullscreen API, which iPhones don't provide. */
export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(
    typeof document !== "undefined" && !!document.fullscreenElement,
  );
  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
    }
  }, []);
  const canFullscreen = typeof document !== "undefined" && !!document.documentElement.requestFullscreen && !isInstalled();
  const needsInstall = !canFullscreen && !isInstalled();
  return { isFullscreen, toggleFullscreen, canFullscreen, needsInstall };
}

/** iPhone browsers can't go fullscreen, but the installed app runs without browser bars. */
export function InstallHint({ onClose }: { onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-night/80 px-6" onClick={onClose}>
      <Panel className="w-full max-w-xs">
        <Ribbon tone="purple">FULLSCREEN</Ribbon>
        <p className="text-sm font-extrabold text-bone/90">iPhone browsers don't let games go fullscreen. Install the game instead:</p>
        <ol className="mt-3 space-y-1 text-left text-sm font-extrabold text-bone">
          <li>1. Tap the Share button</li>
          <li>2. Tap "Add to Home Screen"</li>
          <li>3. Open Zombie Smasher from your home screen</li>
        </ol>
        <CandyButton color="green" size="sm" className="mt-4" onClick={onClose}>
          GOT IT
        </CandyButton>
      </Panel>
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("panel-candy anim-pop relative px-5 pb-6 pt-10 text-center md:px-8", className)}>{children}</div>;
}

export function Ribbon({ children, tone = "green" }: { children: ReactNode; tone?: "green" | "red" | "purple" }) {
  return (
    <div
      className={cn(
        "ribbon text-candy absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-7 py-2 text-xl text-white md:text-2xl",
        tone === "red" && "ribbon-red",
        tone === "purple" && "ribbon-purple",
      )}
    >
      {children}
    </div>
  );
}

export function Hearts({ count, max = 3, lostAt, size = "h-7 w-7 md:h-8 md:w-8" }: { count: number; max?: number; lostAt?: number; size?: string }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <span key={`${i}-${lostAt ?? 0}`} className={cn("inline-block", i === count && lostAt ? "anim-heart-lost" : "")}>
          <HeartIcon filled={i < count} className={size} />
        </span>
      ))}
    </div>
  );
}

export function Stars({ count, size = "h-8 w-8", animate = false }: { count: number; size?: string; animate?: boolean }) {
  return (
    <div className="flex items-end justify-center gap-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={cn("inline-block", i === 1 && "-translate-y-2", animate && "anim-star")}
          style={animate ? { animationDelay: `${0.3 + i * 0.25}s` } : undefined}
        >
          <StarIcon filled={i < count} className={cn(size, i === 1 && "scale-125")} />
        </span>
      ))}
    </div>
  );
}
