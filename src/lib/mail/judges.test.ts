import { execFile } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";
import { checkFields } from "@/app/api/sign/issue";
import { MC_V1 } from "@/lib/templates";

const run = promisify(execFile);
const SCRIPT = resolve("scripts/issue-judges.mjs");
const PASSCODE = "stub-passcode-1";
const closers: (() => void)[] = [];
afterEach(() => closers.splice(0).forEach((close) => close()));

/** A stand-in issuer that records what it was asked to sign. */
async function stubIssuer() {
  const asked: { fields: Record<string, string> }[] = [];
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", () => {
      asked.push(JSON.parse(body));
      res.setHeader("content-type", "application/json");
      res.end(
        JSON.stringify({
          id: `X-${asked.length}`,
          seal: "M1.a.b",
          registered: true,
        }),
      );
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  closers.push(() => server.close());
  const { port } = server.address() as AddressInfo;
  return { base: `http://127.0.0.1:${port}`, asked };
}

function names(text: string): string {
  const file = join(mkdtempSync(join(tmpdir(), "judges-")), "judges.txt");
  writeFileSync(file, text);
  return file;
}

const script = (args: string[]) =>
  run(process.execPath, [SCRIPT, ...args], {
    env: { ...process.env, PINOCCHIO_ISSUER_PASSCODE: PASSCODE },
  });

describe("scripts/issue-judges.mjs", () => {
  it("only lists what it would sign until --issue is given", async () => {
    const stub = await stubIssuer();
    const { stdout } = await script([
      stub.base,
      names("Dr. Asha Rao\n\nVikram Sen\n"),
    ]);
    expect(stub.asked).toHaveLength(0);
    expect(stdout).toMatch(/Dr\. Asha Rao/);
    expect(stdout).toMatch(/Nothing was signed/);
  });

  it("with --issue signs one valid certificate per name and prints its page", async () => {
    const stub = await stubIssuer();
    const { stdout } = await script([
      stub.base,
      names("Dr. Asha Rao\r\nVikram Sen\r\n"),
      "--issue",
    ]);
    expect(stub.asked.map((a) => a.fields.name)).toEqual([
      "Dr. Asha Rao",
      "Vikram Sen",
    ]);
    for (const a of stub.asked) expect(checkFields(MC_V1, a.fields)).toBeNull();
    expect(new Set(stub.asked.map((a) => a.fields.usn)).size).toBe(2);
    expect(stdout).toContain(`${stub.base}/c#M1.a.b`);
    expect(stdout).not.toContain(PASSCODE);
  });

  it("signs nothing if any name cannot be printed", async () => {
    const stub = await stubIssuer();
    await expect(
      script([
        stub.base,
        names("Vikram Sen\nA very long name that cannot fit on the card\n"),
        "--issue",
      ]),
    ).rejects.toThrow(/line 2/);
    expect(stub.asked).toHaveLength(0);
  });
});
