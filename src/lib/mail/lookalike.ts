// Domain checks for Mail Seal: free mailboxes, and domains dressed up as a well-known company.
// A lookalike result is a warning for a person to read, never proof of fraud.
import type { MailResponse } from "@/lib/contracts";

/** Brand → the domains it is really known by. Anything else carrying the name gets a warning. */
const BRANDS: Record<string, readonly string[]> = {
  infosys: ["infosys.com"],
  tcs: ["tcs.com"],
  wipro: ["wipro.com"],
  accenture: ["accenture.com"],
  google: ["google.com", "google.co.in"],
  microsoft: ["microsoft.com"],
  amazon: ["amazon.com", "amazon.in", "amazon.co.uk", "amazon.jobs"],
  flipkart: ["flipkart.com"],
  deloitte: ["deloitte.com"],
  cognizant: ["cognizant.com"],
  hcl: ["hcl.com", "hcltech.com"],
  capgemini: ["capgemini.com"],
  ibm: ["ibm.com"],
  oracle: ["oracle.com"],
  zoho: ["zoho.com", "zoho.in", "zohocorp.com"],
};

/** Words scammers glue straight onto a brand ("infosyscareers"). Hyphenated words need no list. */
const GLUED_WORDS = [
  "career",
  "careers",
  "job",
  "jobs",
  "hr",
  "hiring",
  "recruit",
  "recruiting",
  "recruitment",
  "offer",
  "offers",
  "talent",
  "campus",
  "internship",
  "placement",
  "india",
];

const FREE_MAILBOXES = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "outlook.in",
  "hotmail.com",
  "live.com",
  "live.in",
  "msn.com",
  "yahoo.com",
  "yahoo.in",
  "yahoo.co.in",
  "ymail.com",
  "rocketmail.com",
  "icloud.com",
  "me.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "zohomail.com",
  "zohomail.in",
  "rediffmail.com",
  "gmx.com",
  "mail.com",
  "yandex.com",
]);

export const isFreeMailbox = (domain: string): boolean =>
  FREE_MAILBOXES.has(domain.toLowerCase());

/** The part someone registers: "mail.hr.example.co.in" → "example.co.in". A short rule, not the full suffix list. */
export function registrableDomain(domain: string): string {
  const labels = domain.toLowerCase().replace(/\.$/, "").split(".");
  const twoPartEnding =
    labels.length > 2 &&
    labels[labels.length - 1].length === 2 &&
    /^(ac|co|com|edu|gov|net|org|res)$/.test(labels[labels.length - 2]);
  return labels.slice(twoPartEnding ? -3 : -2).join(".");
}

/** Reads the usual character swaps back: g00gle → google, rnicrosoft → microsoft. */
const unswap = (word: string): string =>
  word
    .replace(/rn/g, "m")
    .replace(/vv/g, "w")
    .replace(/0/g, "o")
    .replace(/1/g, "l")
    .replace(/3/g, "e")
    .replace(/5/g, "s");

function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        row[j] + 1,
        next[j - 1] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    row = next;
  }
  return row[b.length];
}

/**
 * How far a word may be from a brand and still count. Short names get less room: two edits from
 * "ibm" would catch "sbi", and two from "oracle" would catch "miracle".
 */
const allowedEdits = (brand: string): number =>
  brand.length >= 7 ? 2 : brand.length >= 5 ? 1 : 0;

const resembles = (word: string, brand: string): boolean =>
  unswap(word) === brand || editDistance(word, brand) <= allowedEdits(brand);

export function findLookalike(domain: string): MailResponse["lookalike"] {
  const full = domain.toLowerCase().replace(/\.$/, "");
  if (!full.includes(".")) return null;
  const registrable = registrableDomain(full);
  if (Object.values(BRANDS).some((list) => list.includes(registrable)))
    return null;

  const label = registrable.split(".")[0];
  const subdomains = full.slice(0, -registrable.length).split(".");
  const words = label.split("-");

  for (const [brand, official] of Object.entries(BRANDS)) {
    const usual = official[0];
    const warn = (why: string) => ({
      brand,
      reason: `${registrable} ${why}. ${brand} usually writes from ${usual}.`,
    });
    if (label === brand) return warn("uses the name on a different ending");
    if (words.length > 1 && words.some((w) => resembles(w, brand)))
      return warn("adds extra words to the name");
    if (GLUED_WORDS.some((w) => label === brand + w || label === w + brand))
      return warn("adds extra words to the name");
    if (resembles(label, brand)) return warn("is spelled almost like the name");
    if (subdomains.includes(brand))
      return warn(`only puts "${brand}" in front of another domain`);
  }
  return null;
}
