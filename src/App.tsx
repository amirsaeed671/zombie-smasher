import { useCallback, useEffect, useRef, useState } from "react";
import MenuScreen from "./components/MenuScreen";
import LevelSelect from "./components/LevelSelect";
import GameScreen from "./components/GameScreen";
import MultiplayerScreen from "./components/MultiplayerScreen";
import { loadProgress, saveProgress } from "./game/storage";
import { setMuted, unlockAudio } from "./game/sound";
import { LEVELS } from "./game/config";
import type { NetSession } from "./game/net";
import type { GameMode, Progress } from "./game/types";

type Screen = { name: "menu" } | { name: "map" } | { name: "multiplayer" } | { name: "game"; mode: GameMode };

export default function App() {
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [screen, setScreen] = useState<Screen>({ name: "menu" });
  const sessionRef = useRef<NetSession | null>(null);

  useEffect(() => {
    saveProgress(progress);
    setMuted(progress.muted);
  }, [progress]);

  // unlock audio on first user gesture
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  const toggleMute = useCallback(() => setProgress((p) => ({ ...p, muted: !p.muted })), []);

  const handleLevelComplete = useCallback((level: number, stars: number, score: number) => {
    setProgress((p) => ({
      ...p,
      unlocked: Math.max(p.unlocked, Math.min(level + 1, LEVELS.length)),
      stars: { ...p.stars, [level]: Math.max(p.stars[level] ?? 0, stars) },
      bestScores: { ...p.bestScores, [level]: Math.max(p.bestScores[level] ?? 0, score) },
    }));
  }, []);

  // called on every cleared wave, on defeat and on quit → high score always lands in localStorage
  const handleEndlessEnd = useCallback((completedWaves: number, score: number) => {
    setProgress((p) => ({
      ...p,
      endlessBestWave: Math.max(p.endlessBestWave, completedWaves),
      endlessBestScore: Math.max(p.endlessBestScore, score),
    }));
  }, []);

  const startLevel = useCallback((level: number) => setScreen({ name: "game", mode: { type: "level", level } }), []);
  const startEndless = useCallback(() => setScreen({ name: "game", mode: { type: "endless" } }), []);

  const startVersus = useCallback((session: NetSession) => {
    sessionRef.current = session;
    setScreen({ name: "game", mode: { type: "versus" } });
  }, []);

  const exitGame = useCallback((mode: GameMode) => {
    if (mode.type === "versus") {
      sessionRef.current?.destroy();
      sessionRef.current = null;
      setScreen({ name: "menu" });
    } else {
      setScreen(mode.type === "level" ? { name: "map" } : { name: "menu" });
    }
  }, []);

  return (
    <div className="h-dvh w-full overflow-hidden bg-night font-body">
      {screen.name === "menu" && (
        <MenuScreen
          progress={progress}
          onPlay={() => setScreen({ name: "map" })}
          onEndless={startEndless}
          onVersus={() => setScreen({ name: "multiplayer" })}
          onToggleMute={toggleMute}
        />
      )}
      {screen.name === "map" && (
        <LevelSelect progress={progress} onBack={() => setScreen({ name: "menu" })} onSelect={startLevel} onEndless={startEndless} />
      )}
      {screen.name === "multiplayer" && <MultiplayerScreen onBack={() => setScreen({ name: "menu" })} onStart={startVersus} />}
      {screen.name === "game" && (
        <GameScreen
          key={screen.mode.type === "level" ? `level-${screen.mode.level}` : screen.mode.type}
          mode={screen.mode}
          progress={progress}
          session={screen.mode.type === "versus" ? sessionRef.current : null}
          onExit={() => exitGame(screen.mode)}
          onLevelComplete={handleLevelComplete}
          onEndlessEnd={handleEndlessEnd}
          onNextLevel={startLevel}
          onToggleMute={toggleMute}
        />
      )}
    </div>
  );
}
