// Pure issuing rules: certificate numbers, the issue date, input checks and the payload.
// No I/O here, so every rule can be tested without a database or a key.
import { ISSUER } from "@/lib/trust";
import type { SealPayload } from "@/lib/seal";
import { inputFields, type Template } from "@/lib/templates";

/** Certificate numbers: BMSCE-2026-000001 … BMSCE-2026-999999. */
export const SEAL_ID_PREFIX = "BMSCE-2026";
export const MAX_SEAL_NO = 999_999;

export function formatSealId(seq: number): string {
  if (!Number.isSafeInteger(seq) || seq < 1 || seq > MAX_SEAL_NO) {
    throw new RangeError(
      `certificate number ${seq} is outside 1..${MAX_SEAL_NO}`,
    );
  }
  return `${SEAL_ID_PREFIX}-${String(seq).padStart(6, "0")}`;
}

/** Today's date on the college's calendar (India), YYYY-MM-DD. UTC would be a day behind before 05:30 IST. */
export function issueDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Checks each typed field against the template's input rules. Returns the first problem, or null. */
export function checkFields(
  t: Template,
  fields: Record<string, string>,
): string | null {
  for (const field of inputFields(t)) {
    const rule = field.input;
    if (!rule) continue;
    const value = fields[field.key] ?? "";
    if (value.length > rule.maxLen)
      return `${field.label}: at most ${rule.maxLen} characters.`;
    if (rule.pattern && !rule.pattern.test(value)) {
      return `${field.label}: ${rule.hint ?? `use a form like ${rule.example}`}.`;
    }
  }
  return null;
}

/** The sealed payload (seal.ts format: v, kid, iss, typ, tpl, id, iat, f). Canonical key order is applied by issueSeal. */
export function buildPayload(opts: {
  template: Template;
  kid: string;
  id: string;
  iat: string;
  fields: Record<string, string>;
}): SealPayload {
  return {
    v: "1",
    kid: opts.kid,
    iss: ISSUER.iss,
    typ: opts.template.typ,
    tpl: opts.template.id,
    id: opts.id,
    iat: opts.iat,
    f: { ...opts.fields },
  };
}
