# API notes

What is actually true about the external APIs and libraries we use: tested or read in the docs, with version and date. Check here before using an API; add a line whenever you learn something.

Format: `- <api / library>: <what is true> (<tested | read>, <package@version or API version>, <YYYY-MM-DD>)`

- @noble/curves 2.4: `import { ed25519 } from '@noble/curves/ed25519.js'`; `ed25519.verify(sig, msg, pub, { zip215: false })`. Deterministic signatures match node:crypto (tested in seal.test.ts, 2026-12-05).
- qrcode 1.5 + jsqr 1.4: `QRCode.create(text,{errorCorrectionLevel:'M'}).modules` round-trips through jsQR. The reference 480-char URL is version 17; `https://pinocchio-seal.vercel.app` still fits ≤18 (tested, 2026-12-05).
- mailauth 8.2: `import { dkimVerify } from 'mailauth'` (package root). A tampered body gives `status.result === 'neutral'`, comment "body hash did not verify" (brief §8, tested by the brief author).
- mailauth 8.2 `dkimVerify` results: edited signed header = `fail` "bad signature"; unsigned = one result `none` "message not signed" with no signingDomain; TXT missing (ENOTFOUND/ENODATA) = `neutral` "no key"; ESERVFAIL/ETIMEOUT = `temperror`; an `l=` signature with appended text still gives `pass`, with `status.underSized` > 0; two From lines still `pass` with `fromFields` 2 (tested, mailauth@8.2.0, 2026-12-05).
- Next 16.5: `cacheComponents` defaults to true in create-next-app; we set it false because route handlers use `runtime='nodejs'`. `middleware.ts` is now `proxy.ts`.
- zod 4.6: `z.config({ jitless: true })` because the CSP blocks eval.
- Vercel: request bodies max 4.5 MB (read, Vercel changelog, 2026-12-05).
- tesseract.js 7: `recognize(img, {}, { blocks: true })`; words via blocks→paragraphs→lines→words; corePath is a folder (read, release notes, 2026-12-05; not yet tested here).
- Gemini: free models include gemini-3.5-flash-lite and gemini-3.8-flash; `gemini-2.5-flash` shut down 2026-12-01 (read, AI Studio docs, 2026-12-05; check the project's own rate-limit page).
- @google/genai 3.7: models.generateContent with config.responseJsonSchema (z.toJSONSchema output) + thinkingConfig.thinkingLevel MINIMAL + temperature 0 works on gemini-3.5-flash-lite; ~8 s for a 47 KB JPEG, 8 fields exact. Self-reported confidence came back 1.0 for every field: do not treat it as calibrated (tested on prod, 2026-12-05).
