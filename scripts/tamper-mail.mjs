// Makes the "forged" copy of a real email for the Mail Seal test: changes ONE character inside the
// base64 block of its first PDF attachment and writes the result to a new file.
//
//   node scripts/tamper-mail.mjs "C:/Users/you/Downloads/offer.eml" "C:/Users/you/Downloads/offer-forged.eml"
//
// Nothing is sent anywhere. Real mail is private, so the copy may not be written inside the repository.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function stop(message) {
  console.error(message);
  process.exit(1);
}

const [input, output] = process.argv.slice(2);
if (!input || !output)
  stop("Usage: node scripts/tamper-mail.mjs <in.eml> <out.eml>");

const inside = relative(REPO, resolve(output));
if (!inside.startsWith("..") && !isAbsolute(inside))
  stop(
    "Write the copy outside the repository: a real email must never be committed.",
  );
if (resolve(input) === resolve(output)) stop("Give the copy a different name.");

// latin1 maps every byte to one character and back, so nothing else in the file changes.
const text = readFileSync(input).toString("latin1");

/** Index of the character to change: in the middle of the first base64 body whose part headers name a PDF. */
function findTarget(source) {
  const encoding = /^content-transfer-encoding:[ \t]*base64[ \t]*$/gim;
  for (let m = encoding.exec(source); m; m = encoding.exec(source)) {
    const blank = /\r?\n\r?\n/g;
    blank.lastIndex = m.index;
    const end = blank.exec(source);
    if (!end) continue;
    // The part's headers: from the boundary or blank line before this header to the blank line after it.
    const above = source.slice(0, m.index);
    const start = Math.max(
      above.lastIndexOf("\n--"),
      above.lastIndexOf("\n\r\n"),
      above.lastIndexOf("\n\n"),
    );
    const headers = source.slice(Math.max(start, 0), end.index);
    if (!/application\/pdf|\.pdf\b/i.test(headers)) continue;

    const bodyAt = end.index + end[0].length;
    const body = /^(?:[A-Za-z0-9+/]+={0,2}\r?\n?)+/.exec(source.slice(bodyAt));
    if (!body) continue;
    // Stay clear of the end, where "=" padding lives.
    let at = bodyAt + Math.floor(body[0].length / 2);
    while (at > bodyAt && !/[A-Za-z0-9+/]/.test(source[at])) at--;
    return at;
  }
  return -1;
}

const at = findTarget(text);
if (at < 0)
  stop(
    "This file has no base64 PDF attachment. Pick an email that carries a PDF.",
  );

const changed =
  text.slice(0, at) + (text[at] === "A" ? "B" : "A") + text.slice(at + 1);
writeFileSync(output, Buffer.from(changed, "latin1"), { flag: "wx" });
console.log(`Wrote ${output}: one character of the PDF changed (byte ${at}).`);
