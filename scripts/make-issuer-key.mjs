// Make the issuer's Ed25519 keypair and a passcode, and write them into .env.local.
// Prints ONLY the public key and kid (paste those into src/lib/trust.ts). Never prints the secret.
// Run once: node scripts/make-issuer-key.mjs [kid]      (refuses to overwrite an existing key)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { ed25519 } from '@noble/curves/ed25519.js';

const kid = process.argv[2] || 'bmsce-2026';
const envPath = '.env.local';
const env = existsSync(envPath) ? readFileSync(envPath, 'utf8') : '';
if (/^PINOCCHIO_ISSUER_SECRET_KEY_HEX=./m.test(env)) {
  console.error('.env.local already has PINOCCHIO_ISSUER_SECRET_KEY_HEX. Delete that line first if you really want a new key.');
  process.exit(1);
}
const secret = randomBytes(32);
const pub = Buffer.from(ed25519.getPublicKey(new Uint8Array(secret))).toString('hex');
const passcode = randomBytes(9).toString('base64url');
const lines = [
  `PINOCCHIO_ISSUER_KID=${kid}`,
  `PINOCCHIO_ISSUER_SECRET_KEY_HEX=${secret.toString('hex')}`,
  `PINOCCHIO_ISSUER_PASSCODE=${passcode}`,
];
const kept = env.split(/\r?\n/).filter((l) => l && !/^PINOCCHIO_ISSUER_(KID|SECRET_KEY_HEX|PASSCODE)=/.test(l));
writeFileSync(envPath, [...kept, ...lines].join('\n') + '\n');
console.log(`kid:        ${kid}`);
console.log(`public key: ${pub}`);
console.log('Secret key and passcode written to .env.local (not printed).');
