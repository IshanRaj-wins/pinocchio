import type { Verdict } from "@/lib/seal";

type Look = {
  word: string;
  sub: string;
  tone: string;
  mark: "tick" | "cross" | "query" | "void";
};

// Full class strings so Tailwind sees them. Every verdict has a mark too, never colour alone.
const LOOKS: Record<Verdict, Look> = {
  GENUINE: {
    word: "GENUINE",
    sub: "Matches the seal",
    tone: "text-verified",
    mark: "tick",
  },
  FORGED: {
    word: "FORGED",
    sub: "Does not match the seal",
    tone: "text-seal",
    mark: "cross",
  },
  CANT_TELL: {
    word: "CAN'T TELL",
    sub: "Retake the photo",
    tone: "text-caution",
    mark: "query",
  },
  NOT_SEALED: {
    word: "NOT SEALED",
    sub: "No valid seal found",
    tone: "text-void",
    mark: "void",
  },
};

const W = 340;
const H = 132;

function Mark({ kind }: { kind: Look["mark"] }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 5,
    strokeLinecap: "square" as const,
  };
  // circle at (52, 66), r 30
  return (
    <g>
      <circle cx={52} cy={66} r={30} {...common} strokeWidth={3} />
      {kind === "tick" && <path d="M38 67l10 10 19-22" {...common} />}
      {kind === "cross" && <path d="M40 54l24 24M64 54l-24 24" {...common} />}
      {kind === "query" && (
        <>
          <path
            d="M42 56c0-7 5-11 10-11s10 4 10 10c0 7-10 8-10 15v2"
            {...common}
            strokeLinecap="butt"
          />
          <rect x={49} y={78} width={6} height={6} fill="currentColor" />
        </>
      )}
      {kind === "void" && <path d="M40 66h24" {...common} />}
    </g>
  );
}

/**
 * Rubber-stamp verdict: double-ring border, rough ink texture, rotated -6deg, lands with a "thunk"
 * (scale 1.5 -> 1 + a small shake; reduced motion: appears at once).
 * The visible word is the verdict; screen readers get the word and the sub line.
 */
export function Stamp({
  verdict,
  sub,
  animate = true,
  rotate = -6,
  delayMs = 0,
  className = "",
}: {
  verdict: Verdict;
  /** Wait before landing, e.g. until the UV sweep has finished. */
  delayMs?: number;
  /** Override the small line under the word, e.g. "Printed 9.20. Sealed 7.20." */
  sub?: string;
  animate?: boolean;
  rotate?: number;
  className?: string;
}) {
  const look = LOOKS[verdict];
  const subText = sub ?? look.sub;
  const fid = `stamp-ink-${verdict}`;
  const long = look.word.length > 8;

  return (
    <div
      role="img"
      aria-label={`${look.word}. ${subText}`}
      className={`inline-block ${look.tone} ${animate ? "animate-stamp" : ""} ${className}`}
      style={{
        ["--stamp-rot" as string]: `${rotate}deg`,
        transform: `rotate(${rotate}deg)`,
        animationDelay: animate && delayMs ? `${delayMs}ms` : undefined,
      }}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full max-w-[340px]"
        aria-hidden
      >
        <defs>
          {/* ink that didn't take everywhere: turbulence knocks small holes into the stamp */}
          <filter id={fid} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.9"
              numOctaves={2}
              seed={7}
              result="noise"
            />
            <feColorMatrix
              in="noise"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.7 1.75"
              result="holes"
            />
            <feComposite
              in="SourceGraphic"
              in2="holes"
              operator="in"
              result="inked"
            />
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.04"
              numOctaves={1}
              seed={3}
              result="warp"
            />
            <feDisplacementMap in="inked" in2="warp" scale={2.2} />
          </filter>
        </defs>
        <g filter={`url(#${fid})`}>
          <rect
            x={3}
            y={3}
            width={W - 6}
            height={H - 6}
            rx={6}
            fill="none"
            stroke="currentColor"
            strokeWidth={5}
          />
          <rect
            x={12}
            y={12}
            width={W - 24}
            height={H - 24}
            rx={3}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
          />
          <Mark kind={look.mark} />
          <text
            x={98}
            y={long ? 70 : 74}
            className="font-display"
            fill="currentColor"
            fontSize={long ? 34 : 44}
            fontWeight={700}
            letterSpacing={long ? 0.5 : 2}
            textLength={long ? 222 : undefined}
            lengthAdjust="spacingAndGlyphs"
          >
            {look.word}
          </text>
          <line
            x1={98}
            y1={85}
            x2={W - 24}
            y2={85}
            stroke="currentColor"
            strokeWidth={1.2}
          />
          <text
            x={98}
            y={104}
            className="font-cond"
            fill="currentColor"
            fontSize={15}
            fontWeight={600}
            letterSpacing={1.2}
          >
            {subText.toUpperCase().slice(0, 30)}
          </text>
        </g>
      </svg>
    </div>
  );
}
