import { sealGeometry, sealText } from './geometry';
import { fx, seedBytes } from './seed';

type Props = {
  /** Seal ID (or any stable string). Same seed, same emblem. */
  seed: string;
  /** Rendered size in px (the SVG also scales with CSS width if you set className="w-full h-auto"). */
  size: number;
  /** Accessible name, e.g. "Seal emblem for PNC-7F3A9C". */
  label: string;
  /** Edge microtext. Defaults to sealText(seed, kid) when kid is given. Shown at 120 px or more. */
  text?: string;
  kid?: string;
  /** ink (default, everywhere) or seal (red, only on the stamp moment / a FORGED context). */
  tone?: 'ink' | 'seal';
  /** Draw the lines in on mount (stroke-dashoffset). Respects prefers-reduced-motion via CSS. */
  animate?: boolean;
  /** Show ಮುದ್ರೆ ("seal") in the centre disc. Needs about 96 px or more to read. */
  centreMark?: boolean;
  className?: string;
};

/**
 * The seal emblem: guilloche band + hypotrochoid rosette + engraved bezel + edge microtext.
 * Ported from pakka-saboot components/seal, restyled from teal to ink and seal red.
 * Server-renderable (no hooks); the draw-in animation is pure CSS.
 */
export function Seal({ seed, size, label, text, kid, tone = 'ink', animate = false, centreMark = true, className = '' }: Props) {
  const g = sealGeometry(seedBytes(seed), size);
  const w = size / 320;
  const stroke = tone === 'seal' ? 'stroke-seal' : 'stroke-ink';
  const fill = tone === 'seal' ? 'fill-seal' : 'fill-ink';
  const edgeText = text ?? (kid ? sealText(seed, kid) : undefined);
  const textId = `seal-tp-${seed.replace(/[^A-Za-z0-9_-]/g, '')}-${size}`;
  const eng = animate ? 'engrave' : undefined;

  return (
    <svg
      className={`block shrink-0 overflow-visible ${className}`}
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      role="img"
      aria-label={label}
    >
      <circle cx={g.c} cy={g.c} r={g.edge} fill="none" className={stroke} strokeWidth={Math.max(0.8, 1.1 * w)} opacity={0.85} />
      {edgeText && size >= 120 && (
        <>
          <path id={textId} d={g.textPath} fill="none" />
          <text
            className={`${fill} font-cond`}
            fontSize={fx(size * 0.046)}
            fontWeight={600}
            letterSpacing={fx(size * 0.004)}
            aria-hidden
          >
            <textPath href={`#${textId}`} textLength={fx(Math.PI * 2 * g.textRadius * 0.985)} lengthAdjust="spacing">
              {edgeText}
            </textPath>
          </text>
        </>
      )}
      <circle cx={g.c} cy={g.c} r={g.rimOuter} fill="none" className={stroke} strokeWidth={Math.max(0.9, 1.5 * w)} />
      <circle cx={g.c} cy={g.c} r={g.rimInner} fill="none" className={stroke} strokeWidth={Math.max(0.7, w)} />

      <g className={stroke} strokeLinecap="round">
        {g.ticks.map((t, i) => (
          <line
            key={i}
            x1={fx(t.x1)}
            y1={fx(t.y1)}
            x2={fx(t.x2)}
            y2={fx(t.y2)}
            strokeWidth={fx(Math.max(0.6, (t.major ? 1.6 : 0.9) * w))}
            opacity={t.major ? 0.9 : 0.55}
          />
        ))}
      </g>

      <g fill="none" className={stroke} opacity={0.9}>
        <g strokeWidth={fx(Math.max(0.35, 0.6 * w))}>
          {g.bandA.map((d, i) => (
            <path key={`a${i}`} className={eng} d={d} pathLength={1} />
          ))}
          {g.bandB.map((d, i) => (
            <path key={`b${i}`} className={eng} d={d} pathLength={1} opacity={0.75} />
          ))}
        </g>
        <path className={eng} d={g.rosette} pathLength={1} strokeWidth={fx(Math.max(0.4, 0.75 * w))} />
      </g>

      <circle cx={g.c} cy={g.c} r={g.centreRadius} className={`fill-paper-3 ${stroke}`} strokeWidth={Math.max(0.8, 1.2 * w)} />
      {centreMark && size >= 96 && (
        <text
          x={g.c}
          y={g.c}
          textAnchor="middle"
          dominantBaseline="central"
          className={`${fill} font-kannada`}
          fontSize={fx(g.centreRadius * 0.62)}
          fontWeight={600}
          aria-hidden
        >
          ಮುದ್ರೆ
        </text>
      )}
    </svg>
  );
}
