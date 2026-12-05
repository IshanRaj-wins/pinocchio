import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { RegisterEntry, RegisterSnapshot } from "@/lib/contracts";
import {
  buildSnapshot,
  entryHash,
  readRegisterRows,
  verifyChain,
  type RegisterRow,
} from "./register";

const GENESIS = "0".repeat(64);

// Expected hashes come from node:crypto and the formula in supabase/schema.sql, not from register.ts.
const sqlHash = (
  prev: string,
  sealId: string,
  payloadHash: string,
  issuedAt: string,
) =>
  createHash("sha256")
    .update("PINOCCHIO-REG1" + prev + sealId + payloadHash + issuedAt, "utf8")
    .digest("hex");

function chain(n: number): RegisterEntry[] {
  const out: RegisterEntry[] = [];
  let prev = GENESIS;
  for (let i = 1; i <= n; i++) {
    const seal_id = `BMSCE-2026-${String(i).padStart(6, "0")}`;
    const payload_hash = createHash("sha256").update(`p${i}`).digest("hex");
    const issued_at = `2026-12-05T06:30:0${i}.123Z`;
    const entry_hash = sqlHash(prev, seal_id, payload_hash, issued_at);
    out.push({
      seq: i,
      seal_id,
      payload_hash,
      kid: "bmsce-2026",
      issued_at,
      prev_hash: prev,
      entry_hash,
      revoked_at: null,
      revoke_reason: null,
    });
    prev = entry_hash;
  }
  return out;
}

function snapshot(entries: RegisterEntry[]): RegisterSnapshot {
  return {
    head: entries.at(-1)?.entry_hash ?? GENESIS,
    count: entries.length,
    generated_at: "2026-12-05T07:00:00.000Z",
    entries,
  };
}

describe("entryHash", () => {
  it("matches the SQL formula in supabase/schema.sql", async () => {
    const [e] = chain(1);
    expect(await entryHash(e)).toBe(e.entry_hash);
  });
});

describe("verifyChain", () => {
  it("accepts an intact chain and ticks every link", async () => {
    const report = await verifyChain(snapshot(chain(3)));
    expect(report.ok).toBe(true);
    expect(report.headOk).toBe(true);
    expect(report.countOk).toBe(true);
    expect(report.links).toEqual([
      { seq: 1, linkOk: true, hashOk: true },
      { seq: 2, linkOk: true, hashOk: true },
      { seq: 3, linkOk: true, hashOk: true },
    ]);
  });

  it("accepts a gap in seq numbers (a refused insert still uses one up)", async () => {
    const entries = chain(2);
    entries[1] = { ...entries[1], seq: 5 };
    expect((await verifyChain(snapshot(entries))).ok).toBe(true);
  });

  it("marks the row whose content was edited", async () => {
    const entries = chain(3);
    entries[1] = { ...entries[1], payload_hash: "a".repeat(64) };
    const report = await verifyChain(snapshot(entries));
    expect(report.ok).toBe(false);
    expect(report.links.map((l) => l.hashOk)).toEqual([true, false, true]);
  });

  it("breaks the link after a removed row", async () => {
    const [a, , c] = chain(3);
    const report = await verifyChain(snapshot([a, c]));
    expect(report.ok).toBe(false);
    expect(report.links.map((l) => l.linkOk)).toEqual([true, false]);
  });

  it("rejects a first row that does not start at genesis", async () => {
    const [, b] = chain(2);
    const report = await verifyChain(snapshot([b]));
    expect(report.links[0].linkOk).toBe(false);
    expect(report.ok).toBe(false);
  });

  it("rejects a head or count that does not match the rows", async () => {
    const entries = chain(3);
    const cut = { ...snapshot(entries), entries: entries.slice(0, 2) };
    const report = await verifyChain(cut);
    expect(report.headOk).toBe(false);
    expect(report.countOk).toBe(false);
    expect(report.ok).toBe(false);
  });

  it("accepts an empty register whose head is genesis", async () => {
    expect((await verifyChain(snapshot([]))).ok).toBe(true);
  });
});

describe("buildSnapshot", () => {
  it("rewrites database timestamps into the hashed form and sets the head", async () => {
    const entries = chain(2);
    // What PostgREST returns for a timestamptz.
    const rows: RegisterRow[] = entries.map((e) => ({
      ...e,
      issued_at: e.issued_at.replace("Z", "+00:00"),
    }));
    const snap = buildSnapshot(rows, new Date("2026-12-05T07:00:00Z"));
    expect(snap.entries.map((e) => e.issued_at)).toEqual(
      entries.map((e) => e.issued_at),
    );
    expect(snap.head).toBe(entries[1].entry_hash);
    expect(snap.count).toBe(2);
    expect(snap.generated_at).toBe("2026-12-05T07:00:00.000Z");
    expect((await verifyChain(snap)).ok).toBe(true);
  });

  it("pads a timestamp whose milliseconds the database trimmed", () => {
    const [e] = chain(1);
    const snap = buildSnapshot(
      [
        {
          ...e,
          issued_at: "2026-12-05T06:30:01.5+00:00",
          revoked_at: "2026-12-05T06:40:00+00:00",
          revoke_reason: "Issued in error",
        },
      ],
      new Date("2026-12-05T07:00:00Z"),
    );
    expect(snap.entries[0].issued_at).toBe("2026-12-05T06:30:01.500Z");
    expect(snap.entries[0].revoked_at).toBe("2026-12-05T06:40:00.000Z");
  });

  it("is genesis-headed when empty", () => {
    const snap = buildSnapshot([], new Date("2026-12-05T07:00:00Z"));
    expect(snap).toMatchObject({ head: GENESIS, count: 0, entries: [] });
  });
});

/** Stands in for the Supabase query builder, serving at most `cap` rows per request. */
function fakeDb(rows: RegisterRow[], cap: number, fail = false) {
  return {
    from() {
      let after = 0;
      const query = {
        select: () => query,
        gt: (_col: string, value: number) => {
          after = value;
          return query;
        },
        order: () => query,
        limit: async (n: number) =>
          fail
            ? { data: null, error: { message: "boom" } }
            : {
                data: rows
                  .filter((r) => r.seq > after)
                  .slice(0, Math.min(n, cap)),
                error: null,
              },
      };
      return query;
    },
  } as unknown as Parameters<typeof readRegisterRows>[0];
}

describe("readRegisterRows", () => {
  it("returns every row even when the database caps each reply", async () => {
    const rows = chain(7);
    expect(await readRegisterRows(fakeDb(rows, 3))).toEqual(rows);
  });

  it("throws instead of returning a partial register", async () => {
    await expect(readRegisterRows(fakeDb(chain(2), 3, true))).rejects.toThrow(
      /register read failed/,
    );
  });
});
