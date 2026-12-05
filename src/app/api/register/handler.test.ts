import { describe, expect, it } from "vitest";
import type { RegisterRow } from "@/lib/register";
import { createRegisterHandler } from "./handler";

const NOW = new Date("2026-12-05T07:00:00Z");

const ROW: RegisterRow = {
  seq: 1,
  seal_id: "BMSCE-2026-000001",
  payload_hash: "b".repeat(64),
  kid: "bmsce-2026",
  issued_at: "2026-12-05T06:30:00.123+00:00",
  prev_hash: "0".repeat(64),
  entry_hash: "c".repeat(64),
  revoked_at: null,
  revoke_reason: null,
};

describe("GET /api/register", () => {
  it("returns the whole snapshot, uncached", async () => {
    const GET = createRegisterHandler({
      rows: async () => [ROW],
      now: () => NOW,
    });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({
      head: "c".repeat(64),
      count: 1,
      generated_at: "2026-12-05T07:00:00.000Z",
      entries: [{ ...ROW, issued_at: "2026-12-05T06:30:00.123Z" }],
    });
  });

  it("takes no argument, so it cannot look up a single certificate", () => {
    const GET = createRegisterHandler({ rows: async () => [], now: () => NOW });
    expect(GET.length).toBe(0);
  });

  it("gives 500 with a generic message when the database fails", async () => {
    const GET = createRegisterHandler({
      rows: async () => {
        throw new Error("connection refused by db.example.internal");
      },
      now: () => NOW,
    });
    const res = await GET();
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe("server_error");
    expect(JSON.stringify(body)).not.toContain("db.example.internal");
  });
});
