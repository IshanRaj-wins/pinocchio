import { spawn } from "node:child_process";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkFields } from "@/app/api/sign/issue";
import { SignRequest } from "@/lib/contracts";
import { MC_V1 } from "@/lib/templates";

const SCRIPT = fileURLToPath(
  new URL("../scripts/seed-demo.mjs", import.meta.url),
);
const PASSCODE = "stub-passcode-1";

/** Runs the real script. Its env holds only what is given, never this machine's passcode. */
function run(args: string[], env: Record<string, string>) {
  return new Promise<{ code: number | null; out: string; err: string }>(
    (resolve) => {
      const child = spawn(process.execPath, [SCRIPT, ...args], {
        env: { PATH: process.env.PATH, ...env } as unknown as NodeJS.ProcessEnv,
      });
      let out = "";
      let err = "";
      child.stdout.on("data", (d) => (out += d));
      child.stderr.on("data", (d) => (err += d));
      child.on("close", (code) => resolve({ code, out, err }));
    },
  );
}

/** A stub /api/sign that applies the real contract and template rules to what the script sends. */
async function stubIssuer(status = 200) {
  const received: SignRequest[] = [];
  const problems: string[] = [];
  const server = createServer((req, res) => {
    let text = "";
    req.on("data", (d) => (text += d));
    req.on("end", () => {
      res.setHeader("content-type", "application/json");
      if (status !== 200) {
        res.statusCode = status;
        res.end(
          JSON.stringify({ error: "unauthorized", message: "Wrong passcode." }),
        );
        return;
      }
      const parsed = SignRequest.safeParse(JSON.parse(text));
      if (!parsed.success) problems.push(parsed.error.message);
      else {
        const problem = checkFields(MC_V1, parsed.data.fields);
        if (problem) problems.push(problem);
        received.push(parsed.data);
      }
      const n = received.length;
      res.end(
        JSON.stringify({
          id: `BMSCE-2026-00000${n}`,
          seal: `M1.stub${n}.sig`,
          url: `https://example.test/v#M1.stub${n}.sig`,
          registered: true,
        }),
      );
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { base, received, problems, close: () => server.close() };
}

describe("scripts/seed-demo.mjs", () => {
  it("issues six valid certificates, one of them Ananya Rao with SGPA 7.20, and prints their /c URLs", async () => {
    const stub = await stubIssuer();
    const result = await run([stub.base], {
      PINOCCHIO_ISSUER_PASSCODE: PASSCODE,
    });
    stub.close();
    expect(result.code).toBe(0);
    expect(stub.problems).toEqual([]);
    expect(stub.received).toHaveLength(6);
    expect(stub.received.every((r) => r.passcode === PASSCODE)).toBe(true);
    expect(new Set(stub.received.map((r) => r.fields.usn)).size).toBe(6);
    expect(stub.received.map((r) => r.fields)).toContainEqual(
      expect.objectContaining({ name: "Ananya Rao", sgpa: "7.20" }),
    );
    for (let n = 1; n <= 6; n++) {
      expect(result.out).toContain(`${stub.base}/c#M1.stub${n}.sig`);
    }
    expect(result.out + result.err).not.toContain(PASSCODE);
  });

  it("stops at the first refusal and exits non-zero", async () => {
    const stub = await stubIssuer(401);
    const result = await run([stub.base], {
      PINOCCHIO_ISSUER_PASSCODE: PASSCODE,
    });
    stub.close();
    expect(result.code).toBe(1);
    expect(result.err).toContain("Wrong passcode.");
    expect(result.err + result.out).not.toContain(PASSCODE);
  });

  it("refuses to run without a target address or a passcode", async () => {
    const noBase = await run([], { PINOCCHIO_ISSUER_PASSCODE: PASSCODE });
    expect(noBase.code).toBe(2);
    expect(noBase.err).toContain("Usage:");

    const noPass = await run(["https://example.test"], {});
    expect(noPass.code).toBe(2);
    expect(noPass.err).toContain("PINOCCHIO_ISSUER_PASSCODE");
  });

  it("will not send the passcode over plain http to another machine", async () => {
    const result = await run(["http://example.test"], {
      PINOCCHIO_ISSUER_PASSCODE: PASSCODE,
    });
    expect(result.code).toBe(2);
    expect(result.err).toContain("https");
  });
});
