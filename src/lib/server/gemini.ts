import "server-only";
import { ApiError, GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import type { OcrFieldRead } from "@/lib/contracts";
import type { Template } from "@/lib/templates";

// Gemini reads the printed text of a certificate photo. It is told the field LABELS only, never
// the sealed values, and it never gives a verdict: verdict() in seal.ts does (AI reads, math decides).

/** What the model is told about one field: its key (for the JSON reply) and the printed label. */
export interface OcrLabel {
  key: string;
  label: string;
}

export function labelsFor(t: Template): OcrLabel[] {
  return t.fields.map((f) => ({ key: f.key, label: f.label }));
}

export function buildPrompt(labels: OcrLabel[]): string {
  const list = labels
    .map(
      (l) => `- "${l.key}": the value printed next to the label "${l.label}"`,
    )
    .join("\n");
  return [
    "This is a photo of a printed certificate. Read the printed text only.",
    "For each key below, copy the value printed next to that label, character for character, exactly as printed.",
    "Do not correct spelling, do not complete, do not guess, do not reformat numbers or dates.",
    'If a value is missing, covered, blurred or you cannot read every character, return "" with confidence 0.',
    "confidence is how sure you are (0 to 1) that every character is exactly right.",
    "",
    list,
  ].join("\n");
}

/** JSON schema for the reply: {key: {value: string, confidence: number}} for every label. */
export function replySchema(labels: OcrLabel[]): z.ZodObject {
  const field = z.object({ value: z.string(), confidence: z.number() });
  return z.object(Object.fromEntries(labels.map((l) => [l.key, field])));
}

/** Parses the model's JSON. Missing or malformed fields become unreadable; confidence is clamped to 0..1. */
export function parseReply(
  text: string,
  labels: OcrLabel[],
): Record<string, OcrFieldRead> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new GeminiError("reply was not JSON");
  }
  if (typeof raw !== "object" || raw === null)
    throw new GeminiError("reply was not an object");
  const out: Record<string, OcrFieldRead> = {};
  for (const { key } of labels) {
    const f = (raw as Record<string, unknown>)[key];
    const value =
      typeof f === "object" && f !== null
        ? (f as { value?: unknown }).value
        : undefined;
    const conf =
      typeof f === "object" && f !== null
        ? (f as { confidence?: unknown }).confidence
        : undefined;
    const text = typeof value === "string" ? value.trim() : "";
    const c =
      typeof conf === "number" && Number.isFinite(conf)
        ? Math.min(1, Math.max(0, conf))
        : 0;
    out[key] = text
      ? { value: text, confidence: c }
      : { value: null, confidence: 0 };
  }
  return out;
}

export class GeminiError extends Error {
  override name = "GeminiError";
}
/** Every key was rate-limited (429). The browser falls back to on-device OCR. */
export class GeminiQuotaError extends Error {
  override name = "GeminiQuotaError";
}

export interface GeminiCallArgs {
  model: string;
  apiKey: string;
  imageB64: string;
  prompt: string;
  schema: unknown;
  timeoutMs: number;
}
/** One model call; returns the reply text. Throws ApiError (with .status) on HTTP errors. */
export type GeminiCall = (args: GeminiCallArgs) => Promise<string | undefined>;

export const geminiCall: GeminiCall = async ({
  model,
  apiKey,
  imageB64,
  prompt,
  schema,
  timeoutMs,
}) => {
  const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: timeoutMs } });
  const res = await ai.models.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: imageB64 } },
          { text: prompt },
        ],
      },
    ],
    config: {
      temperature: 0,
      responseMimeType: "application/json",
      responseJsonSchema: schema,
      thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
    },
  });
  return res.text;
};

function statusOf(e: unknown): number | undefined {
  if (e instanceof ApiError) return e.status;
  const s = (e as { status?: unknown } | null)?.status;
  return typeof s === "number" ? s : undefined;
}

/**
 * Tries each model with each key in order. 429 → next key; 5xx or timeout → next attempt;
 * any other error stops. Throws GeminiQuotaError if every attempt was a 429, GeminiError otherwise.
 */
export async function readFields(opts: {
  imageB64: string;
  labels: OcrLabel[];
  keys: string[];
  models: string[];
  call?: GeminiCall;
  /** Total time budget across attempts. */
  budgetMs?: number;
  now?: () => number;
}): Promise<{ model: string; fields: Record<string, OcrFieldRead> }> {
  const {
    imageB64,
    labels,
    keys,
    models,
    call = geminiCall,
    budgetMs = 24_000,
    now = Date.now,
  } = opts;
  if (keys.length === 0 || models.length === 0)
    throw new GeminiError("no keys or models");
  const prompt = buildPrompt(labels);
  const schema = z.toJSONSchema(replySchema(labels));
  const start = now();
  let allQuota = true;
  let last = "no attempt";

  for (const model of models) {
    for (const apiKey of keys) {
      const left = budgetMs - (now() - start);
      if (left < 3_000) {
        allQuota = false;
        last = "out of time";
        break;
      }
      try {
        const text = await call({
          model,
          apiKey,
          imageB64,
          prompt,
          schema,
          timeoutMs: Math.min(15_000, left),
        });
        if (!text) throw new GeminiError("empty reply");
        return { model, fields: parseReply(text, labels) };
      } catch (e) {
        const status = statusOf(e);
        if (status === 429) {
          last = "429";
          continue;
        }
        allQuota = false;
        last = status
          ? `HTTP ${status}`
          : e instanceof Error
            ? e.name
            : "unknown";
        // A bad request will fail the same way on every key: stop. Server errors, timeouts and
        // bad replies may pass on another model or key.
        if (status && status >= 400 && status < 500)
          throw new GeminiError(last);
      }
    }
  }
  if (allQuota) throw new GeminiQuotaError("every key is rate-limited");
  throw new GeminiError(last);
}
