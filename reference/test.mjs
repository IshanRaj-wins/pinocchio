// Run: node test.mjs   (writes test-vectors.json and sample-seal-qr.png, exits non-zero on failure)
import assert from 'node:assert/strict';
import { writeFileSync, readFileSync } from 'node:fs';
import { createPublicKey, createPrivateKey, verify as nodeVerify, sign as nodeSign } from 'node:crypto';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';
import { ed25519 } from '@noble/curves/ed25519.js';
import {
  issueSeal, verifySeal, sealToUrl, canonicalize, b64urlEncode, b64urlDecode,
  compareField, verdict,
} from './seal.mjs';

// TEST-ONLY key: 32 bytes 0x01..0x20. Never use in the real app.
const secretKey = Uint8Array.from({ length: 32 }, (_, i) => i + 1);
const publicKey = ed25519.getPublicKey(secretKey);
const trusted = { 'bmsce-demo-2026': { publicKey, issuer: 'BMS College of Engineering' } };

const payload = {
  v: '1', kid: 'bmsce-demo-2026', iss: 'BMS College of Engineering', typ: 'marks-card', tpl: 'mc-v1',
  id: 'BMSCE-2026-000042', iat: '2026-12-05', reg: '42',
  f: { name: 'Ananya Rao', usn: '1BM23CS042', prog: 'B.E. Computer Science', sem: '5', sgpa: '7.20', result: 'PASS' },
};

const seal = issueSeal(payload, secretKey);
const url = sealToUrl('https://mudre.vercel.app', seal);
const canonical = canonicalize(payload);

// 1. valid seal verifies
assert.equal(verifySeal(url, trusted).status, 'valid');

// 2. cross-check the signature with Node's own Ed25519 (independent implementation)
const jwkPub = { kty: 'OKP', crv: 'Ed25519', x: b64urlEncode(publicKey) };
const jwkPriv = { ...jwkPub, d: b64urlEncode(secretKey) };
const sigBytes = b64urlDecode(seal.split('.')[2]);
const msg = Buffer.from('MUDRE1:' + canonical, 'utf8');
assert.ok(nodeVerify(null, msg, createPublicKey({ key: jwkPub, format: 'jwk' }), sigBytes), 'node:crypto rejects our signature');
assert.deepEqual(new Uint8Array(nodeSign(null, msg, createPrivateKey({ key: jwkPriv, format: 'jwk' }))), sigBytes, 'Ed25519 must be deterministic');

// 3. changing any field inside the seal breaks it (forger edits the QR data)
const forgedPayload = structuredClone(payload); forgedPayload.f.sgpa = '9.20';
const forgedSeal = 'M1.' + b64urlEncode(new TextEncoder().encode(canonicalize(forgedPayload))) + '.' + seal.split('.')[2];
assert.equal(verifySeal(forgedSeal, trusted).status, 'invalid');

// 4. forger signs with his own key -> unknown issuer if he changes kid, invalid if he keeps kid
const attackerKey = Uint8Array.from({ length: 32 }, (_, i) => 200 - i);
assert.equal(verifySeal(issueSeal(forgedPayload, attackerKey), trusted).status, 'invalid');
assert.equal(verifySeal(issueSeal({ ...forgedPayload, kid: 'fake-college' }, attackerKey), trusted).status, 'unknown-issuer');

// 5. non-canonical encoding of the same payload is rejected
const pretty = JSON.stringify(payload, null, 1);
const prettySig = b64urlEncode(ed25519.sign(new TextEncoder().encode('MUDRE1:' + pretty), secretKey));
assert.equal(verifySeal('M1.' + b64urlEncode(new TextEncoder().encode(pretty)) + '.' + prettySig, trusted).status, 'malformed');

// 6. issuer name must match key owner
const wrongIss = issueSeal({ ...payload, iss: 'RV College of Engineering' }, secretKey);
assert.equal(verifySeal(wrongIss, trusted).status, 'invalid');

// 7. field comparison: the pen-forgery case, OCR noise, unreadable
assert.equal(compareField('7.20', { value: '7.20', confidence: 0.95 }, 'exact'), 'match');
assert.equal(compareField('7.20', { value: '9.20', confidence: 0.95 }, 'exact'), 'mismatch');
assert.equal(compareField('Ananya Rao', { value: 'ANANYA  RAO.', confidence: 0.9 }, 'text'), 'match');
assert.equal(compareField('Ananya Rao', { value: 'Ananya Ra0', confidence: 0.9 }, 'text'), 'unreadable');
assert.equal(compareField('Ananya Rao', { value: 'Ananya Rai', confidence: 0.9 }, 'text'), 'mismatch');
assert.equal(compareField('7.20', { value: '9.20', confidence: 0.3 }, 'exact'), 'unreadable');
assert.equal(verdict('valid', { a: 'match', b: 'mismatch' }), 'FORGED');
assert.equal(verdict('valid', { a: 'match', b: 'unreadable' }), 'CANT_TELL');
assert.equal(verdict('valid', { a: 'match' }), 'GENUINE');
assert.equal(verdict('invalid', { a: 'match' }), 'FORGED');
assert.equal(verdict('malformed', {}), 'NOT_SEALED');

// 8. QR round trip: render -> decode with jsQR -> verify
const png = await QRCode.toBuffer(url, { errorCorrectionLevel: 'M', margin: 4, scale: 6 });
writeFileSync('sample-seal-qr.png', png);
const img = PNG.sync.read(readFileSync('sample-seal-qr.png'));
const decoded = jsQR(new Uint8ClampedArray(img.data), img.width, img.height);
assert.ok(decoded, 'jsQR could not read the QR');
assert.equal(decoded.data, url);
assert.equal(verifySeal(decoded.data, trusted).status, 'valid');
const qrVersion = QRCode.create(url, { errorCorrectionLevel: 'M' }).version;

const vectors = {
  note: 'TEST-ONLY key. Port seal.mjs to TS and make these vectors pass in BOTH issuer and verifier code.',
  secretKeyHex: Buffer.from(secretKey).toString('hex'),
  publicKeyHex: Buffer.from(publicKey).toString('hex'),
  publicKeyB64url: b64urlEncode(publicKey),
  payload, canonical,
  signedMessage: 'MUDRE1:' + canonical,
  seal, url, urlLength: url.length, qrVersionAtEccM: qrVersion,
  expect: {
    valid: 'valid', fieldEditedInsideSeal: 'invalid', attackerKeySameKid: 'invalid',
    attackerKeyNewKid: 'unknown-issuer', nonCanonical: 'malformed', issuerNameMismatch: 'invalid',
  },
};
writeFileSync('test-vectors.json', JSON.stringify(vectors, null, 2));
console.log(`ALL TESTS PASSED  url length ${url.length} chars, QR version ${qrVersion} (ECC M)`);
