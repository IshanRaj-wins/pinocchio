// Mail Seal reference: prove an emailed PDF came unchanged from a domain's mail server (DKIM).
// Offline test with a fake DNS resolver. In the app, use the default resolver (real DNS).
// Run: node dkim-test.mjs
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { dkimSign, dkimVerify } from 'mailauth';
import { simpleParser } from 'mailparser';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const pubB64 = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
const DOMAIN = 'acme-careers.example';
const SELECTOR = 'mail2026';

// Fake DNS: only our test key exists.
const resolver = async (name, rr) => {
  if (rr === 'TXT' && name === `${SELECTOR}._domainkey.${DOMAIN}`) return [[`v=DKIM1; k=rsa; p=${pubB64}`]];
  const e = new Error('not found'); e.code = 'ENOTFOUND'; throw e;
};

const pdfBytes = Buffer.from('%PDF-1.4\n% Offer letter: CTC 6,00,000 INR\n%%EOF\n');
const raw = [
  `From: HR <hr@${DOMAIN}>`, 'To: student@example.org', 'Subject: Your offer letter',
  'Date: Thu, 03 Dec 2026 10:00:00 +0530', 'Message-ID: <offer-1@acme-careers.example>',
  'MIME-Version: 1.0', 'Content-Type: multipart/mixed; boundary="B"', '',
  '--B', 'Content-Type: text/plain; charset=utf-8', '', 'Please find your offer letter attached.', '',
  '--B', 'Content-Type: application/pdf; name="offer.pdf"', 'Content-Transfer-Encoding: base64',
  'Content-Disposition: attachment; filename="offer.pdf"', '', pdfBytes.toString('base64'), '', '--B--', '',
].join('\r\n');

const signed = await dkimSign(raw, {
  canonicalization: 'relaxed/relaxed',
  signatureData: [{ signingDomain: DOMAIN, selector: SELECTOR, privateKey: privateKey.export({ type: 'pkcs8', format: 'pem' }) }],
});
const eml = signed.signatures + raw;

async function check(message) {
  const r = await dkimVerify(message, { resolver });
  const sig = r.results[0];
  return { result: sig.status.result, domain: sig.signingDomain, comment: sig.status.comment ?? '' };
}

// 1. Genuine email: pass, signed by the company's domain
const ok = await check(eml);
assert.equal(ok.result, 'pass'); assert.equal(ok.domain, DOMAIN);

// 2. Attachment edited after sending (CTC changed): body hash fails
const forgedPdf = Buffer.from(pdfBytes.toString().replace('6,00,000', '9,00,000')).toString('base64');
const tampered = eml.replace(pdfBytes.toString('base64'), forgedPdf);
const bad = await check(tampered);
assert.notEqual(bad.result, 'pass');

// 3. Attachment can be extracted for display
const parsed = await simpleParser(eml);
assert.equal(parsed.attachments[0].filename, 'offer.pdf');
assert.ok(parsed.attachments[0].content.equals(pdfBytes));

console.log('DKIM TESTS PASSED', { genuine: ok, attachmentEdited: bad });
