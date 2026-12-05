// Pinned issuer public keys. Every verifier (Quick Check /v, X-Ray /xray) trusts ONLY these.
// The matching secret key lives only in the server env var PINOCCHIO_ISSUER_SECRET_KEY_HEX.
// To rotate: add a new kid here, issue with it, and keep the old kid until its certificates expire
// (or remove it to make every seal under that kid "NOT SEALED").
import { hexToBytes, type TrustedKeys } from './seal';

/** The one verifier origin. Goes into every QR (origin + "/v#" + seal) and the "Verify only at" line. */
export const PUBLIC_ORIGIN = 'https://pinocchio-seal.vercel.app';
export const PUBLIC_DOMAIN = 'pinocchio-seal.vercel.app';

export const ISSUER = {
  kid: 'bmsce-2026',
  iss: 'BMS College of Engineering',
  /** Shown under the issuer name on the certificate and in verdict footers. */
  label: 'BMS College of Engineering, Bengaluru',
} as const;

export const TRUSTED_KEYS: TrustedKeys = {
  [ISSUER.kid]: {
    publicKey: hexToBytes('19d568db6eb02af3461d9c81d8f9b22d7ab9adda38f6e36dcabc06aae3880a3c'),
    issuer: ISSUER.iss,
  },
};

/** Short key fingerprint for display (first 8 hex chars of the public key). */
export function keyFingerprint(kid: string): string | null {
  const k = Object.prototype.hasOwnProperty.call(TRUSTED_KEYS, kid) ? TRUSTED_KEYS[kid] : undefined;
  if (!k) return null;
  return Array.from(k.publicKey.slice(0, 4), (b) => b.toString(16).padStart(2, '0')).join('');
}
