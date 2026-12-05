import { rosettePath } from './geometry';
import { fx, seedBytes } from './seed';

type Common = {
  seed: string;
  /** Line opacity: DESIGN.md says 8-20% ink. Default 0.14. */
  intensity?: number;
  /** Draw the lines in on mount. */
  animate?: boolean;
  className?: string;
};

type RosetteProps = Common & { variant: 'rosette'; size: number };
type BandProps = Common & { variant: 'band'; height?: number; lines?: number };

/**
 * Decorative engraved linework (security-print reference). Always aria-hidden, never behind data.
 * - rosette: nested hypotrochoid rosettes, square, `size` px.
 * - band: interleaved sine waves, stretches to its container width (className="w-full").
 */
export function Guilloche(props: RosetteProps | BandProps) {
  const { seed, intensity = 0.14, animate = false, className = '' } = props;
  const s = seedBytes(seed);
  const eng = animate ? 'engrave' : undefined;

  if (props.variant === 'rosette') {
    const size = props.size;
    const c = size / 2;
    const R = size / 2;
    const layers = [
      { rIn: R * 0.62, rOut: R * 0.98, lobes: 11 + (s[0] % 9), turns: 3 + (s[1] % 3), pen: 0.7 + s[2] / 600 },
      { rIn: R * 0.36, rOut: R * 0.7, lobes: 9 + (s[3] % 7), turns: 2 + (s[4] % 3), pen: 0.6 + s[5] / 500 },
      { rIn: R * 0.12, rOut: R * 0.42, lobes: 7 + (s[6] % 5), turns: 2, pen: 0.55 + s[7] / 600 },
    ];
    return (
      <svg
        aria-hidden
        className={`pointer-events-none block ${className}`}
        viewBox={`0 0 ${size} ${size}`}
        width={size}
        height={size}
      >
        <g fill="none" className="stroke-ink" opacity={intensity}>
          {layers.map((l, i) => (
            <path
              key={i}
              className={eng}
              d={rosettePath(c, c, l.rIn, l.rOut, l.lobes, l.turns, l.pen, (s[8 + i] / 255) * Math.PI)}
              pathLength={1}
              strokeWidth={0.6}
              style={animate ? { animationDelay: `${i * 180}ms` } : undefined}
            />
          ))}
        </g>
      </svg>
    );
  }

  // band
  const W = 1200;
  const H = props.height ?? 48;
  const lines = props.lines ?? 9;
  const waves = 10 + (s[0] % 8);
  const drift = 0.35 + s[1] / 400;
  const amp = H * (0.26 + s[2] / 1400);
  const paths: string[] = [];
  for (let j = 0; j < lines; j++) {
    const phase = j * drift;
    const env = 0.55 + 0.45 * Math.sin((Math.PI * (j + 0.5)) / lines);
    let d = '';
    for (let k = 0; k <= 240; k++) {
      const x = (k / 240) * W;
      const t = (k / 240) * Math.PI * 2 * waves;
      const y = H / 2 + amp * env * Math.sin(t + phase) * Math.cos(t / (3 + (s[3] % 3)) - phase / 2);
      d += `${k === 0 ? 'M' : 'L'}${fx(x)} ${fx(y)}`;
    }
    paths.push(d);
  }
  return (
    <svg
      aria-hidden
      className={`pointer-events-none block ${className}`}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      height={H}
    >
      <g fill="none" className="stroke-ink" opacity={intensity}>
        {paths.map((d, i) => (
          <path key={i} className={eng} d={d} pathLength={1} strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
    </svg>
  );
}
