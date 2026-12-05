// Pinocchio seal v1: a TypeScript port of reference/seal.mjs. The issuer and every verifier
// share this one module. THE FORMAT IS FROZEN: it must reproduce reference/test-vectors.json
// byte for byte (see seal.test.ts). Do not "improve" it. The file is locked in
// .claude/project.json.
//
// Format
//   payload  : JSON object. Every value is a string or a nested object of strings (no numbers,
//              arrays, booleans or null). Keys: v, kid, iss, typ, tpl, id, iat, f (fields), reg (optional).
//   canonical: keys sorted (JS default sort), no whitespace, strings escaped by JSON.stringify.
//              This is the string subset of RFC 8785 (JCS).
//   message  : UTF-8 bytes of  "MUDRE1:" + canonical   (domain separation; the historical
//              prefix is kept on purpose because it is part of the signed bytes)
//   signature: Ed25519 (RFC 8032) over message, 64 bytes
//   seal     : "M1." + base64url(canonical UTF-8) + "." + base64url(signature)
//   QR text  : <origin> + "/v#" + seal     (the fragment never reaches any server)
import { ed25519 } from '@noble/curves/ed25519.js';

const PREFIX = 'MUDRE1:';
const te = new TextEncoder();
const td = new TextDecoder('utf-8', { fatal: true });

// ---------- types ----------
export type SealValue = string | { [key: string]: SealValue };

export interface SealPayload {
  v: string;
  kid: string;
  iss: string;
  typ: string;
  tpl: string;
  id: string;
  iat: string;
  f: Record<string, string>;
  reg?: string;
}

export interface TrustedKey {
  publicKey: Uint8Array;
  issuer: string;
  revoked?: boolean;
}
export type TrustedKeys = Record<string, TrustedKey>;

export type SealStatus = 'valid' | 'invalid' | 'unknown-issuer' | 'malformed';
export interface VerifyResult {
  status: SealStatus;
  payload?: SealPayload;
  reason: string;
}

export type FieldKind = 'text' | 'exact';
export interface FieldRead {
  value: string | null | undefined;
  confidence?: number;
}
export type FieldResult = 'match' | 'mismatch' | 'unreadable';
export type Verdict = 'GENUINE' | 'FORGED' | 'CANT_TELL' | 'NOT_SEALED';

// ---------- base64url (no padding) ----------
export function b64urlEncode(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function b64urlDecode(str: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(str)) throw new Error('bad base64url');
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

// ---------- canonical JSON (strings and nested objects only) ----------
export function canonicalize(value: unknown): string {
  if (typeof value === 'string') return JSON.stringify(value);
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj).sort();
    return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalize(obj[k])).join(',') + '}';
  }
  throw new Error('seal payload may only contain strings and objects');
}

const REQUIRED = ['v', 'kid', 'iss', 'typ', 'tpl', 'id', 'iat', 'f'] as const;

export function validatePayload(p: unknown): SealPayload {
  if (!p || typeof p !== 'object' || Array.isArray(p)) throw new Error('payload must be an object');
  const obj = p as Record<string, unknown>;
  for (const k of REQUIRED) if (!(k in obj)) throw new Error(`missing ${k}`);
  if (obj.v !== '1') throw new Error('unsupported version');
  if (typeof obj.f !== 'object' || Array.isArray(obj.f)) throw new Error('f must be an object');
  canonicalize(obj); // throws on bad types
  return obj as unknown as SealPayload;
}

// ---------- issue ----------
export function issueSeal(payload: SealPayload, secretKey: Uint8Array): string {
  validatePayload(payload);
  const canonical = canonicalize(payload);
  const sig = ed25519.sign(te.encode(PREFIX + canonical), secretKey);
  return 'M1.' + b64urlEncode(te.encode(canonical)) + '.' + b64urlEncode(sig);
}

export function sealToUrl(origin: string, seal: string): string {
  return origin.replace(/\/$/, '') + '/v#' + seal;
}

/** Decode a seal's payload WITHOUT checking the signature (e.g. to render a print page). */
export function peekSeal(sealOrUrl: string): SealPayload | null {
  try {
    const seal = sealOrUrl.includes('#') ? sealOrUrl.slice(sealOrUrl.indexOf('#') + 1) : sealOrUrl;
    const parts = seal.split('.');
    if (parts.length !== 3 || parts[0] !== 'M1') return null;
    return validatePayload(JSON.parse(td.decode(b64urlDecode(parts[1]))));
  } catch {
    return null;
  }
}

