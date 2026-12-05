// The committed sample emails, checked with the app's own resolver. Their keys are built in, so no network.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEMO_SAMPLES, isDemoDomain } from "./demo";
import { verifyMail } from "./verify";

const read = (file: string) =>
  readFileSync(join(process.cwd(), "public", "mail-demo", file));
const check = (file: string) => verifyMail(read(file));

describe("sample emails", () => {
  it("genuine: signed by the sender's domain and unchanged", async () => {
    const r = await check("1-genuine.eml");
    expect(r.verdict).toBe("unchanged");
    expect(r.best).toMatchObject({
      result: "pass",
      domain: "pinocchio-demo.example",
    });
  });

  it("never words a sample pass as mail a real server sent", async () => {
    const r = await check("1-genuine.eml");
    expect(r.headline).toMatch(/^Sample only, not a real company\./);
    expect(r.headline).not.toMatch(/mail server|Sent by/);
  });

  it("forged: the salary in the PDF was edited after signing", async () => {
    const r = await check("2-forged.eml");
    expect(r.verdict).toBe("changed");
    const pdf = Buffer.from(r.attachments[0].b64!, "base64").toString();
    expect(pdf).toContain("9,00,000");
  });

  it("other signer: another domain signed in the sender's name", async () => {
    const r = await check("3-other-signer.eml");
    expect(r.verdict).toBe("wrong-signer");
    expect(r.best?.domain).toBe("bulkmailer-demo.example");
  });

  it("unsigned: can't tell", async () => {
    const r = await check("4-unsigned.eml");
    expect(r.verdict).toBe("cant-tell");
    expect(r.signatures).toEqual([]);
  });

  it("lists every file with CRLF line endings, as mail servers write them", () => {
    for (const { file } of DEMO_SAMPLES) {
      const text = read(file).toString("latin1");
      expect(text.replace(/\r\n/g, "")).not.toContain("\n");
    }
  });

  it("only treats the two reserved sample domains as built in", () => {
    expect(isDemoDomain("pinocchio-demo.example")).toBe(true);
    expect(isDemoDomain("bulkmailer-demo.example")).toBe(true);
    expect(isDemoDomain("gmail.com")).toBe(false);
    expect(isDemoDomain("x.pinocchio-demo.example")).toBe(false);
  });
});
