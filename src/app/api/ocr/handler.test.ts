import { describe, expect, it } from "vitest";
import type { OcrResponse } from "@/lib/contracts";
import { RateLimiter } from "@/lib/server/limits";
import {
  GeminiQuotaError,
  buildPrompt,
  labelsFor,
  parseReply,
  readFields,
  type GeminiCall,
  type GeminiCallArgs,
} from "@/lib/server/gemini";
import { MC_V1 } from "@/lib/templates";
import { createOcrHandler, type OcrDeps } from "./handler";

// A tiny fake JPEG: real base64 JPEGs start with "/9j/".
const JPEG = "/9j/" + "A".repeat(200);

function httpError(status: number): Error {
  return Object.assign(new Error(`HTTP ${status}`), { status });
}

const GOOD_REPLY = JSON.stringify({
  name: { value: "Ananya Rao", confidence: 0.97 },
  usn: { value: "1BM23CS042", confidence: 0.95 },
  prog: { value: "B.E. Computer Science", confidence: 0.9 },
  sem: { value: "5", confidence: 0.99 },
  sgpa: { value: "9.20", confidence: 0.93 },
  result: { value: "PASS", confidence: 0.98 },
  id: { value: "BMSCE-2026-000042", confidence: 0.9 },
  iat: { value: "2026-12-05", confidence: 0.9 },
});

function deps(call: GeminiCall, over: Partial<OcrDeps> = {}): OcrDeps {
  return {
    gemini: () => ({ keys: ["k1", "k2", "k3"], models: ["m-lite", "m-flash"] }),
    call,
    limiter: new RateLimiter(100, 60_000),
    now: () => 1_000,
    ...over,
  };
}

