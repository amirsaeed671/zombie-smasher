/* Cartoon SVG sprites. Front-facing, running toward the player.
   Limb groups carry CSS classes (.limb .leg-a/.leg-b/.arm-a/...) that are
   animated with a per-entity --step duration, so legs actually swing. */

const ZOMBIE_SHIRTS = ["#5b3a8a", "#7a3b2e", "#2f5d7c", "#4d6b2a"];
const ZOMBIE_PANTS = ["#3a2a55", "#4a2a20", "#22404f", "#36491f"];
const HUMAN_SHIRTS = ["#3ba7f0", "#f05a8e", "#ffd166", "#f28c28"];
const HUMAN_HAIR = ["#3b2314", "#f0c75e", "#a3461b", "#1d1d1d"];
const HUMAN_SKIN = ["#f5c9a0", "#d9a06c", "#f7dcc2", "#a9713f"];

export function ZombieSprite({ variant = 0 }: { variant?: number }) {
  const shirt = ZOMBIE_SHIRTS[variant % ZOMBIE_SHIRTS.length];
  const pants = ZOMBIE_PANTS[variant % ZOMBIE_PANTS.length];
  return (
    <svg viewBox="0 0 80 110" className="h-full w-full overflow-visible drop-shadow-[0_6px_4px_rgba(0,0,0,0.5)]">
      {/* legs (swing in counter-phase) */}
      <g className="limb leg-a">
        <rect x="26" y="76" width="11" height="24" rx="4.5" fill={pants} stroke="#1c0f2e" strokeWidth="2.5" />
        <ellipse cx="31.5" cy="101" rx="8" ry="4" fill="#2a1a3a" stroke="#1c0f2e" strokeWidth="2" />
      </g>
      <g className="limb leg-b">
        <rect x="43" y="76" width="11" height="24" rx="4.5" fill={pants} stroke="#1c0f2e" strokeWidth="2.5" />
        <ellipse cx="48.5" cy="101" rx="8" ry="4" fill="#2a1a3a" stroke="#1c0f2e" strokeWidth="2" />
      </g>
      {/* arms (outstretched, pumping) */}
      <g className="limb arm-a" style={{ transformOrigin: "32px 55px", transformBox: "view-box" }}>
        <rect x="2" y="50" width="30" height="11" rx="5" fill="#7ccf5a" stroke="#2f6b2b" strokeWidth="3" />
        <circle cx="5" cy="55" r="6.5" fill="#8fe06b" stroke="#2f6b2b" strokeWidth="3" />
      </g>
      <g className="limb arm-b" style={{ transformOrigin: "48px 55px", transformBox: "view-box" }}>
        <rect x="48" y="50" width="30" height="11" rx="5" fill="#7ccf5a" stroke="#2f6b2b" strokeWidth="3" />
        <circle cx="75" cy="55" r="6.5" fill="#8fe06b" stroke="#2f6b2b" strokeWidth="3" />
      </g>
      {/* body */}
      <path d="M23 50 h34 l-2 32 h-30 z" fill={shirt} stroke="#1c0f2e" strokeWidth="3" strokeLinejoin="round" />
      <path d="M27 82 l3 -10 l4 7 l4 -9 l4 9 l3 -6 l2 9 z" fill="#1c0f2e" opacity="0.5" />
      <path d="M44 56 l6 9 l-8 2 z" fill="#7ccf5a" />
      <path d="M27 56 l5 14" stroke="#1c0f2e" strokeWidth="2" opacity="0.6" />
      {/* neck */}
      <rect x="33" y="42" width="14" height="12" fill="#6cbf4c" />
      {/* head */}
      <circle cx="40" cy="28" r="22" fill="#7ccf5a" stroke="#2f6b2b" strokeWidth="3" />
      <path d="M22 20 q6 -8 10 -4 q4 -10 10 -6 q6 -8 10 -2 q6 -4 8 4" fill="none" stroke="#2f6b2b" strokeWidth="3" strokeLinecap="round" />
      <path d="M26 14 l10 -4 M28 10 l2 4 M32 9 l2 4" stroke="#2f6b2b" strokeWidth="2" strokeLinecap="round" />
      <circle cx="31" cy="28" r="7" fill="#fff" stroke="#2f6b2b" strokeWidth="2" />
      <circle cx="32" cy="29" r="3" fill="#1c0f2e" />
      <circle cx="51" cy="27" r="4.5" fill="#ffe66d" stroke="#2f6b2b" strokeWidth="2" />
      <circle cx="51.5" cy="27.5" r="2" fill="#e0354b" />
      <path d="M30 40 q10 6 20 -1" fill="none" stroke="#1c0f2e" strokeWidth="3" strokeLinecap="round" />
      <path d="M34 40 v4 M38 42 v4 M43 42 v3" stroke="#1c0f2e" strokeWidth="2" strokeLinecap="round" />
      <path d="M33 39 l2 3 l2 -3 M44 40 l2 3 l2 -3" fill="#fff" stroke="#2f6b2b" strokeWidth="1" />
    </svg>
  );
}

