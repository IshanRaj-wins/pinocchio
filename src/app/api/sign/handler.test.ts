import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hexToBytes, publicKeyFromSecret, verifySeal } from "@/lib/seal";
import { ISSUER, PUBLIC_ORIGIN } from "@/lib/trust";
import type { SealRegister } from "@/lib/register";
import { RateLimiter } from "@/lib/server/limits";
import { createSignHandler, type SignDeps } from "./handler";
import { checkFields, formatSealId, issueDate } from "./issue";
import { getTemplate } from "@/lib/templates";

// Test-only issuer key. It never leaves this file: the handler only sees it through injected deps.
const SECRET_HEX = "11".repeat(32);
const PASSCODE = "correct-horse-9";
// 20:30 UTC on 5 Dec is 02:00 on 6 Dec in India: the issue date must be the Indian date.
const NOW = new Date("2026-12-05T20:30:00Z");

const VALID_FIELDS = {
  name: "Ananya Rao",
  usn: "1BM23CS042",
  prog: "B.E. Computer Science",
  sem: "5",
  sgpa: "7.20",
  result: "PASS",
};

/** A fake register: sequential numbers, rows kept in memory, optional failures and call counts. */
function fakeRegister(opts: { failNext?: boolean; failAppend?: boolean } = {}) {
  let seq = 0;
  const rows: {
    sealId: string;
    payloadHash: string;
    kid: string;
    issuedAt: Date;
  }[] = [];
  const calls = { nextSealNo: 0, append: 0 };
  const register: SealRegister = {
    async nextSealNo() {
      calls.nextSealNo++;
      if (opts.failNext)
        throw new Error("connection refused by db.example.internal");
      seq += 1;
      return seq;
    },
    async append(entry) {
      calls.append++;
      if (opts.failAppend) throw new Error("insert refused");
      rows.push(entry);
    },
  };
  return { register, rows, calls };
}

function makeDeps(
  register: SealRegister,
  overrides: Partial<SignDeps> & {
    secretHex?: string;
    pinnedSecretHex?: string;
  } = {},
): SignDeps {
  const secretHex = overrides.secretHex ?? SECRET_HEX;
  const pinnedSecretHex = overrides.pinnedSecretHex ?? SECRET_HEX;
  return {
    issuer:
      overrides.issuer ??
      (() => ({
        passcode: PASSCODE,
        kid: ISSUER.kid,
        secretKeyHex: secretHex,
      })),
    trustedKeys: {
      [ISSUER.kid]: {
        publicKey: publicKeyFromSecret(hexToBytes(pinnedSecretHex)),
        issuer: ISSUER.iss,
      },
    },
    register: () => register,
    now: () => NOW,
    limiter: overrides.limiter ?? new RateLimiter(100, 60_000),
  };
}

function post(body: unknown): Request {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return new Request("https://pinocchio-seal.test/api/sign", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: text,
  });
}

