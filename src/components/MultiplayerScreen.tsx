import { useEffect, useRef, useState } from "react";
import { NetSession, normalizeCode } from "../game/net";
import { CandyButton, IconButton, Panel, Ribbon } from "./ui";
import { ZombieSprite, TankSprite } from "./Sprites";
import { sfx } from "../game/sound";
import menuBg from "../assets/menu-bg.jpg";

interface Props {
  onBack: () => void;
  onStart: (session: NetSession) => void;
}

type Stage = "choose" | "hosting" | "join" | "connecting" | "starting";

export default function MultiplayerScreen({ onBack, onStart }: Props) {
  const [stage, setStage] = useState<Stage>("choose");
  const [roomCode, setRoomCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const sessionRef = useRef<NetSession | null>(null);
  const startedRef = useRef(false);

  // destroy any dangling session when leaving the lobby without starting a match
  useEffect(() => {
    return () => {
      if (!startedRef.current) sessionRef.current?.destroy();
    };
  }, []);

  const launch = (session: NetSession) => {
    if (startedRef.current) return;
    startedRef.current = true;
    setStage("starting");
    sfx.win();
    // tiny beat so both players see "FOUND!" before the arena loads
    setTimeout(() => onStart(session), 900);
  };

  const hostRoom = () => {
    setError("");
    setStage("hosting");
    const session = new NetSession();
    sessionRef.current = session;
    session.setEvents({
      onConnected: () => {
        // give the guest's data channel a beat, then begin on both screens
        setTimeout(() => session.send({ t: "start" }), 300);
        launch(session);
      },
      onError: (msg) => {
        setError(msg);
        setStage("choose");
        session.destroy();
      },
    });
    session.host((code) => setRoomCode(code));
  };

  const joinRoom = () => {
    const code = normalizeCode(joinCode);
    if (code.length !== 4) {
      setError("Enter the 4-character room code.");
      return;
    }
    setError("");
    setStage("connecting");
    const session = new NetSession();
    sessionRef.current = session;
    session.setEvents({
      onConnected: () => {
        /* wait for host's start signal */
      },
      onMessage: (m) => {
        if (m.t === "start") launch(session);
      },
      onClosed: () => {
        if (!startedRef.current) {
          setError("Host closed the room.");
          setStage("join");
          session.destroy();
        }
      },
      onError: (msg) => {
        setError(msg);
        setStage("join");
        session.destroy();
      },
    });
    session.join(code);
  };

  const cancelToChoose = () => {
    sessionRef.current?.destroy();
    sessionRef.current = null;
    setRoomCode("");
    setStage("choose");
  };

  const copyCode = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: "Zombie Smasher 1v1", text: `Fight me in Zombie Smasher! Room code: ${roomCode}` });
        return;
      }
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center overflow-hidden">
      <img src={menuBg} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" draggable={false} />
      <div className="absolute inset-0 bg-gradient-to-b from-night/60 via-night/40 to-night/90" />
      <div className="fog pointer-events-none absolute inset-x-0 bottom-0 h-40" />

      {/* header */}
      <div className="relative z-10 flex w-full max-w-xl items-center justify-between px-4 pt-4">
        <IconButton color="gray" onClick={stage === "hosting" || stage === "connecting" ? cancelToChoose : onBack} aria-label="Back">
          ←
        </IconButton>
        <h2 className="text-candy text-outline-sm text-3xl text-pumpkin md:text-4xl">⚔ 1v1 VERSUS</h2>
        <div className="w-11" />
      </div>

      <div className="relative z-10 flex w-full max-w-sm flex-1 flex-col items-center justify-center gap-5 px-5">
        {stage === "choose" && (
          <Panel className="w-full">
            <Ribbon tone="purple">FIND A RIVAL</Ribbon>
            <div className="mx-auto mt-1 flex items-end justify-center gap-1">
              <div className="h-16 w-12 anim-bob">
                <ZombieSprite variant={0} />
              </div>
              <div className="text-candy pb-4 text-2xl text-blood">VS</div>
              <div className="h-16 w-12 anim-bob" style={{ animationDelay: "0.4s" }}>
                <ZombieSprite variant={2} />
              </div>
            </div>
            <p className="mt-2 text-sm font-extrabold text-bone/85">
              Both players battle the same endless horde. Highest score takes the trophy! 🏆
            </p>
            {error && <p className="mt-2 text-sm font-extrabold text-blood">{error}</p>}
            <div className="mt-4 flex flex-col gap-3">
              <CandyButton color="green" size="lg" onClick={hostRoom}>
                CREATE ROOM
              </CandyButton>
              <CandyButton color="blue" size="md" onClick={() => { setError(""); setStage("join"); }}>
                JOIN WITH CODE
              </CandyButton>
            </div>
          </Panel>
        )}

        {stage === "hosting" && (
          <Panel className="w-full">
            <Ribbon tone="green">ROOM OPEN</Ribbon>
            <p className="mt-1 text-sm font-extrabold text-bone/85">Share this code with your rival:</p>
            <div className="mx-auto mt-3 flex items-center justify-center gap-2">
              {(roomCode || "····").split("").map((ch, i) => (
                <span
                  key={i}
                  className="text-candy flex h-16 w-12 items-center justify-center rounded-2xl border-4 border-toxic/60 bg-night/80 text-4xl text-toxic shadow-[0_6px_0_#246108]"
                >
                  {ch}
                </span>
              ))}
            </div>
            <CandyButton color="orange" size="sm" className="mt-4" onClick={copyCode} disabled={!roomCode}>
              {copied ? "✓ COPIED!" : "📋 COPY / SHARE"}
            </CandyButton>
            <div className="mt-4 flex items-center justify-center gap-2 text-sm font-extrabold text-bone/80">
              <span>Waiting for rival</span>
              {[0, 1, 2].map((i) => (
                <span key={i} className="anim-dot h-2 w-2 rounded-full bg-toxic" style={{ animationDelay: `${i * 0.25}s` }} />
              ))}
            </div>
            <div className="mx-auto mt-2 h-16 w-14 anim-bob">
              <TankSprite />
            </div>
            <CandyButton color="gray" size="sm" className="mt-3" onClick={cancelToChoose}>
              CANCEL
            </CandyButton>
          </Panel>
        )}

        {stage === "join" && (
          <Panel className="w-full">
            <Ribbon tone="purple">JOIN ROOM</Ribbon>
            <p className="mt-1 text-sm font-extrabold text-bone/85">Type the 4-character code from your rival:</p>
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(normalizeCode(e.target.value))}
              onKeyDown={(e) => e.key === "Enter" && joinRoom()}
              maxLength={4}
              autoFocus
              placeholder="ABCD"
              className="text-candy mx-auto mt-3 block w-48 rounded-2xl border-4 border-grape bg-night/80 py-3 text-center text-4xl tracking-[0.35em] text-toxic placeholder-bone/20 outline-none focus:border-toxic"
            />
            {error && <p className="mt-2 text-sm font-extrabold text-blood">{error}</p>}
            <div className="mt-4 flex flex-col gap-3">
              <CandyButton color="green" size="lg" onClick={joinRoom} disabled={joinCode.length !== 4}>
                FIGHT! ⚔
              </CandyButton>
              <CandyButton color="gray" size="sm" onClick={() => setStage("choose")}>
                BACK
              </CandyButton>
            </div>
          </Panel>
        )}

        {stage === "connecting" && (
          <Panel className="w-full">
            <Ribbon tone="purple">CONNECTING</Ribbon>
            <div className="mx-auto mt-2 h-20 w-16 anim-bob">
              <ZombieSprite variant={1} />
            </div>
            <div className="mt-2 flex items-center justify-center gap-2 text-sm font-extrabold text-bone/80">
              <span>Shambling into room {normalizeCode(joinCode)}</span>
              {[0, 1, 2].map((i) => (
                <span key={i} className="anim-dot h-2 w-2 rounded-full bg-toxic" style={{ animationDelay: `${i * 0.25}s` }} />
              ))}
            </div>
            <CandyButton color="gray" size="sm" className="mt-4" onClick={cancelToChoose}>
              CANCEL
            </CandyButton>
          </Panel>
        )}

        {stage === "starting" && (
          <Panel className="w-full">
            <Ribbon tone="green">RIVAL FOUND!</Ribbon>
            <div className="mx-auto mt-1 flex items-end justify-center gap-2">
              <div className="h-20 w-16 anim-bob">
                <ZombieSprite variant={0} />
              </div>
              <div className="text-candy pb-6 text-3xl text-blood">VS</div>
              <div className="h-20 w-16 anim-bob" style={{ animationDelay: "0.3s" }}>
                <ZombieSprite variant={2} />
              </div>
            </div>
            <div className="text-candy anim-pop mt-2 text-3xl text-toxic">GET READY!</div>
          </Panel>
        )}
      </div>
    </div>
  );
}
