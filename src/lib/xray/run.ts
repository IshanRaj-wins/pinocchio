// The X-Ray pipeline, without the browser: every step that touches the camera, the canvas or the
// network is injected, so the decision logic is unit-tested. AI reads; verdict() decides.
import type { OcrFieldRead } from "@/lib/contracts";
import {
  compareField,
  normalize,
  verdict,
  verifySeal,
  type FieldKind,
  type FieldResult,
  type SealPayload,
  type SealStatus,
  type TrustedKeys,
  type Verdict,
} from "@/lib/seal";
import { getTemplate, sealedValue, type Template } from "@/lib/templates";
import type { ReadOutcome } from "./ocr-client";
import type { QrHit } from "./qr";
import { MAX_EDGE_MM } from "./sharpness";

/** Below this the reading counts as "unreadable" (CAN'T TELL), never as a match or a mismatch. */
export const MIN_CONFIDENCE = 0.6;

/**
 * The on-phone reader's confidence needed before a value that DIFFERS from the seal counts as a
 * change. Measured: tesseract read the "." in "9.90" as "2" ("92.90") at 72-80 on clean PDF renders
 * (one genuine page came out FORGED at 80); right reads scored 84-94. A misread that happens to equal
 * the sealed value is far less likely than one that doesn't, so a match keeps the normal gate.
 */
export const MIN_TESS_MISMATCH = 0.9;

export interface FieldCheck {
  key: string;
  label: string;
  kind: FieldKind;
  sealed: string;
  printed: string | null;
  confidence: number;
  result: FieldResult;
}

export type XrayStep = "qr" | "seal" | "read" | "compare";

export interface XrayResult {
  verdict: Verdict;
  /** One plain sentence for under the stamp, e.g. "Printed 9.20. Sealed 7.20." */
  headline: string;
  qr: QrHit | null;
  seal: { status: SealStatus; reason: string; payload?: SealPayload } | null;
  template: Template | null;
  /** Changed rows first, then unreadable, then matches (template order inside each group). */
  fields: FieldCheck[];
  read: ReadOutcome | null;
}

export interface XrayDeps {
  findQr(): Promise<QrHit | null> | QrHit | null;
  /** Reads the printed values. Called only after the seal verifies, so an unsealed photo is never sent. */
  readFields(tpl: string, qr: QrHit): Promise<ReadOutcome>;
  /**
   * How soft the printed strokes are in this photo, in mm of paper (sharpness.ts), or null if it
   * can't be measured. Above MAX_EDGE_MM the text is too smeared to read for sure: the photo is not
   * sent and the answer is CAN'T TELL. Optional so unit tests can leave it out.
   */
  edgeMm?(template: Template, qr: QrHit): number | null;
  trustedKeys: TrustedKeys;
  onStep?(step: XrayStep): void;
}

const ORDER: Record<FieldResult, number> = {
  mismatch: 0,
  unreadable: 1,
  match: 2,
};

const NO_READ: Record<
  Exclude<ReadOutcome, { kind: "read" }>["reason"],
  string
> = {
  quota: "The text reader is busy right now. Try again in a minute.",
  error:
    "The text reader couldn't read this photo. Retake it, flat and in good light.",
  disabled: "The text reader is switched off on this server.",
  offline:
    "You're offline, so the printed text wasn't read. Try again with a connection.",
  "rate-limited":
    "Too many photos in a few minutes. Wait a little and try again.",
  timeout: "Reading the text took too long. Try again.",
  blurry:
    "The printed text is too blurry to read for sure. Retake the photo, flat and in focus, in good light.",
};

function headlineFor(
  v: Verdict,
  fields: FieldCheck[],
  read: ReadOutcome | null,
  sealReason: string,
): string {
  if (v === "FORGED") {
    const bad = fields.find((f) => f.result === "mismatch");
    if (!bad) return "The seal itself was changed or signed by someone else.";
    return `${bad.label}: printed ${bad.printed ?? "nothing"}. Sealed ${bad.sealed}.`;
  }
  if (v === "GENUINE")
    return `Every field matches what the issuer sealed (${fields.length} of ${fields.length}).`;
  if (v === "NOT_SEALED") return sealReason;
  if (read && read.kind === "none") return NO_READ[read.reason];
  const n = fields.filter((f) => f.result === "unreadable").length;
  return `${n} field${n === 1 ? "" : "s"} couldn't be read for sure. Retake the photo, flat and in good light.`;
}