export function RunnerSprite() {
  return (
    <svg viewBox="0 0 80 110" className="h-full w-full overflow-visible drop-shadow-[0_6px_4px_rgba(0,0,0,0.5)]">
      {/* speed lines */}
      <g stroke="#b6ff5c" strokeWidth="3" strokeLinecap="round" opacity="0.5">
        <path d="M14 30 q-10 4 -12 14" fill="none" />
        <path d="M68 26 q10 6 10 16" fill="none" />
        <path d="M10 56 h-8 M78 54 h-8" />
      </g>
      {/* legs — big sprint swing */}
      <g className="limb leg-run-a">
        <rect x="27" y="74" width="10" height="26" rx="4.5" fill="#5a3a1f" stroke="#1c0f2e" strokeWidth="2.5" />
        <ellipse cx="32" cy="101" rx="7.5" ry="4" fill="#2a1a3a" stroke="#1c0f2e" strokeWidth="2" />
      </g>
      <g className="limb leg-run-b">
        <rect x="44" y="74" width="10" height="26" rx="4.5" fill="#5a3a1f" stroke="#1c0f2e" strokeWidth="2.5" />
        <ellipse cx="49" cy="101" rx="7.5" ry="4" fill="#2a1a3a" stroke="#1c0f2e" strokeWidth="2" />
      </g>
      {/* arms pumping like a sprinter */}
      <g className="limb arm-a" style={{ transformOrigin: "33px 54px", transformBox: "view-box" }}>
        <path d="M31 52 l-18 14" stroke="#b6ff5c" strokeWidth="8" strokeLinecap="round" />
        <path d="M31 52 l-18 14" stroke="#4a8a1a" strokeWidth="10" strokeLinecap="round" opacity="0.25" />
        <circle cx="12" cy="67" r="6" fill="#c4ff78" stroke="#4a8a1a" strokeWidth="2.5" />
      </g>
      <g className="limb arm-b" style={{ transformOrigin: "47px 54px", transformBox: "view-box" }}>
        <path d="M49 52 l18 14" stroke="#b6ff5c" strokeWidth="8" strokeLinecap="round" />
        <circle cx="68" cy="67" r="6" fill="#c4ff78" stroke="#4a8a1a" strokeWidth="2.5" />
      </g>
      {/* skinny torn body */}
      <path d="M26 50 h28 l-3 30 h-22 z" fill="#c9453a" stroke="#1c0f2e" strokeWidth="3" strokeLinejoin="round" />
      <path d="M28 80 l3 -8 l4 6 l4 -8 l4 8 l3 -5 l1 7 z" fill="#1c0f2e" opacity="0.5" />
      <path d="M30 54 l4 10 M48 56 l-4 9" stroke="#1c0f2e" strokeWidth="2" opacity="0.5" />
      {/* neck */}
      <rect x="34" y="42" width="12" height="11" fill="#a8e85c" />
      {/* head — hungry and leaning in */}
      <circle cx="40" cy="27" r="20" fill="#b6ff5c" stroke="#4a8a1a" strokeWidth="3" />
      <path d="M24 18 q5 -8 10 -3 q4 -9 10 -5 q6 -7 9 -1 q5 -3 7 4" fill="none" stroke="#4a8a1a" strokeWidth="3" strokeLinecap="round" />
      {/* crazy wide eyes */}
      <circle cx="32" cy="25" r="6.5" fill="#fff" stroke="#4a8a1a" strokeWidth="2" />
      <circle cx="33" cy="26" r="2.2" fill="#e0354b" />
      <circle cx="49" cy="24" r="6.5" fill="#fff" stroke="#4a8a1a" strokeWidth="2" />
      <circle cx="50" cy="25" r="2.2" fill="#e0354b" />
      {/* huge screaming mouth */}
      <path d="M29 36 q11 12 22 -1 q-4 10 -11 10 q-7 0 -11 -9 z" fill="#1c0f2e" />
      <path d="M31 38 l2.5 4 l2.5 -4 M45 38 l2.5 4 l2.5 -4" fill="#fff" stroke="#4a8a1a" strokeWidth="1" />
      <ellipse cx="40" cy="43" rx="3.5" ry="1.8" fill="#e0354b" />
    </svg>
  );
}