function post(body: unknown): Request {
  return new Request("http://localhost/api/ocr", {
    method: "POST",
    headers: { "content-type": "application/json", "x-real-ip": "1.2.3.4" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/ocr", () => {
  it("sends the photo and the LABELS only, and returns the read fields", async () => {
    const seen: GeminiCallArgs[] = [];
    const handler = createOcrHandler(
      deps(async (a) => {
        seen.push(a);
        return GOOD_REPLY;
      }),
    );
    const res = await handler(post({ image: JPEG, tpl: "mc-v1" }));
    expect(res.status).toBe(200);
    const body = (await res.json()) as OcrResponse;
    expect(body).toMatchObject({ source: "gemini", model: "m-lite" });
    if (!("source" in body)) throw new Error("expected a read");
    expect(body.fields.sgpa).toEqual({ value: "9.20", confidence: 0.93 });

    expect(seen).toHaveLength(1);
    expect(seen[0].imageB64).toBe(JPEG);
    for (const f of MC_V1.fields)
      expect(seen[0].prompt).toContain(`"${f.label}"`);
    // No value from anywhere in the template leaks into the prompt (the request has no seal at all).
    const examples = MC_V1.fields.flatMap((f) =>
      f.input ? [f.input.example] : [],
    );
    for (const ex of examples) {
      expect(seen[0].prompt).not.toContain(ex);
      expect(JSON.stringify(seen[0].schema)).not.toContain(ex);
    }
  });

  it("rotates keys on 429 and reports the model that answered", async () => {
    const keys: string[] = [];
    const handler = createOcrHandler(
      deps(async (a) => {
        keys.push(`${a.model}/${a.apiKey}`);
        if (a.apiKey !== "k3") throw httpError(429);
        return GOOD_REPLY;
      }),
    );
    const body = (await (
      await handler(post({ image: JPEG, tpl: "mc-v1" }))
    ).json()) as OcrResponse;
    expect(keys).toEqual(["m-lite/k1", "m-lite/k2", "m-lite/k3"]);
    expect(body).toMatchObject({ source: "gemini", model: "m-lite" });
  });

  it("gives {fallback, quota} when every key on every model is rate-limited", async () => {
    let calls = 0;
    const handler = createOcrHandler(
      deps(async () => {
        calls++;
        throw httpError(429);
      }),
    );
    const res = await handler(post({ image: JPEG, tpl: "mc-v1" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ fallback: true, reason: "quota" });
    expect(calls).toBe(6);
  });

  it("gives {fallback, error} on a 400 from the model without trying other keys", async () => {
    let calls = 0;
    const handler = createOcrHandler(
      deps(async () => {
        calls++;
        throw httpError(400);
      }),
    );
    expect(
      await (await handler(post({ image: JPEG, tpl: "mc-v1" }))).json(),
    ).toEqual({ fallback: true, reason: "error" });
    expect(calls).toBe(1);
  });

  it("moves to the fallback model when the first one errors on every key", async () => {
    const handler = createOcrHandler(
      deps(async (a) => {
        if (a.model === "m-lite") throw httpError(503);
        return GOOD_REPLY;
      }),
    );
    expect(
      await (await handler(post({ image: JPEG, tpl: "mc-v1" }))).json(),
    ).toMatchObject({ source: "gemini", model: "m-flash" });
  });

  it("gives {fallback, disabled} when Gemini is not configured", async () => {
    const handler = createOcrHandler(
      deps(async () => GOOD_REPLY, {
        gemini: () => {
          throw new Error("Missing GEMINI_API_KEYS");
        },
      }),
    );
    expect(
      await (await handler(post({ image: JPEG, tpl: "mc-v1" }))).json(),
    ).toEqual({ fallback: true, reason: "disabled" });
  });

  it("rejects bad input with 400", async () => {
    const handler = createOcrHandler(deps(async () => GOOD_REPLY));
    expect((await handler(post("not json"))).status).toBe(400);
    expect((await handler(post({ image: JPEG, tpl: "other" }))).status).toBe(
      400,
    );
    expect(
      (await handler(post({ image: "iVBOR" + "A".repeat(200), tpl: "mc-v1" })))
        .status,
    ).toBe(400); // PNG
    expect(
      (
        await handler(
          post({ image: "data:image/jpeg;base64," + JPEG, tpl: "mc-v1" }),
        )
      ).status,
    ).toBe(400);
    expect(
      (await handler(post({ image: JPEG, tpl: "mc-v1", seal: "M1.x.y" })))
        .status,
    ).toBe(400); // no extra keys
  });

  it("rate-limits per IP with 429", async () => {
    const handler = createOcrHandler(
      deps(async () => GOOD_REPLY, { limiter: new RateLimiter(1, 60_000) }),
    );
    expect((await handler(post({ image: JPEG, tpl: "mc-v1" }))).status).toBe(
      200,
    );
    expect((await handler(post({ image: JPEG, tpl: "mc-v1" }))).status).toBe(
      429,
    );
  });
});

describe("gemini helpers", () => {
  const labels = labelsFor(MC_V1);

  it("parseReply turns blanks, junk and missing keys into unreadable, and clamps confidence", () => {
    const out = parseReply(
      JSON.stringify({
        name: { value: "  ", confidence: 0.9 },
        usn: { value: "X1", confidence: 7 },
        sem: "oops",
      }),
      labels,
    );
    expect(out.name).toEqual({ value: null, confidence: 0 });
    expect(out.usn).toEqual({ value: "X1", confidence: 1 });
    expect(out.sem).toEqual({ value: null, confidence: 0 });
    expect(out.iat).toEqual({ value: null, confidence: 0 });
    expect(() => parseReply("not json", labels)).toThrow();
  });

  it("buildPrompt asks for exact characters and names every label", () => {
    const p = buildPrompt(labels);
    expect(p).toMatch(/character for character/);
    expect(p).toMatch(/do not guess/i);
    expect(labels.every((l) => p.includes(l.label))).toBe(true);
  });

  it("readFields stops when the time budget runs out", async () => {
    let t = 0;
    let calls = 0;
    await expect(
      readFields({
        imageB64: JPEG,
        labels,
        keys: ["a", "b"],
        models: ["m"],
        now: () => t,
        budgetMs: 10_000,
        call: async () => {
          calls++;
          t += 8_000;
          throw httpError(503);
        },
      }),
    ).rejects.toThrow("out of time");
    expect(calls).toBe(1); // 2 s left after the first try: too little for a second
  });

  it("readFields throws GeminiQuotaError only when every attempt was a 429", async () => {
    await expect(
      readFields({
        imageB64: JPEG,
        labels,
        keys: ["a"],
        models: ["m"],
        call: async () => Promise.reject(httpError(429)),
      }),
    ).rejects.toBeInstanceOf(GeminiQuotaError);
  });
});
