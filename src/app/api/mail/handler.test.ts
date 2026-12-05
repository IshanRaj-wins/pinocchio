import { describe, expect, it } from "vitest";
import { createMailHandler } from "./handler";
import { MAX_EML_BYTES } from "@/lib/mail/limits";
import { RateLimiter } from "@/lib/server/limits";

const post = (body: BodyInit, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api/mail", { method: "POST", body, headers });

// Unsigned, so the real verifier needs no DNS.
const UNSIGNED = [
  "From: HR <hr@acme-hr.example>",
  "Subject: Offer",
  "",
  "Hello",
  "",
].join("\r\n");

describe("POST /api/mail", () => {
  const POST = createMailHandler();

  it("answers with the contract shape and asks nobody to cache it", async () => {
    const res = await POST(post(UNSIGNED));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toMatchObject({
      verdict: "cant-tell",
      from: { address: "hr@acme-hr.example", domain: "acme-hr.example" },
      subject: "Offer",
      signatures: [],
      best: null,
      attachments: [],
    });
  });

  it("refuses an empty body", async () => {
    const res = await POST(post(""));
    expect(res.status).toBe(400);
  });

  it("refuses a file that is not an email, saying what to upload", async () => {
    const res = await POST(post("%PDF-1.4 not an email"));
    expect(res.status).toBe(400);
    expect((await res.json()).message).toMatch(/\.eml/);
  });

  it("refuses a body over the limit", async () => {
    const res = await POST(post(new Uint8Array(MAX_EML_BYTES + 1)));
    expect(res.status).toBe(413);
    expect((await res.json()).error).toBe("too_large");
  });

  it("refuses on the declared length alone", async () => {
    const res = await POST(
      post(UNSIGNED, { "content-length": String(MAX_EML_BYTES + 1) }),
    );
    expect(res.status).toBe(413);
  });

  it("gives a plain 500 when verification breaks, leaking nothing", async () => {
    const broken = createMailHandler({
      limiter: new RateLimiter(100, 60_000),
      verify: async () => {
        throw new Error("secret detail from the message");
      },
    });
    const res = await broken(post(UNSIGNED));
    expect(res.status).toBe(500);
    expect(await res.text()).not.toMatch(/secret detail/);
  });

  it("gives 429 once one IP is over the limit", async () => {
    let checked = 0;
    const limited = createMailHandler({
      limiter: new RateLimiter(1, 60_000),
      verify: async () => {
        checked++;
        throw new Error("not reached twice");
      },
    });
    await limited(post(UNSIGNED));
    const second = await limited(post(UNSIGNED));
    expect(second.status).toBe(429);
    expect((await second.json()).error).toBe("rate_limited");
    expect(checked).toBe(1);
  });
});