export function TankSprite({ damaged = false }: { damaged?: boolean }) {
  return (
    <svg viewBox="0 0 100 130" className="h-full w-full overflow-visible drop-shadow-[0_8px_6px_rgba(0,0,0,0.55)]">
      {/* heavy legs */}
      <g className="limb leg-a">
        <rect x="28" y="106" width="16" height="19" rx="6" fill="#3b2d56" stroke="#1c0f2e" strokeWidth="3" />
        <ellipse cx="36" cy="126" rx="11" ry="4.5" fill="#2a1a3a" stroke="#1c0f2e" strokeWidth="2" />
      </g>
      <g className="limb leg-b">
        <rect x="56" y="106" width="16" height="19" rx="6" fill="#3b2d56" stroke="#1c0f2e" strokeWidth="3" />
        <ellipse cx="64" cy="126" rx="11" ry="4.5" fill="#2a1a3a" stroke="#1c0f2e" strokeWidth="2" />
      </g>
      {/* arms */}
      <g className="limb arm-a" style={{ transformOrigin: "30px 68px", transformBox: "view-box" }}>
        <rect x="0" y="60" width="36" height="16" rx="7" fill="#8a9a7b" stroke="#3f4a3a" strokeWidth="3.5" />
        <circle cx="6" cy="68" r="9" fill="#9bab8c" stroke="#3f4a3a" strokeWidth="3.5" />
      </g>
      <g className="limb arm-b" style={{ transformOrigin: "70px 68px", transformBox: "view-box" }}>
        <rect x="64" y="60" width="36" height="16" rx="7" fill="#8a9a7b" stroke="#3f4a3a" strokeWidth="3.5" />
        <circle cx="94" cy="68" r="9" fill="#9bab8c" stroke="#3f4a3a" strokeWidth="3.5" />
      </g>
      {/* body */}
      <path d="M22 58 h56 l2 52 h-60 z" fill="#4b3a6e" stroke="#1c0f2e" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M22 58 h56 l-6 14 h-44 z" fill="#5c4a82" />
      <path d="M22 82 h56 l1 8 h-58 z" fill="#f1e8d3" stroke="#1c0f2e" strokeWidth="2" />
      <path d="M24 90 l54 -6 l0 8 l-54 6z" fill="#f1e8d3" stroke="#1c0f2e" strokeWidth="2" opacity="0.9" />
      <circle cx="40" cy="68" r="3" fill="#1c0f2e" />
      <circle cx="60" cy="68" r="3" fill="#1c0f2e" />
      {/* neck */}
      <rect x="38" y="48" width="24" height="14" fill="#7a8a6b" />
      {/* head */}
      <rect x="20" y="16" width="60" height="44" rx="18" fill="#8a9a7b" stroke="#3f4a3a" strokeWidth="3.5" />
      {!damaged ? (
        <g>
          <path d="M18 28 q32 -34 64 0 z" fill="#5f7a3a" stroke="#2d3f1a" strokeWidth="3" />
          <rect x="16" y="26" width="68" height="8" rx="4" fill="#4b6230" stroke="#2d3f1a" strokeWidth="2.5" />
        </g>
      ) : (
        <g>
          <path d="M22 26 q6 -12 20 -14 l6 8 l-4 6 z" fill="#5f7a3a" stroke="#2d3f1a" strokeWidth="3" />
          <path d="M44 12 l14 10 l-6 -14 z" fill="#5f7a3a" opacity="0.6" />
          <path d="M44 20 q10 -14 26 -2 q-2 6 -8 6 q-6 4 -18 -4 z" fill="#f28ca8" stroke="#b03a62" strokeWidth="2" />
          <path d="M50 16 q4 2 6 0 M56 14 q4 4 8 1" stroke="#b03a62" strokeWidth="1.5" fill="none" />
        </g>
      )}
      {!damaged ? (
        <g>
          <rect x="28" y="34" width="14" height="10" rx="3" fill="#ffe66d" stroke="#3f4a3a" strokeWidth="2" />
          <rect x="33" y="36" width="5" height="6" rx="1" fill="#1c0f2e" />
          <rect x="56" y="34" width="14" height="10" rx="3" fill="#ffe66d" stroke="#3f4a3a" strokeWidth="2" />
          <rect x="61" y="36" width="5" height="6" rx="1" fill="#1c0f2e" />
          <path d="M26 32 l16 2 M74 32 l-16 2" stroke="#3f4a3a" strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : (
        <g stroke="#1c0f2e" strokeWidth="3" strokeLinecap="round">
          <path d="M30 34 l10 10 M40 34 l-10 10" />
          <circle cx="63" cy="39" r="6" fill="#fff" strokeWidth="2" />
          <path d="M60 39 a3 3 0 1 1 3 3" fill="none" strokeWidth="2" />
        </g>
      )}
      <path d="M24 48 l12 0 M28 45 v6 M32 45 v6" stroke="#3f4a3a" strokeWidth="2" strokeLinecap="round" />
      <path d="M36 52 q14 8 28 0" fill="#1c0f2e" />
      <path d="M40 52 l3 5 l3 -5 M52 52 l3 5 l3 -5" fill="#fff" stroke="#3f4a3a" strokeWidth="1" />
      {damaged && <path d="M26 40 l-6 14 M72 44 l6 12" stroke="#6fd622" strokeWidth="3" strokeLinecap="round" />}
    </svg>
  );
}

export function HumanSprite({ variant = 0 }: { variant?: number }) {
  const shirt = HUMAN_SHIRTS[variant % HUMAN_SHIRTS.length];
  const hair = HUMAN_HAIR[variant % HUMAN_HAIR.length];
  const skin = HUMAN_SKIN[variant % HUMAN_SKIN.length];
  return (
    <svg viewBox="0 0 80 110" className="h-full w-full overflow-visible drop-shadow-[0_6px_4px_rgba(0,0,0,0.5)]">
      {/* sprinting legs */}
      <g className="limb leg-run-a">
        <rect x="26" y="76" width="11" height="24" rx="4.5" fill="#2b3a67" stroke="#1c0f2e" strokeWidth="2.5" />
        <ellipse cx="31.5" cy="101" rx="8" ry="4" fill="#fff" stroke="#1c0f2e" strokeWidth="2" />
      </g>
      <g className="limb leg-run-b">
        <rect x="43" y="76" width="11" height="24" rx="4.5" fill="#2b3a67" stroke="#1c0f2e" strokeWidth="2.5" />
        <ellipse cx="48.5" cy="101" rx="8" ry="4" fill="#fff" stroke="#1c0f2e" strokeWidth="2" />
      </g>
      {/* flailing raised arms */}
      <g className="limb arm-flail-a" style={{ transformOrigin: "26px 56px", transformBox: "view-box" }}>
        <path d="M24 56 l-14 -30" stroke={skin} strokeWidth="9" strokeLinecap="round" />
        <circle cx="9" cy="22" r="7" fill={skin} stroke="#1c0f2e" strokeWidth="2.5" />
      </g>
      <g className="limb arm-flail-b" style={{ transformOrigin: "54px 56px", transformBox: "view-box" }}>
        <path d="M56 56 l14 -30" stroke={skin} strokeWidth="9" strokeLinecap="round" />
        <circle cx="71" cy="22" r="7" fill={skin} stroke="#1c0f2e" strokeWidth="2.5" />
      </g>
      {/* body */}
      <path d="M23 50 h34 v30 h-34 z" fill={shirt} stroke="#1c0f2e" strokeWidth="3" strokeLinejoin="round" />
      <path d="M23 50 h34 l-8 10 h-18 z" fill="#fff" opacity="0.3" />
      {/* neck */}
      <rect x="33" y="42" width="14" height="12" fill={skin} />
      {/* head */}
      <circle cx="40" cy="28" r="21" fill={skin} stroke="#1c0f2e" strokeWidth="3" />
      <path d="M19 26 q2 -22 21 -22 q19 0 21 22 q-6 -10 -21 -9 q-15 -1 -21 9 z" fill={hair} stroke="#1c0f2e" strokeWidth="2.5" />
      <circle cx="32" cy="28" r="6" fill="#fff" stroke="#1c0f2e" strokeWidth="2" />
      <circle cx="48" cy="28" r="6" fill="#fff" stroke="#1c0f2e" strokeWidth="2" />
      <circle cx="32" cy="29" r="2.5" fill="#1c0f2e" />
      <circle cx="48" cy="29" r="2.5" fill="#1c0f2e" />
      <path d="M26 19 l10 2 M54 19 l-10 2" stroke="#1c0f2e" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="40" cy="41" rx="6" ry="5" fill="#1c0f2e" />
      <ellipse cx="40" cy="43" rx="3.5" ry="2" fill="#e0354b" />
      <path d="M62 30 q4 6 0 8 q-4 -2 0 -8" fill="#8fd8ff" />
    </svg>
  );
}

export function Splat({ color = "#6fd622" }: { color?: string }) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <g fill={color} opacity="0.95">
        <circle cx="50" cy="50" r="22" />
        <circle cx="22" cy="40" r="8" />
        <circle cx="76" cy="36" r="9" />
        <circle cx="30" cy="74" r="7" />
        <circle cx="72" cy="72" r="10" />
        <circle cx="50" cy="16" r="6" />
        <circle cx="50" cy="86" r="5" />
        <circle cx="12" cy="60" r="4" />
        <circle cx="90" cy="56" r="4" />
      </g>
      <g fill="#fff" opacity="0.4">
        <circle cx="42" cy="42" r="6" />
        <circle cx="74" cy="34" r="3" />
      </g>
    </svg>
  );
}