export async function runXray(deps: XrayDeps): Promise<XrayResult> {
  deps.onStep?.("qr");
  const qr = await deps.findQr();
  if (!qr) {
    return {
      verdict: verdict("malformed", {}),
      headline:
        "No Pinocchio seal found in this photo. Get the whole QR code in the frame and try again.",
      qr: null,
      seal: null,
      template: null,
      fields: [],
      read: null,
    };
  }

  deps.onStep?.("seal");
  const v = verifySeal(qr.text, deps.trustedKeys);
  const seal = { status: v.status, reason: v.reason, payload: v.payload };
  if (v.status !== "valid" || !v.payload) {
    const out = verdict(v.status, {});
    return {
      verdict: out,
      headline:
        out === "FORGED"
          ? "The seal itself was changed or signed by someone else."
          : v.status === "unknown-issuer"
            ? "This QR is signed by an issuer Pinocchio does not know."
            : "This QR isn't a Pinocchio seal.",
      qr,
      // An invalid seal's contents are not trustworthy: don't carry them to the screen.
      seal: { status: v.status, reason: v.reason },
      template: null,
      fields: [],
      read: null,
    };
  }

  const template = getTemplate(v.payload.tpl);
  if (!template) {
    // Valid signature, but we don't know where its fields are printed: never call that GENUINE.
    return {
      verdict: verdict("valid", { template: "unreadable" }),
      headline: `This seal uses a certificate layout (${v.payload.tpl}) this version can't check yet.`,
      qr,
      seal,
      template: null,
      fields: [],
      read: null,
    };
  }

  // Math, not the model, decides whether the text can be read at all: a reader will guess values
  // for text nobody could read, with full confidence, and a wrong guess must never show as FORGED.
  const edge = deps.edgeMm?.(template, qr) ?? null;
  const blurry = edge !== null && edge > MAX_EDGE_MM;
  deps.onStep?.("read");
  const read: ReadOutcome = blurry
    ? { kind: "none", reason: "blurry" }
    : await deps.readFields(template.id, qr);
  const reads: Record<string, OcrFieldRead> =
    read.kind === "read" ? read.fields : {};

  deps.onStep?.("compare");
  const fields: FieldCheck[] = template.fields.map((f) => {
    let r: OcrFieldRead | undefined = reads[f.key];
    const sealed = sealedValue(v.payload!, f);
    // The on-phone reader splits words ("PA SS", "B.E.CS"). Spacing alone is never a forgery, so a
    // read that differs from the seal only in spaces counts as the sealed text. Any other
    // difference stays a difference.
    if (
      read.kind === "read" &&
      read.source === "tesseract" &&
      r?.value &&
      normalize(r.value, "exact") === normalize(sealed, "exact")
    )
      r = { ...r, value: sealed };
    let result = compareField(sealed, r, f.kind, MIN_CONFIDENCE);
    // An unsure on-phone read never makes a FORGED: see MIN_TESS_MISMATCH.
    if (
      result === "mismatch" &&
      read.kind === "read" &&
      read.source === "tesseract" &&
      (r?.confidence ?? 0) < MIN_TESS_MISMATCH
    ) {
      result = "unreadable";
      r = undefined;
    }
    return {
      key: f.key,
      label: f.label,
      kind: f.kind,
      sealed,
      printed: r?.value ?? null,
      confidence: r?.confidence ?? 0,
      result,
    };
  });
  const results = Object.fromEntries(fields.map((f) => [f.key, f.result]));
  const out = verdict("valid", results);
  const sorted = fields
    .map((f, i) => ({ f, i }))
    .sort((a, b) => ORDER[a.f.result] - ORDER[b.f.result] || a.i - b.i)
    .map(({ f }) => f);

  return {
    verdict: out,
    headline: headlineFor(out, sorted, read, v.reason),
    qr,
    seal,
    template,
    fields: sorted,
    read,
  };
}