// ---------- verify ----------
// Returns { status, payload?, reason }
//   status: 'valid' | 'invalid' | 'unknown-issuer' | 'malformed'
export function verifySeal(sealOrUrl: string, trustedKeys: TrustedKeys): VerifyResult {
  const seal = sealOrUrl.includes('#') ? sealOrUrl.slice(sealOrUrl.indexOf('#') + 1) : sealOrUrl;
  const parts = seal.split('.');
  if (parts.length !== 3 || parts[0] !== 'M1') return { status: 'malformed', reason: 'not a seal v1' };
  let canonicalBytes: Uint8Array, sig: Uint8Array, payload: SealPayload;
  try {
    canonicalBytes = b64urlDecode(parts[1]);
    sig = b64urlDecode(parts[2]);
    payload = validatePayload(JSON.parse(td.decode(canonicalBytes)));
  } catch (e) {
    return { status: 'malformed', reason: String((e as Error)?.message || e) };
  }
  // Reject non-canonical encodings so one document can't have two different valid seals.
  if (canonicalize(payload) !== td.decode(canonicalBytes)) {
    return { status: 'malformed', reason: 'payload is not canonical' };
  }
  if (sig.length !== 64) return { status: 'malformed', reason: 'signature length' };
  // Own-property lookup only: a kid like "constructor" must not resolve to Object.prototype.
  const key = Object.prototype.hasOwnProperty.call(trustedKeys, payload.kid) ? trustedKeys[payload.kid] : undefined;
  if (!key) return { status: 'unknown-issuer', payload, reason: `no trusted key "${payload.kid}"` };
  let ok = false;
  try {
    ok = ed25519.verify(sig, te.encode(PREFIX + td.decode(canonicalBytes)), key.publicKey, { zip215: false });
  } catch {
    ok = false;
  }
  if (!ok) return { status: 'invalid', payload, reason: 'signature does not match: seal was altered or not made by this issuer' };
  if (key.issuer !== payload.iss) return { status: 'invalid', payload, reason: 'issuer name does not match the key owner' };
  return { status: 'valid', payload, reason: 'signature valid' };
}

// ---------- compare what the paper says with what the seal says ----------
// kind: 'text' (names, programme) or 'exact' (numbers, IDs, dates)
const AMBIGUOUS: [string, string][] = [['0', 'O'], ['1', 'I'], ['1', 'L'], ['5', 'S'], ['8', 'B'], ['2', 'Z']];

export function normalize(s: string | null | undefined, kind: FieldKind = 'text'): string {
  let t = (s ?? '').normalize('NFKC').toUpperCase().replace(/\s+/g, ' ').trim().replace(/[.:,;]+$/, '');
  if (kind === 'exact') t = t.replace(/\s+/g, '');
  return t;
}

function onlyAmbiguousDiffs(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    const pair = AMBIGUOUS.some(([x, y]) => (a[i] === x && b[i] === y) || (a[i] === y && b[i] === x));
    if (!pair) return false;
  }
  return true;
}

// Returns 'match' | 'mismatch' | 'unreadable'. Never guess: low confidence => 'unreadable'.
export function compareField(
  sealedValue: string,
  read: FieldRead | null | undefined,
  kind: FieldKind = 'text',
  minConfidence = 0.6,
): FieldResult {
  if (!read || read.value == null || read.value === '' || (read.confidence ?? 0) < minConfidence) return 'unreadable';
  const a = normalize(sealedValue, kind);
  const b = normalize(read.value, kind);
  if (a === b) return 'match';
  if (kind === 'text' && onlyAmbiguousDiffs(a, b)) return 'unreadable'; // O vs 0 in a name: ask for a retake
  return 'mismatch';
}

// Overall verdict for the X-Ray screen.
//   GENUINE      seal valid and every field matches
//   FORGED       seal invalid, or seal valid but at least one field mismatches
//   CANT_TELL    seal valid, no mismatch, but some field unreadable (retake photo)
//   NOT_SEALED   no seal found / unknown issuer
export function verdict(sealStatus: SealStatus, fieldResults: Record<string, FieldResult>): Verdict {
  if (sealStatus === 'malformed' || sealStatus === 'unknown-issuer') return 'NOT_SEALED';
  if (sealStatus === 'invalid') return 'FORGED';
  const vals = Object.values(fieldResults);
  if (vals.includes('mismatch')) return 'FORGED';
  if (vals.includes('unreadable')) return 'CANT_TELL';
  return 'GENUINE';
}

// ---------- hex helpers (keys in env vars and trust.ts are hex) ----------
export function hexToBytes(hex: string): Uint8Array {
  if (!/^(?:[0-9a-f]{2})*$/i.test(hex)) throw new Error('bad hex');
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
export function publicKeyFromSecret(secretKey: Uint8Array): Uint8Array {
  return ed25519.getPublicKey(secretKey);
}