export function Fence() {
  return (
    <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="h-full w-full">
      <defs>
        <pattern id="planks" x="0" y="0" width="40" height="60" patternUnits="userSpaceOnUse">
          <path d="M8 60 V12 l8 -10 l8 10 V60 z" fill="#7a4a2a" stroke="#3a1f0e" strokeWidth="2" />
          <path d="M12 60 V14 l4 -6" stroke="#9a6238" strokeWidth="2" fill="none" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="400" height="60" fill="url(#planks)" />
      <rect x="0" y="22" width="400" height="8" fill="#8c5733" stroke="#3a1f0e" strokeWidth="2" />
      <rect x="0" y="44" width="400" height="8" fill="#8c5733" stroke="#3a1f0e" strokeWidth="2" />
    </svg>
  );
}

export function HeartIcon({ filled = true, className = "" }: { filled?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 32 30" className={className}>
      <path
        d="M16 28 C8 21 1 15 1 9 a7.5 7.5 0 0 1 15 -2 a7.5 7.5 0 0 1 15 2 c0 6 -7 12 -15 19z"
        fill={filled ? "url(#hg)" : "#3a2a4a"}
        stroke={filled ? "#8a0f24" : "#1c0f2e"}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="hg" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ff7a8a" />
          <stop offset="1" stopColor="#d61f3a" />
        </linearGradient>
      </defs>
      {filled && <ellipse cx="10" cy="9" rx="3" ry="2" fill="#fff" opacity="0.6" />}
    </svg>
  );
}

