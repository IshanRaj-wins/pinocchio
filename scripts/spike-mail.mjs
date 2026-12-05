// Run: node spike-mail.mjs eml/*.eml   (real DNS; also re-checks each file with one PDF character changed)
import { readFileSync } from 'node:fs';
import { dkimVerify } from 'mailauth';
import { simpleParser } from 'mailparser';

const files = process.argv.slice(2);
if (!files.length) {
  console.error('Usage: node spike-mail.mjs <file.eml> [more.eml]');
  process.exit(1);
}

async function signatures(raw) {
  const { results } = await dkimVerify(raw);
  return results.map((s) => ({
    result: s.status.result,
    signingDomain: s.signingDomain ?? '',
    selector: s.selector ?? '',
    comment: s.status.comment ?? '',
  }));
}

function tamperPdf(raw) {
  const text = raw.toString('latin1');
  const start = text.search(/\r?\n\r?\nJVBER/);
  if (start < 0) return null;
  let i = text.indexOf('JVBER', start) + 200;
  while (i < text.length && !/[A-Za-z0-9]/.test(text[i])) i++;
  if (i >= text.length) return null;
  return Buffer.from(text.slice(0, i) + (text[i] === 'A' ? 'B' : 'A') + text.slice(i + 1), 'latin1');
}

for (const file of files) {
  const raw = readFileSync(file);
  const mail = await simpleParser(raw);
  console.log(`\n=== ${file}`);
  console.log('From domain:', mail.from?.value?.[0]?.address?.split('@')[1] ?? '(none)');
  console.log('Attachments:', mail.attachments.map((a) => `${a.filename} (${a.size} B)`).join(', ') || 'none');
  console.log('As downloaded:');
  console.table(await signatures(raw));
  const edited = tamperPdf(raw);
  if (!edited) {
    console.log('PDF edit test: no base64 PDF found');
    continue;
  }
  console.log('One PDF character changed:');
  console.table(await signatures(edited));
}
