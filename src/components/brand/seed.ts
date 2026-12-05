/**
 * Deterministic bytes from any string (seal ID, key ID...), for seeding decorative geometry.
 * NOT a hash for security: it only has to be stable, so the same ID always draws the same emblem.
 * Synchronous on purpose (WebCrypto sha256 is async and can't run during render).
 */
export function seedBytes(seed: string, length = 16): Uint8Array {
  const out = new Uint8Array(length);
  // FNV-1a, re-seeded per output word, then a murmur-style avalanche.
  for (let w = 0; w < Math.ceil(length / 4); w++) {
    let h = (0x811c9dc5 ^ Math.imul(w + 1, 0x9e3779b1)) >>> 0;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35) >>> 0;
    h ^= h >>> 16;
    for (let b = 0; b < 4 && w * 4 + b < length; b++) out[w * 4 + b] = (h >>> (b * 8)) & 0xff;
  }
  return out;
}

/** Two-decimal number formatting for SVG path data. */
export const fx = (v: number) => v.toFixed(2);
