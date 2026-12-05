/**
 * Seal emblem geometry, ported from pakka-saboot components/seal/geometry.ts.
 * Pure and deterministic: the same seed always draws the same emblem. Pinocchio seeds it with the seal ID,
 * so every certificate gets its own emblem. The emblem is an identity, not a security feature:
 * the checking is done by the Ed25519 signature.
 */
import { fx } from './seed';

export interface Tick {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  major: boolean;
}

export interface SealGeometry {
  size: number;
  c: number;
  edge: number;
  textRadius: number;
  rimOuter: number;
  rimInner: number;
  centreRadius: number;
  /** Full circle from 12 o'clock, clockwise (for <textPath>). */
  textPath: string;
  ticks: Tick[];
  bandA: string[];
  bandB: string[];
  rosette: string;
}

const TAU = Math.PI * 2;
const RINGS = 10;

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Closed Catmull-Rom spline through the points, as cubic Bezier segments. */
export function smoothClosedPath(pts: Array<[number, number]>): string {
  const n = pts.length;
  let d = `M${fx(pts[0][0])} ${fx(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n],
      p1 = pts[i],
      p2 = pts[(i + 1) % n],
      p3 = pts[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6,
      c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6,
      c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${fx(c1x)} ${fx(c1y)} ${fx(c2x)} ${fx(c2y)} ${fx(p2[0])} ${fx(p2[1])}`;
  }
  return d + 'Z';
}

/**
 * Hypotrochoid rosette remapped into the annulus [rIn, rOut] around (cx, cy).
 * Shared by the Seal and the Guilloche rosette.
 */
export function rosettePath(
  cx: number,
  cy: number,
  rIn: number,
  rOut: number,
  lobes: number,
  turnsIn: number,
  penFactor: number,
  rotation: number,
): string {
  let turns = turnsIn;
  while (gcd(turns, lobes) !== 1) turns++;
  const rollRatio = turns / lobes;
  const penRatio = rollRatio * penFactor;
  const samples = 260 * turns;
  const raw: Array<[number, number]> = [];
  let rhoMin = Infinity,
    rhoMax = 0;
  for (let k = 0; k < samples; k++) {
    const t = (k / samples) * TAU * turns;
    const x = (1 - rollRatio) * Math.cos(t) + penRatio * Math.cos(((1 - rollRatio) / rollRatio) * t);
    const y = (1 - rollRatio) * Math.sin(t) - penRatio * Math.sin(((1 - rollRatio) / rollRatio) * t);
    const rho = Math.hypot(x, y);
    rhoMin = Math.min(rhoMin, rho);
    rhoMax = Math.max(rhoMax, rho);
    raw.push([rho, Math.atan2(y, x)]);
  }
  const span = rhoMax - rhoMin || 1;
  return smoothClosedPath(
    raw.map(([rho, phi]): [number, number] => {
      const r = rIn + ((rho - rhoMin) / span) * (rOut - rIn);
      return [cx + r * Math.cos(phi + rotation), cy + r * Math.sin(phi + rotation)];
    }),
  );
}

export function sealGeometry(seed: Uint8Array, size = 320): SealGeometry {
  if (seed.length < 8) throw new Error('seal seed needs at least 8 bytes');
  const R = size / 2,
    c = size / 2;
  const edge = R * 0.985,
    textRadius = R * 0.885,
    rimOuter = R * 0.8,
    rimInner = R * 0.64;
  const centreRadius = R * 0.205;
  const bandIn = R * 0.37,
    bandOut = R * 0.605;
  const rosIn = R * 0.225,
    rosOut = R * 0.345;

  const waves = 24 + 4 * (seed[0] % 5);
  const drift = (Math.PI / RINGS) * (0.6 + (seed[1] / 255) * 0.8);
  const spacing = (bandOut - bandIn) / RINGS;
  const amplitude = spacing * (1.8 + (seed[2] / 255) * 1.4);
  const lobes = 7 + (seed[3] % 7);
  const turns = 2 + (seed[4] % 2);
  const penFactor = 0.55 + (seed[5] / 255) * 0.6;
  const rosetteTurn = (seed[6] / 255) * (TAU / lobes);
  const bandTurn = (seed[7] / 255) * (TAU / waves);

  // Guilloche band: two families of wavy rings with opposite phase drift.
  const ringPoints = waves * 5;
  const ring = (j: number, sign: 1 | -1): string => {
    const base = bandIn + spacing * (j + 0.5);
    const envelope = Math.sin((Math.PI * (j + 0.5)) / RINGS);
    const pts: Array<[number, number]> = [];
    for (let k = 0; k < ringPoints; k++) {
      const t = (k / ringPoints) * TAU;
      const r = base + amplitude * envelope * Math.sin(waves * t + sign * j * drift);
      pts.push([c + r * Math.cos(t + bandTurn), c + r * Math.sin(t + bandTurn)]);
    }
    return smoothClosedPath(pts);
  };
  const bandA: string[] = [],
    bandB: string[] = [];
  for (let j = 0; j < RINGS; j++) {
    bandA.push(ring(j, 1));
    bandB.push(ring(j, -1));
  }

  const rosette = rosettePath(c, c, rosIn, rosOut, lobes, turns, penFactor, rosetteTurn);

  // Engraved bezel: 60 ticks, every 5th longer.
  const ticks: Tick[] = [];
  const tOuter = R * 0.775,
    tInner = R * 0.715,
    tLong = R * 0.67;
  for (let s = 0; s < 60; s++) {
    const a = -Math.PI / 2 + (s * TAU) / 60;
    const major = s % 5 === 0;
    const inner = major ? tLong : tInner;
    ticks.push({
      x1: c + tOuter * Math.cos(a),
      y1: c + tOuter * Math.sin(a),
      x2: c + inner * Math.cos(a),
      y2: c + inner * Math.sin(a),
      major,
    });
  }

  const textPath = `M${fx(c)} ${fx(c - textRadius)}A${fx(textRadius)} ${fx(textRadius)} 0 1 1 ${fx(c - 0.01)} ${fx(c - textRadius)}`;

  return { size, c, edge, textRadius, rimOuter, rimInner, centreRadius, textPath, ticks, bandA, bandB, rosette };
}

/** Edge microtext for a seal, e.g. "PINOCCHIO SEAL ✦ BMSCE-2026 ✦ PNC-7F3A9C ✦ ". Caps are true to rubber seals. */
export function sealText(sealId: string, kid: string): string {
  return `PINOCCHIO SEAL ✦ KEY ${kid.toUpperCase()} ✦ ${sealId.toUpperCase()} ✦ `;
}
