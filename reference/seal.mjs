// Mudre seal v1: reference implementation (tested). Both the issuer and the verifier MUST
// follow this file byte for byte. Port it to TypeScript as-is; do not "improve" the format.
//
// Format
//   payload  : JSON object, every value is a string or a nested object of strings (no numbers,
//              arrays, booleans or null). Keys: v, kid, iss, typ, tpl, id, iat, f (fields), reg (optional).
//   canonical: keys sorted (JS default sort), no whitespace, strings escaped by JSON.stringify.
//              This is the string subset of RFC 8785 (JCS).
//   message  : UTF-8 bytes of  "MUDRE1:" + canonical   (domain separation)
//   signature: Ed25519 (RFC 8032) over message, 64 bytes
//   seal     : "M1." + base64url(canonical UTF-8) + "." + base64url(signature)
//   QR text  : <origin> + "/v#" + seal     (the fragment never reaches any server)
import { ed25519 } from '@noble/curves/ed25519.js';

const PREFIX = 'MUDRE1:';
const te = new TextEncoder();
const td = new TextDecoder('utf-8', { fatal: true });

// ---------- base64url (no padding) ----------
export function b64urlEncode(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function b64urlDecode(str) {
  if (!/^[A-Za-z0-9_-]*$/.test(str)) throw new Error('bad base64url');
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

// ---------- canonical JSON (strings and nested objects only) ----------
export function canonicalize(value) {
  if (typeof value === 'string') return JSON.stringify(value);
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const keys = Object.keys(value).sort();
    return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalize(value[k])).join(',') + '}';
  }
  throw new Error('seal payload may only contain strings and objects');
}

const REQUIRED = ['v', 'kid', 'iss', 'typ', 'tpl', 'id', 'iat', 'f'];

export function validatePayload(p) {
  for (const k of REQUIRED) if (!(k in p)) throw new Error(`missing ${k}`);
  if (p.v !== '1') throw new Error('unsupported version');
  if (typeof p.f !== 'object' || Array.isArray(p.f)) throw new Error('f must be an object');
  canonicalize(p); // throws on bad types
  return p;
}

// ---------- issue ----------
export function issueSeal(payload, secretKey) {
  validatePayload(payload);
  const canonical = canonicalize(payload);
  const sig = ed25519.sign(te.encode(PREFIX + canonical), secretKey);
  return 'M1.' + b64urlEncode(te.encode(canonical)) + '.' + b64urlEncode(sig);
}

export function sealToUrl(origin, seal) {
  return origin.replace(/\/$/, '') + '/v#' + seal;
}

// ---------- verify ----------
// trustedKeys: { [kid]: { publicKey: Uint8Array, issuer: string, revoked?: boolean } }
// Returns { status, payload?, reason }
//   status: 'valid' | 'invalid' | 'unknown-issuer' | 'malformed'
export function verifySeal(sealOrUrl, trustedKeys) {
  const seal = sealOrUrl.includes('#') ? sealOrUrl.slice(sealOrUrl.indexOf('#') + 1) : sealOrUrl;
  const parts = seal.split('.');
  if (parts.length !== 3 || parts[0] !== 'M1') return { status: 'malformed', reason: 'not a Mudre v1 seal' };
  let canonicalBytes, sig, payload;
  try {
    canonicalBytes = b64urlDecode(parts[1]);
    sig = b64urlDecode(parts[2]);
    payload = JSON.parse(td.decode(canonicalBytes));
    validatePayload(payload);
  } catch (e) {
    return { status: 'malformed', reason: String(e.message || e) };
  }
  // Reject non-canonical encodings so one document can't have two different valid seals.
  if (canonicalize(payload) !== td.decode(canonicalBytes)) {
    return { status: 'malformed', reason: 'payload is not canonical' };
  }
  if (sig.length !== 64) return { status: 'malformed', reason: 'signature length' };
  const key = trustedKeys[payload.kid];
  if (!key) return { status: 'unknown-issuer', payload, reason: `no trusted key "${payload.kid}"` };
  const ok = ed25519.verify(sig, te.encode(PREFIX + td.decode(canonicalBytes)), key.publicKey, { zip215: false });
  if (!ok) return { status: 'invalid', payload, reason: 'signature does not match: seal was altered or not made by this issuer' };
  if (key.issuer !== payload.iss) return { status: 'invalid', payload, reason: 'issuer name does not match the key owner' };
  return { status: 'valid', payload, reason: 'signature valid' };
}

// ---------- compare what the paper says with what the seal says ----------
// kind: 'text' (names, programme) or 'exact' (numbers, IDs, dates)
const AMBIGUOUS = [['0', 'O'], ['1', 'I'], ['1', 'L'], ['5', 'S'], ['8', 'B'], ['2', 'Z']];

export function normalize(s, kind = 'text') {
  let t = (s ?? '').normalize('NFKC').toUpperCase().replace(/\s+/g, ' ').trim().replace(/[.:,;]+$/, '');
  if (kind === 'exact') t = t.replace(/\s+/g, '');
  return t;
}

function onlyAmbiguousDiffs(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    const pair = AMBIGUOUS.some(([x, y]) => (a[i] === x && b[i] === y) || (a[i] === y && b[i] === x));
    if (!pair) return false;
  }
  return true;
}

// read: { value: string|null, confidence: 0..1 }
// Returns 'match' | 'mismatch' | 'unreadable'. Never guess: low confidence => 'unreadable'.
export function compareField(sealedValue, read, kind = 'text', minConfidence = 0.6) {
  if (!read || read.value == null || read.value === '' || (read.confidence ?? 0) < minConfidence) return 'unreadable';
  const a = normalize(sealedValue, kind);
  const b = normalize(read.value, kind);
  if (a === b) return 'match';
  if (kind === 'text' && onlyAmbiguousDiffs(a, b)) return 'unreadable'; // O vs 0 in a name: ask for a retake
  return 'mismatch';
}

// Overall verdict for the X-ray screen.
//   GENUINE      seal valid and every field matches
//   FORGED       seal invalid, or seal valid but at least one field mismatches
//   CANT_TELL    seal valid, no mismatch, but some field unreadable (retake photo)
//   NOT_SEALED   no Mudre seal found / unknown issuer
export function verdict(sealStatus, fieldResults) {
  if (sealStatus === 'malformed' || sealStatus === 'unknown-issuer') return 'NOT_SEALED';
  if (sealStatus === 'invalid') return 'FORGED';
  const vals = Object.values(fieldResults);
  if (vals.includes('mismatch')) return 'FORGED';
  if (vals.includes('unreadable')) return 'CANT_TELL';
  return 'GENUINE';
}
