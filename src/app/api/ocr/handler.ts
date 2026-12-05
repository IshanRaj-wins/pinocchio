import "server-only";
import { OcrRequest, type OcrResponse } from "@/lib/contracts";
import { geminiEnv } from "@/lib/server/env";
import {
  GeminiQuotaError,
  labelsFor,
  readFields,
  type GeminiCall,
} from "@/lib/server/gemini";
import { RateLimiter, clientIp } from "@/lib/server/limits";
import { error, json, logEvent, readJson } from "@/lib/server/respond";
import { getTemplate } from "@/lib/templates";

const ROUTE = "api/ocr";
/** OcrRequest caps the base64 at 3,000,000 chars; leave room for the JSON around it. */
const MAX_BODY_BYTES = 3_100_000;

export interface OcrDeps {
  /** Gemini keys and models from the server env. Throws if GEMINI_API_KEYS is not set. */
  gemini(): { keys: string[]; models: string[] };
  call?: GeminiCall;
  limiter: RateLimiter;
  now(): number;
}

export const defaultOcrDeps: OcrDeps = {
  gemini() {
    const env = geminiEnv();
    const keys = env.GEMINI_API_KEYS.split(",")
      .map((k) => k.trim())
      .filter(Boolean);
    return {
      keys,
      models: [...new Set([env.GEMINI_MODEL, env.GEMINI_FALLBACK_MODEL])],
    };
  },
  // 20 reads per IP per 5 minutes: a demo scans a few papers a minute; this stops a script draining the free quota.
  limiter: new RateLimiter(20, 5 * 60_000),
  now: () => Date.now(),
};

/**
 * POST /api/ocr: {image, tpl} → Gemini reads the printed value next to each LABEL → {source, model, fields}.
 * The request carries no seal and no sealed values, so the model cannot be told what the answer "should" be.
 * Quota or model failure is not an HTTP error: it returns {fallback:true} and the browser reads on-device.
 */
export function createOcrHandler(deps: OcrDeps = defaultOcrDeps) {
  return async function POST(req: Request): Promise<Response> {
    const started = deps.now();
    if (!(await deps.limiter.allow(clientIp(req), started))) {
      return error(
        "rate_limited",
        "Too many photos in a few minutes. Wait a little and try again.",
      );
    }

    const body = await readJson(req, MAX_BODY_BYTES);
    if (body === null)
      return error(
        "too_large",
        "Photo is too large. Resize it to about 1600 px.",
      );
    if (body === undefined)
      return error("bad_request", "Request body must be JSON.");
    const parsed = OcrRequest.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return error(
        "bad_request",
        `${issue.path.map(String).join(".") || "request"}: ${issue.message}`,
      );
    }
    // base64 of a JPEG always starts with "/9j/" (FF D8 FF).
    if (
      !parsed.data.image.startsWith("/9j/") ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(parsed.data.image)
    ) {
      return error(
        "bad_request",
        "image must be a base64 JPEG without a data: prefix.",
      );
    }
    const template = getTemplate(parsed.data.tpl);
    if (!template) return error("bad_request", "Unknown template.");

    let cfg: ReturnType<OcrDeps["gemini"]>;
    try {
      cfg = deps.gemini();
    } catch {
      logEvent(ROUTE, "not-configured");
      return json<OcrResponse>({ fallback: true, reason: "disabled" });
    }

    try {
      const { model, fields } = await readFields({
        imageB64: parsed.data.image,
        labels: labelsFor(template),
        keys: cfg.keys,
        models: cfg.models,
        call: deps.call,
        now: deps.now,
      });
      logEvent(ROUTE, "read", { model, ms: deps.now() - started });
      return json<OcrResponse>({ source: "gemini", model, fields });
    } catch (e) {
      const quota = e instanceof GeminiQuotaError;
      logEvent(ROUTE, quota ? "quota" : "failed", {
        error: e instanceof Error ? e.message.slice(0, 60) : "unknown",
        ms: deps.now() - started,
      });
      return json<OcrResponse>({
        fallback: true,
        reason: quota ? "quota" : "error",
      });
    }
  };
}