describe("POST /api/sign", () => {
  it("gives 429 over the limit, before the passcode is looked at", async () => {
    const fake = fakeRegister();
    const POST = createSignHandler(
      makeDeps(fake.register, { limiter: new RateLimiter(1, 60_000) }),
    );
    expect((await POST(post({}))).status).toBe(401);
    const second = await POST(
      post({ passcode: PASSCODE, tpl: "mc-v1", fields: VALID_FIELDS }),
    );
    expect(second.status).toBe(429);
    expect(fake.calls.nextSealNo).toBe(0);
  });

  it("gives 401 with no passcode or a wrong one, and touches nothing", async () => {
    const fake = fakeRegister();
    const POST = createSignHandler(makeDeps(fake.register));

    const missing = await POST(post({ tpl: "mc-v1", fields: VALID_FIELDS }));
    expect(missing.status).toBe(401);
    expect((await missing.json()).error).toBe("unauthorized");

    const wrong = await POST(
      post({ passcode: "wrong-passcode", tpl: "mc-v1", fields: VALID_FIELDS }),
    );
    expect(wrong.status).toBe(401);

    const notAString = await POST(
      post({ passcode: 12345, tpl: "mc-v1", fields: VALID_FIELDS }),
    );
    expect(notAString.status).toBe(401);

    expect(fake.calls.nextSealNo).toBe(0);
    expect(fake.rows).toHaveLength(0);
  });

  it("gives 400 for a body that is not JSON, and for fields that break the template rules", async () => {
    const fake = fakeRegister();
    const POST = createSignHandler(makeDeps(fake.register));

    const notJson = await POST(post("{not json"));
    expect(notJson.status).toBe(400);

    const badUsn = await POST(
      post({
        passcode: PASSCODE,
        tpl: "mc-v1",
        fields: { ...VALID_FIELDS, usn: "bm23cs042" },
      }),
    );
    expect(badUsn.status).toBe(400);
    expect((await badUsn.json()).message).toMatch(/^USN: /);

    const badSgpa = await POST(
      post({
        passcode: PASSCODE,
        tpl: "mc-v1",
        fields: { ...VALID_FIELDS, sgpa: "7.2" },
      }),
    );
    expect(badSgpa.status).toBe(400);

    const extraKey = await POST(
      post({
        passcode: PASSCODE,
        tpl: "mc-v1",
        fields: { ...VALID_FIELDS, grade: "A" },
      }),
    );
    expect(extraKey.status).toBe(400);

    expect(fake.calls.nextSealNo).toBe(0);
  });

  it("issues a seal the verifier accepts, with the Indian issue date and the next number", async () => {
    const fake = fakeRegister();
    const POST = createSignHandler(makeDeps(fake.register));

    const res = await POST(
      post({ passcode: PASSCODE, tpl: "mc-v1", fields: VALID_FIELDS }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.id).toBe("BMSCE-2026-000001");
    expect(body.seal.startsWith("M1.")).toBe(true);
    expect(body.url).toBe(`${PUBLIC_ORIGIN}/v#${body.seal}`);
    expect(body.registered).toBe(true);

    const verified = verifySeal(body.seal, makeDeps(fake.register).trustedKeys);
    expect(verified.status).toBe("valid");
    expect(verified.payload).toMatchObject({
      v: "1",
      kid: ISSUER.kid,
      iss: ISSUER.iss,
      typ: "marks-card",
      tpl: "mc-v1",
      id: "BMSCE-2026-000001",
      iat: "2026-12-06",
      f: VALID_FIELDS,
    });
  });

  it("registers the hash of the canonical payload, computed independently, with the issue time", async () => {
    const fake = fakeRegister();
    const POST = createSignHandler(makeDeps(fake.register));
    await POST(
      post({ passcode: PASSCODE, tpl: "mc-v1", fields: VALID_FIELDS }),
    );

    // Canonical form (sorted keys, no spaces), written out by hand from the payload above.
    const canonical =
      '{"f":{"name":"Ananya Rao","prog":"B.E. Computer Science","result":"PASS","sem":"5","sgpa":"7.20","usn":"1BM23CS042"},' +
      '"iat":"2026-12-06","id":"BMSCE-2026-000001","iss":"BMS College of Engineering",' +
      '"kid":"bmsce-2026","tpl":"mc-v1","typ":"marks-card","v":"1"}';
    expect(fake.rows).toHaveLength(1);
    expect(fake.rows[0]).toMatchObject({
      sealId: "BMSCE-2026-000001",
      kid: "bmsce-2026",
      issuedAt: NOW,
    });
    expect(fake.rows[0].payloadHash).toBe(
      createHash("sha256").update(canonical, "utf8").digest("hex"),
    );
  });

  it("gives each certificate the next number", async () => {
    const fake = fakeRegister();
    const POST = createSignHandler(makeDeps(fake.register));
    await POST(
      post({ passcode: PASSCODE, tpl: "mc-v1", fields: VALID_FIELDS }),
    );
    const second = await POST(
      post({
        passcode: PASSCODE,
        tpl: "mc-v1",
        fields: { ...VALID_FIELDS, name: "Ravi Kumar" },
      }),
    );
    expect((await second.json()).id).toBe("BMSCE-2026-000002");
    expect(fake.rows.map((r) => r.sealId)).toEqual([
      "BMSCE-2026-000001",
      "BMSCE-2026-000002",
    ]);
  });

  it("trims the typed values before sealing them", async () => {
    const fake = fakeRegister();
    const POST = createSignHandler(makeDeps(fake.register));
    const res = await POST(
      post({
        passcode: PASSCODE,
        tpl: "mc-v1",
        fields: { ...VALID_FIELDS, name: "  Ananya Rao  " },
      }),
    );
    const body = await res.json();
    const verified = verifySeal(body.seal, makeDeps(fake.register).trustedKeys);
    expect(verified.payload?.f.name).toBe("Ananya Rao");
  });

  it("still issues the certificate, marked not listed, when the register write fails", async () => {
    const fake = fakeRegister({ failAppend: true });
    const POST = createSignHandler(makeDeps(fake.register));
    const res = await POST(
      post({ passcode: PASSCODE, tpl: "mc-v1", fields: VALID_FIELDS }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.registered).toBe(false);
    expect(
      verifySeal(body.seal, makeDeps(fake.register).trustedKeys).status,
    ).toBe("valid");
  });

  it("gives 500 with a generic message when the register cannot number the certificate, and signs nothing", async () => {
    const fake = fakeRegister({ failNext: true });
    const POST = createSignHandler(makeDeps(fake.register));
    const res = await POST(
      post({ passcode: PASSCODE, tpl: "mc-v1", fields: VALID_FIELDS }),
    );
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe("server_error");
    expect(JSON.stringify(body)).not.toContain("db.example.internal");
    expect(fake.rows).toHaveLength(0);
  });

  it("gives 500 when the issuer key is not the one pinned for this kid", async () => {
    const fake = fakeRegister();
    const POST = createSignHandler(
      makeDeps(fake.register, {
        secretHex: "22".repeat(32),
        pinnedSecretHex: SECRET_HEX,
      }),
    );
    const res = await POST(
      post({ passcode: PASSCODE, tpl: "mc-v1", fields: VALID_FIELDS }),
    );
    expect(res.status).toBe(500);
    expect(fake.calls.nextSealNo).toBe(0);
  });

  it("gives 500 when the server is not configured, without naming the missing variable values", async () => {
    const fake = fakeRegister();
    const POST = createSignHandler(
      makeDeps(fake.register, {
        issuer: () => {
          throw new Error(
            "Missing or invalid environment variable: PINOCCHIO_ISSUER_PASSCODE",
          );
        },
      }),
    );
    const res = await POST(
      post({ passcode: PASSCODE, tpl: "mc-v1", fields: VALID_FIELDS }),
    );
    expect(res.status).toBe(500);
    expect(fake.calls.nextSealNo).toBe(0);
  });
});

describe("issuing rules", () => {
  it("formats certificate numbers as BMSCE-2026-<6 digits>, within 1..999999", () => {
    expect(formatSealId(1)).toBe("BMSCE-2026-000001");
    expect(formatSealId(42)).toBe("BMSCE-2026-000042");
    expect(formatSealId(999_999)).toBe("BMSCE-2026-999999");
    expect(() => formatSealId(0)).toThrow(RangeError);
    expect(() => formatSealId(1_000_000)).toThrow(RangeError);
    expect(() => formatSealId(1.5)).toThrow(RangeError);
  });

  it("takes the issue date in India: 18:00 UTC on 5 Dec is still 5 Dec, 20:30 UTC is 6 Dec", () => {
    expect(issueDate(new Date("2026-12-05T18:00:00Z"))).toBe("2026-12-05"); // 23:30 IST
    expect(issueDate(new Date("2026-12-05T20:30:00Z"))).toBe("2026-12-06"); // 02:00 IST
  });

  it("names the first field that breaks its rule, in the words on the paper", () => {
    const t = getTemplate("mc-v1");
    if (!t) throw new Error("mc-v1 missing");
    expect(checkFields(t, VALID_FIELDS)).toBeNull();
    expect(checkFields(t, { ...VALID_FIELDS, sem: "9" })).toBe(
      "Semester: use a form like 5.",
    );
    expect(checkFields(t, { ...VALID_FIELDS, result: "pass" })).toBe(
      "Result: use a form like PASS.",
    );
  });
});
