import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { verifyMail } from "./verify";

const run = promisify(execFile);
const SCRIPT = resolve("scripts/tamper-mail.mjs");
const GENUINE = resolve("public/mail-demo/1-genuine.eml");
const scratch = () => mkdtempSync(join(tmpdir(), "tamper-"));

describe("scripts/tamper-mail.mjs", () => {
  it("changes the PDF by one character, so a genuine mail reads as changed", async () => {
    const out = join(scratch(), "tampered.eml");
    await run(process.execPath, [SCRIPT, GENUINE, out]);
    const before = readFileSync(GENUINE);
    const after = readFileSync(out);
    expect(after.length).toBe(before.length);
    expect(after.filter((byte, i) => byte !== before[i])).toHaveLength(1);
    const [was, now] = [await verifyMail(before), await verifyMail(after)];
    expect(was.verdict).toBe("unchanged");
    expect(now.verdict).toBe("changed");
    expect(now.attachments[0].sha256).not.toBe(was.attachments[0].sha256);
  });

  it("writes nothing for a mail without a PDF", async () => {
    const dir = scratch();
    const plain = join(dir, "plain.eml");
    writeFileSync(plain, "From: a@b.example\r\nSubject: x\r\n\r\nhello\r\n");
    const out = join(dir, "out.eml");
    await expect(run(process.execPath, [SCRIPT, plain, out])).rejects.toThrow(
      /no base64 PDF/,
    );
    expect(existsSync(out)).toBe(false);
  });

  it("refuses to write the copy inside the repository", async () => {
    const out = resolve("tampered-real-mail.eml");
    await expect(run(process.execPath, [SCRIPT, GENUINE, out])).rejects.toThrow(
      /outside the repository/,
    );
    expect(existsSync(out)).toBe(false);
  });
});
