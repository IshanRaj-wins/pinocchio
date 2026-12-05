// Issues six demo certificates through POST /api/sign and prints their printable /c URLs.
//
//   node --env-file=.env.local scripts/seed-demo.mjs https://pinocchio-seal.vercel.app
//
// The register is append-only: every run adds six entries that cannot be deleted, only revoked.
// The names are made up; /c prints "SPECIMEN · Pinocchio demo" on every certificate.

const DEMO = [
  ["Ananya Rao", "1BM23CS042", "B.E. Computer Science", "5", "7.20"],
  ["Rahul Shetty", "1BM23CS117", "B.E. Computer Science", "5", "8.45"],
  ["Meera Iyer", "1BM23IS028", "B.E. Information Science", "5", "9.10"],
  ["Arjun Nair", "1BM22EC054", "B.E. Electronics & Comm.", "7", "6.85"],
  ["Sana Fathima", "1BM24AI019", "B.E. AI and Machine Learning", "3", "8.90"],
  ["Vikram Gowda", "1BM23ME061", "B.E. Mechanical Engineering", "5", "7.65"],
].map(([name, usn, prog, sem, sgpa]) => ({
  name,
  usn,
  prog,
  sem,
  sgpa,
  result: "PASS",
}));

function usage(message) {
  console.error(message);
  console.error(
    "Usage: node --env-file=.env.local scripts/seed-demo.mjs <app address>",
  );
  process.exit(2);
}

function readTarget(arg) {
  if (!arg) usage("No app address given.");
  let url;
  try {
    url = new URL(arg);
  } catch {
    usage(`Not a web address: ${arg}`);
  }
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) {
    usage("Use https. Plain http is allowed only for localhost.");
  }
  return url.origin;
}

async function issue(base, passcode, fields) {
  const res = await fetch(`${base}/api/sign`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ passcode, tpl: "mc-v1", fields }),
    signal: AbortSignal.timeout(20_000),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.seal) {
    throw new Error(`HTTP ${res.status}: ${body?.message ?? "no reply body"}`);
  }
  return body;
}

const base = readTarget(process.argv[2]);
const passcode = process.env.PINOCCHIO_ISSUER_PASSCODE;
if (!passcode) usage("PINOCCHIO_ISSUER_PASSCODE is not set.");

let unlisted = 0;
for (const [i, fields] of DEMO.entries()) {
  let issued;
  try {
    issued = await issue(base, passcode, fields);
  } catch (e) {
    console.error(
      `Stopped at ${fields.name} after ${i} of ${DEMO.length}: ${e.message}`,
    );
    process.exitCode = 1;
    break;
  }
  if (!issued.registered) unlisted++;
  console.log(
    `${issued.id}  ${fields.name}  SGPA ${fields.sgpa}  ${issued.registered ? "listed" : "NOT LISTED"}`,
  );
  console.log(`  ${base}/c#${issued.seal}`);
}
if (unlisted > 0) {
  console.error(`${unlisted} certificate(s) were signed but not listed.`);
  process.exitCode = 1;
}
