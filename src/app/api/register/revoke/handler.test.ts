import { describe, expect, it } from "vitest";
import { RateLimiter } from "@/lib/server/limits";
import { createRevokeHandler, type RevokeDeps } from "./handler";

const PASSCODE = "correct-horse-9";
const NOW = new Date("2026-12-05T10:00:00Z");
const BODY = {
  passcode: PASSCODE,
  seal_id: "BMSCE-2026-000001",
  reason: "Issued in error",
};

function setup(overrides: Partial<RevokeDeps> = {}) {
  const calls: { sealId: string; reason: string; at: Date }[] = [];
  const deps: RevokeDeps = {
    passcode: () => PASSCODE,
    revoke: async (sealId, reason, at) => {
      calls.push({ sealId, reason, at });
      return "revoked";
    },
    now: () => NOW,
    limiter: new RateLimiter(100, 60_000),
    ...overrides,
  };
  return { POST: createRevokeHandler(deps), calls };
}

const post = (body: unknown, ip = "203.0.113.7") =>
  new Request("https://pinocchio-seal.test/api/register/revoke", {
    method: "POST",
    headers: { "content-type": "application/json", "x-real-ip": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

describe("POST /api/register/revoke", () => {
  it("revokes with the passcode and answers with the time", async () => {
    const { POST, calls } = setup();
    const res = await POST(post(BODY));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      seal_id: "BMSCE-2026-000001",
      revoked_at: "2026-12-05T10:00:00.000Z",
    });
    expect(calls).toEqual([
      { sealId: "BMSCE-2026-000001", reason: "Issued in error", at: NOW },
    ]);
  });

  it("gives 401 with no passcode or a wrong one, whatever else is sent", async () => {
    const { POST, calls } = setup();
    for (const body of [
      {},
      { seal_id: "x" },
      { ...BODY, passcode: "wrong-one" },
      { ...BODY, passcode: 42 },
    ]) {
      expect((await POST(post(body))).status).toBe(401);
    }
    expect(calls).toHaveLength(0);
  });

  it("gives 400 for a body that is not JSON or has no usable reason", async () => {
    const { POST, calls } = setup();
    expect((await POST(post("{nope"))).status).toBe(400);
    expect((await POST(post({ ...BODY, reason: " " }))).status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it("says when the number is not listed, and when it was already revoked", async () => {
    const missing = await setup({ revoke: async () => "not-found" }).POST(
      post(BODY),
    );
    expect(missing.status).toBe(404);
    const again = await setup({ revoke: async () => "already-revoked" }).POST(
      post(BODY),
    );
    expect(again.status).toBe(400);
    expect((await again.json()).message).toMatch(/already revoked/i);
  });

  it("gives 429 once one IP is over the limit, even with the right passcode", async () => {
    const { POST, calls } = setup({ limiter: new RateLimiter(2, 60_000) });
    await POST(post({ ...BODY, passcode: "guess-1" }));
    await POST(post({ ...BODY, passcode: "guess-2" }));
    const third = await POST(post(BODY));
    expect(third.status).toBe(429);
    expect((await third.json()).error).toBe("rate_limited");
    expect(calls).toHaveLength(0);
    expect((await POST(post(BODY, "203.0.113.8"))).status).toBe(200);
  });

  it("gives a generic 500 when the database fails", async () => {
    const { POST } = setup({
      revoke: async () => {
        throw new Error("connection refused by db.example.internal");
      },
    });
    const res = await POST(post(BODY));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("internal");
  });
});
