// Browser side of POST /api/ocr. Sends the photo and the template id: never the seal or its values.
import type { OcrFieldRead, OcrResponse } from "@/lib/contracts";

/** What the reader step produced: fields read by a model, or why nothing was read. */
export type ReadOutcome =
  | {
      kind: "read";
      /** gemini: the server read the photo. tesseract: read on this phone, nothing was sent. */
      source: "gemini" | "tesseract";
      model: string;
      fields: Record<string, OcrFieldRead>;
      /** tesseract only: true if the photo was sent to our server first and it could not read it. */
      sentToServer?: boolean;
    }
  | {
      kind: "none";
      reason:
        | "quota"
        | "error"
        | "disabled"
        | "offline"
        | "rate-limited"
        | "timeout"
        /** Our own sharpness check said the text is too soft; the photo was never sent. */
        | "blurry";
    };

export async function readViaServer(
  imageB64: string,
  tpl: string,
  timeoutMs = 30_000,
): Promise<ReadOutcome> {
  if (typeof navigator !== "undefined" && navigator.onLine === false)
    return { kind: "none", reason: "offline" };
  let res: Response;
  try {
    res = await fetch("/api/ocr", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ image: imageB64, tpl }),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
  } catch (e) {
    return {
      kind: "none",
      reason:
        e instanceof DOMException && e.name === "TimeoutError"
          ? "timeout"
          : "offline",
    };
  }
  if (res.status === 429) return { kind: "none", reason: "rate-limited" };
  if (!res.ok) return { kind: "none", reason: "error" };
  let body: OcrResponse;
  try {
    body = (await res.json()) as OcrResponse;
  } catch {
    return { kind: "none", reason: "error" };
  }
  if ("fallback" in body) return { kind: "none", reason: body.reason };
  return {
    kind: "read",
    source: body.source,
    model: body.model,
    fields: body.fields,
  };
}