export function StarIcon({ filled = true, className = "" }: { filled?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className}>
      <path
        d="M20 2 l5.5 11.5 12.5 1.7 -9.2 8.7 2.3 12.5 -11.1 -6.1 -11.1 6.1 2.3 -12.5 -9.2 -8.7 12.5 -1.7z"
        fill={filled ? "url(#sg)" : "#2a1a3a"}
        stroke={filled ? "#9a5a00" : "#120818"}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="sg" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffe66d" />
          <stop offset="1" stopColor="#ff9f1c" />
        </linearGradient>
      </defs>
      {filled && <circle cx="15" cy="13" r="2.5" fill="#fff" opacity="0.7" />}
    </svg>
  );
}

export function TrophyIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className}>
      <defs>
        <linearGradient id="tg" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffe66d" />
          <stop offset="0.55" stopColor="#ffb62e" />
          <stop offset="1" stopColor="#e3700a" />
        </linearGradient>
      </defs>
      {/* handles */}
      <path d="M16 18 q-12 2 -8 14 q3 10 14 12 M64 18 q12 2 8 14 q-3 10 -14 12" fill="none" stroke="url(#tg)" strokeWidth="6" strokeLinecap="round" />
      <path d="M16 18 q-12 2 -8 14 q3 10 14 12 M64 18 q12 2 8 14 q-3 10 -14 12" fill="none" stroke="#9a5a00" strokeWidth="6" strokeLinecap="round" opacity="0.25" />
      {/* cup */}
      <path d="M18 12 h44 l-4 26 q-3 14 -18 14 q-15 0 -18 -14 z" fill="url(#tg)" stroke="#9a5a00" strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="40" cy="12" rx="22" ry="5" fill="#fff3c4" stroke="#9a5a00" strokeWidth="3" />
      <ellipse cx="30" cy="26" rx="5" ry="9" fill="#fff" opacity="0.35" />
      {/* stem + base */}
      <path d="M34 52 h12 l2 8 h-16 z" fill="url(#tg)" stroke="#9a5a00" strokeWidth="3" strokeLinejoin="round" />
      <rect x="24" y="60" width="32" height="8" rx="3" fill="url(#tg)" stroke="#9a5a00" strokeWidth="3" />
      <rect x="20" y="68" width="40" height="8" rx="3" fill="#b06a10" stroke="#9a5a00" strokeWidth="3" />
      {/* star */}
      <path d="M40 24 l2.6 5.4 6 .8 -4.4 4.1 1.1 5.9 -5.3 -2.9 -5.3 2.9 1.1 -5.9 -4.4 -4.1 6 -.8z" fill="#fff3c4" stroke="#9a5a00" strokeWidth="1.5" />
    </svg>
  );
}

export function BombIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className}>
      <circle cx="18" cy="24" r="13" fill="#2a2a35" stroke="#0f0f16" strokeWidth="2.5" />
      <ellipse cx="13" cy="19" rx="4" ry="3" fill="#fff" opacity="0.25" />
      <rect x="22" y="8" width="8" height="6" rx="2" fill="#4b5563" stroke="#0f0f16" strokeWidth="2" transform="rotate(30 26 11)" />
      <path d="M29 9 q4 -6 8 -3" fill="none" stroke="#9a6238" strokeWidth="2.5" strokeLinecap="round" />
      <g>
        <circle cx="37.5" cy="5.5" r="3" fill="#ffe66d" />
        <path d="M37.5 0.5 v2 M37.5 8.5 v2 M33 5.5 h2 M40 5.5 h2" stroke="#ff9f1c" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}
