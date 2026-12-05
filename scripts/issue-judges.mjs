// A "Certificate of Judging" for each judge, issued through POST /api/sign. The mc-v1 card is reused:
// the programme line says Certificate of Judging (the printed title is still "Statement of Grades").
//
//   node --env-file=.env.local scripts/issue-judges.mjs https://pinocchio-seal.vercel.app judges.txt
//   ... same command with --issue to actually sign. Without it, nothing is signed.
//
// judges.txt: one name per line. Keep it out of the repository. The register is append-only: every
// signed certificate stays listed forever and can only be revoked.
import { readFileSync } from "node:fs";

/** The same rule as the mc-v1 Name field in src/lib/templates.ts. */
const NAME = /^[A-Za-z][A-Za-z .'-]{1,31}$/;

function stop(message) {
  console.error(message);
  process.exit(1);
}

const args = process.argv.slice(2);
const really = args.includes("--issue");
const [address, file] = args.filter((a) => a !== "--issue");
if (!address || !file)
  stop(
    "Usage: node --env-file=.env.local scripts/issue-judges.mjs <app address> <names.txt> [--issue]",
  );

const url = new URL(address);
const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
if (url.protocol !== "https:" && !(url.protocol === "http:" && local))
  stop("Use https. Plain http is allowed only for localhost.");

const lines = readFileSync(file, "utf8")
  .replace(/^\uFEFF/, "")
  .split(/\r?\n/);
const names = [];
for (const [i, line] of lines.entries()) {
  const name = line.trim();
  if (!name) continue;
  // Every name is checked before the first one is signed.
  if (!NAME.test(name))
    stop(
      `line ${i + 1}: use 2 to 32 letters, spaces, . ' or - (nothing was signed).`,
    );
  names.push(name);
}
if (names.length === 0) stop("The file has no names.");

const certificates = names.map((name, i) => ({
  name,
  usn: `JUDGE${String(i + 1).padStart(3, "0")}`,
  prog: "Certificate of Judging",
  sem: "1",
  sgpa: "10.00",
  result: "JUDGE",
}));

if (!really) {
  for (const c of certificates) console.log(`${c.usn}  ${c.name}`);
  console.log(
    `Nothing was signed. Add --issue to sign these ${certificates.length} on ${url.origin}.`,
  );
  process.exit(0);
}

const passcode = process.env.PINOCCHIO_ISSUER_PASSCODE;
if (!passcode) stop("PINOCCHIO_ISSUER_PASSCODE is not set.");

for (const [i, fields] of certificates.entries()) {
  let body;
  try {
    const res = await fetch(`${url.origin}/api/sign`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ passcode, tpl: "mc-v1", fields }),
      signal: AbortSignal.timeout(20_000),
    });
    body = await res.json().catch(() => null);
    if (!res.ok || !body?.seal)
      throw new Error(
        `HTTP ${res.status}: ${body?.message ?? "no reply body"}`,
      );
  } catch (e) {
    console.error(
      `Stopped at line "${fields.name}" after ${i} of ${certificates.length}: ${e.message}`,
    );
    console.error(
      "Check /register before running again, so nobody is issued twice.",
    );
    process.exit(1);
  }
  console.log(
    `${body.id}  ${fields.name}${body.registered ? "" : "  NOT LISTED"}`,
  );
  console.log(`  ${url.origin}/c#${body.seal}`);
}
