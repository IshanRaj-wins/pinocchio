// API contracts shared by the browser and the server routes. SHARED CONTRACT (Ishan + Khetan):
// change only together. Request schemas are zod (validated on the server); responses are types.
import { z } from 'zod';

// The CSP has no 'unsafe-eval', so zod must not compile validators with new Function().
z.config({ jitless: true });

export interface ApiError {
  error: 'bad_request' | 'unauthorized' | 'too_large' | 'rate_limited' | 'not_found' | 'server_error';
  message: string;
}

// ---------- POST /api/sign  (issuer console → server signs) ----------
export const SignRequest = z.strictObject({
  passcode: z.string().min(1).max(200),
  tpl: z.literal('mc-v1').default('mc-v1'),
  fields: z.strictObject({
    name: z.string().min(2).max(32),
    usn: z.string().min(6).max(12),
    prog: z.string().min(2).max(32),
    sem: z.string().min(1).max(1),
    sgpa: z.string().min(4).max(5),
    result: z.string().min(2).max(12),
  }),
});
export type SignRequest = z.infer<typeof SignRequest>;
export interface SignResponse {
  id: string; // e.g. BMSCE-2026-000042
  seal: string; // "M1.<payload>.<sig>"
  url: string; // https://<origin>/v#<seal>  (goes in the QR)
  registered: boolean; // false if the register append failed (certificate still valid; shown as "not listed")
}

// ---------- POST /api/ocr  (X-Ray: read the printed text; NEVER sees sealed values) ----------
export const OcrRequest = z.strictObject({
  image: z.string().min(100).max(3_000_000), // base64 JPEG, no data: prefix, ~1600px long side
  tpl: z.literal('mc-v1'),
});
export type OcrRequest = z.infer<typeof OcrRequest>;
export interface OcrFieldRead {
  value: string | null;
  confidence: number; // 0..1
}
export type OcrResponse =
  | { source: 'gemini'; model: string; fields: Record<string, OcrFieldRead> }
  | { fallback: true; reason: 'quota' | 'error' | 'disabled' };

// ---------- POST /api/mail  (Mail Seal: raw .eml bytes as the body, <= 4 MB) ----------
export type MailVerdict = 'unchanged' | 'changed' | 'wrong-signer' | 'lookalike' | 'cant-tell';
export interface MailSignature {
  result: string; // mailauth status.result: pass | neutral | fail | none | ...
  domain: string; // signing domain (d=)
  selector: string;
  comment: string;
  aligned: boolean; // signing domain == From domain (or its parent)
}
export interface MailAttachment {
  filename: string;
  mime: string;
  size: number;
  sha256: string; // hex
  b64?: string; // only PDFs <= 3 MB, for in-browser preview
}
export interface MailResponse {
  verdict: MailVerdict;
  headline: string; // e.g. "Sent by infosys.com's mail server. Attachment unchanged."
  from: { address: string; domain: string; name: string };
  subject: string;
  date: string | null;
  signatures: MailSignature[];
  best: MailSignature | null; // the signature the verdict is based on
  freeMailbox: boolean;
  lookalike: { brand: string; reason: string } | null;
  attachments: MailAttachment[];
}

// ---------- GET /api/register  (whole snapshot: the server never learns which seal you check) ----------
export interface RegisterEntry {
  seq: number;
  seal_id: string;
  payload_hash: string; // sha256(canonical payload) hex
  kid: string;
  issued_at: string; // ISO
  prev_hash: string; // hex, genesis = 64 zeros
  entry_hash: string; // sha256("PINOCCHIO-REG1" || prev_hash || seal_id || payload_hash || issued_at) hex
  revoked_at: string | null;
  revoke_reason: string | null;
}
export interface RegisterSnapshot {
  head: string; // entry_hash of the last entry (or genesis)
  count: number;
  generated_at: string;
  entries: RegisterEntry[];
}

// ---------- POST /api/register/revoke ----------
export const RevokeRequest = z.strictObject({
  passcode: z.string().min(1).max(200),
  seal_id: z.string().min(3).max(40),
  reason: z.string().min(2).max(120),
});
export type RevokeRequest = z.infer<typeof RevokeRequest>;

// ---------- register status as shown by verifiers ----------
export type RegisterStatus = 'listed' | 'revoked' | 'not-listed' | 'offline';
