# Acceptance

A phase is done only when every line under it passes, with evidence (command + result) noted in PROGRESS. Lines use Given / When / Then. `/task` drafts missing lines; `/wrap-up` ticks them.

```
## P<n>: <name>
- [ ] Given <state>, when <action>, then <observable result>.
```

## P1: Scaffold, harness, seal port, contracts, deploy [ishan]
- [x] seal.ts passes reference/test-vectors.json (vitest 16/16) and is locked.
- [x] trust.ts, templates.ts, contracts.ts, server helpers and CSP headers in place; typecheck + lint green.
- [x] Vercel project linked to GitHub (pushes to main deploy); domain pinocchio-seal.vercel.app on the project.
- [x] Issuer env vars on Vercel (Production + Preview); `npm run build` client bundle has no PINOCCHIO_ISSUER_SECRET.
- [x] Khetan is a repo collaborator.
- [x] GEMINI_API_KEYS, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY on Vercel Production (Preview not set: we deploy only main).
- [x] https://pinocchio-seal.vercel.app/ returns 200 with the landing page and CSP, no login wall.

## P2: Design system and landing page [ishan]
- [x] DESIGN.md tokens exist as Tailwind classes (bg-paper, text-ink, text-seal…); fonts load through next/font (CSP font-src 'self').
- [x] brand/* and ui/* components exist and typecheck; QrCode symbol = exact box (tests/qrcode-box.test.ts).
- [x] Landing `/` renders at 390 and 1440 px with no horizontal overflow and no console errors; both doors link to /xray and /mail.
- [x] Copy says what we don't prove; no "authentic" / "100% secure"; "Verify only at" sits under the QR.

## P3: X-Ray core, api/ocr, Quick Check truth card [ishan]
- [x] Given a valid seal URL, when /v#<seal> opens, then the truth card shows issuer, key ID, seal ID and every sealed field, and the browser makes no request carrying the seal (fragment only, no fetch).
- [x] Given an edited or wrongly signed seal, when /v opens it, then it shows FORGED (invalid) or NOT SEALED (unknown issuer / malformed), never the fields as if true.
- [x] Given POST /api/ocr with a JPEG, then the Gemini prompt holds only the template LABELS (unit test asserts no sealed value is sent) and the reply is {source:'gemini', model, fields:{key:{value,confidence}}}; 429 on every key or a timeout gives {fallback:true, reason}; bad input gives 400.
- [x] Given a photo of a sealed certificate, when /xray runs, then jsQR finds the QR (tries 1600/2400/1200 px), verifySeal runs on the device, /api/ocr reads the labels, and the verdict comes only from verdict(): GENUINE, FORGED (red rows first), CAN'T TELL (retake) or NOT SEALED.
- [x] run.ts is unit-tested with fakes: genuine, one field changed, low confidence → CANT_TELL, no QR → NOT_SEALED, bad signature → FORGED, OCR fallback → CANT_TELL.
- [x] Typecheck, lint and tests green; /v and /xray render at 390 and 1440 px with no console errors.

## P4: X-Ray overlay with QR-as-ruler, UV sweep, stamp [ishan]
- [x] The homography is unit-tested: identity, scale+shift by hand, QR round trip, a known perspective recovered out to every field box, rejection of collinear / crossed / tiny (<40 px) / off-photo projections (homography.test.ts).
- [x] Given a photo with a valid seal, when X-Ray finishes, then every field's value box is drawn from the QR's 4 corners only (no AI boxes) and covers its printed value at 1440 and 390 px (cert-forged.png render, local).
- [x] Given a changed field, then its box is red, thicker and filled, with a nose line to a "sealed <value>" tag (SGPA 9.99 vs sealed 9.90, local with the OCR reply intercepted; and on prod with real Gemini gemini-3.5-flash-lite, cert-forged.png: FORGED, red box on SGPA, "sealed 9.90" tag, 8 boxes; cert-genuine.png: GENUINE 8 of 8, 8 boxes).
- [ ] Given a tilted (~30°) or rotated (90°) real phone photo on the Vercel URL, then the boxes still land on the values (P5 phone tests).
- [x] Given a projection that fails the sanity check, then the photo is shown without boxes and the verdict and table are unchanged (unit-tested null path; seen in local Chromium with a photo cropped to the QR only: FORGED and the table intact, 0 boxes, "The fields couldn't be mapped onto this photo", OCR reply intercepted).
- [x] The UV sweep reveals the boxes top to bottom, then the stamp lands (stamp waits for the sweep; 0 console errors).
- [ ] The thunk sound and Android vibration fire at the stamp's impact (not heard/felt yet: needs a real phone).
- [x] Reduced motion: no sweep or shake, boxes at once (local Chromium with prefers-reduced-motion emulated, cert-forged.png, OCR reply intercepted: FORGED, 8 boxes, every animation 1 ms and finished 2.5 s after the upload).

## P5: Review freeze, phone tests, backup video [ishan]
- [x] Prod smoke (pinocchio-seal.vercel.app, 5 Dec 15:10): / /v /xray /register /issue give 200; /api/sign without a passcode gives 401; /api/register returns the snapshot (8 entries); no ISSUER_SECRET / GEMINI_API / SERVICE_ROLE / PASSCODE string in the 11 /xray client chunks; vitest 101/101.
- [x] Quick Check: the genuine seal URL shows the truth card in about 1.05 s (Playwright, prod); a seal under a known key ID with a bad signature shows FORGED.
- [x] Given a genuine certificate photo with a readable QR but blurred text, then X-Ray says CAN'T TELL and never FORGED, and the photo is not sent to the reader. sharpness.ts measures edge width in mm of paper from the QR-mapped value boxes (gate 1.2 mm); run.ts skips OCR above it. Unit-tested (synthetic page, real screen photo, run.ts fakes); local browser: blur 5 and 3 give CAN'T TELL with 0 /api/ocr calls, blur 1.5 and the sharp image still go to the reader. Prod (real Gemini, after the 218207b deploy): blur 5 and 3 give CAN'T TELL with no /api/ocr call; blur 1.5 and cert-genuine.png give GENUINE 8 of 8; cert-forged.png gives FORGED, SGPA 9.99 vs 9.90.
- [x] Given a photo so blurred the QR can't be read, then NOT SEALED with "get the whole QR code in the frame" and nothing sent (sigma 14 blur, prod).
- [ ] Phone only: tilted (~30°) and rotated (90°) photo, thunk and vibration, BarcodeDetector, camera app scanning a printed QR (user or C).
- [ ] Not run: pasted QR on another page (needs a second sealed certificate render), Mail Seal (/mail is 404 on prod: Khetan's P13), airplane mode (P6).
- [ ] Backup video recorded (user or C); shot list in docs.
- [x] Gate green (typecheck, lint, 109 tests; build runs in CI) and tag review-1 on 3c1c642.

## P6: Offline OCR and PWA, demo screen, Kannada line [ishan]
- [x] Given the server reader is off, busy or the phone is offline, when a sealed photo is checked, then the phone reader (tesseract, files from /ocr) reads each field from a QR-rectified strip and X-Ray still answers; a line under 80 percent confidence gives no value (CAN'T TELL), a spaces-only difference is not a mismatch, a changed digit still is FORGED (run.test.ts, rectify.test.ts; browser run on cert-forged.png and cert-genuine.png).
- [x] Given the production build with the network switched off in Chromium after one online visit, then /xray opens from the cache, cert-forged.png gives FORGED "SGPA: printed 9.99. Sealed 9.90.", cert-genuine.png gives GENUINE 8 of 8, no /api request is made, and /v opens.
- [x] Given the page says where the photo went, then "never left this phone" appears only when the phone was offline; if the server got the photo first, the page says so.
- [x] Given a verdict, then a Kannada line (src/lib/xray/kannada.ts) shows under the headline in Noto Serif Kannada, lang="kn".
- [x] Given /demo, then the nine-step running order shows, arrow keys and buttons move through it, the badge turns amber when the phone is offline, and 390 px has no horizontal overflow.
- [ ] Not run: airplane mode on a real phone (Android and iPhone), the installed app from the home screen, the Vercel deploy of this slice, the Kannada wording checked by a Kannada reader, the 7 MB first-visit download on mobile data.

## P7: X-Ray accepts a PDF [ishan]
- [x] Given a certificate PDF chosen with "Or choose a PDF", then page 1 is drawn on the device (pdf.js, nothing sent but the picture of page 1, only to read the text) and the usual X-Ray steps run: Chromium print-to-PDF of /c gives GENUINE 8 of 8; the same with SGPA edited to 9.99 gives FORGED "SGPA: printed 9.99. Sealed 9.90." (local, phone reader).
- [x] Given a scanned-style PDF whose QR is too small at 1600 px, then it is drawn again at 3000 px and the seal is found (cert-forged.pdf gives FORGED).
- [x] Given an unsure on-phone read that differs from the seal (confidence under 0.9), then CAN'T TELL, never FORGED (run.test.ts).
- [ ] Given a locked, empty, broken or >20 MB PDF, or another file type, then an amber message says what to do; no verdict (in code, not run in a browser).
- [x] Given the production build offline after one online visit (HTTP cache disabled), then the edited PDF still gives FORGED with no /api request; the pdf.js worker is in the service worker cache.
- [ ] Not run: a PDF on a real phone (Android file picker, iOS Files), Gemini reading a PDF on PROD, PDFs made by other tools (Word, a college ERP), and the password and broken-file messages (wording checked in code only).

## P10: Issuer console and api/sign [khetan]
- [x] Given POST /api/sign with no or a wrong passcode, then 401 and nothing is signed or numbered; fields that break the template rules give 400 naming the field (sign/handler.test.ts; 401 seen on PROD).
- [x] Given valid fields, then the reply is a seal the verifier accepts, numbered BMSCE-2026-<6 digits>, dated today in India; a failed register write still returns the seal with registered:false (handler.test.ts, fake database).
- [x] Given /issue on PROD, when a certificate is signed, then it is listed in the register (BMSCE-2026-000002, signed on PROD by Ishan, see PROGRESS 12:40).
- [x] Given /issue at 390 px, then nothing overflows (checked on local dev with a mocked sign reply).

## P11: Printable certificate page [khetan]
- [x] Given /c#<seal>, then the seal is verified on the device against the pinned key (anything else is refused) and no /api request is made.
- [x] Given print to PDF, then one A4 page with the QR box at 146,108, 48x48 mm and value boxes where templates.ts puts them (Chromium).
- [x] Given a paper print, then PROD /xray reads the clean sheet GENUINE 8 of 8 and the pen-altered sheet FORGED on SGPA (one photo each, one printer).
- [x] Given a printed sheet, then the QR symbol measures 48 mm wide with a ruler (confirmed by Khetan, who reported P11 complete; the measured figure was not recorded).

## P12: Register snapshot, register page, demo seed [khetan]
- [x] Given GET /api/register, then the whole snapshot comes back per contracts.ts with cache-control no-store; the handler takes no request, so there is no per-ID lookup; a database failure gives a generic 500.
- [x] Given /register, when "Verify chain" is pressed, then every entry hash and link is recomputed on the device with no further request; an edited row is named; loading, empty and error states exist; 390 px has no horizontal overflow.
- [x] Given scripts/seed-demo.mjs against a stub issuer, then it sends six valid certificates (one Ananya Rao, SGPA 7.20), prints their /c URLs, never prints the passcode, and stops at the first refusal.
- [x] Given the PROD URL, when the seed has run, then /register lists the six entries and "Verify chain" passes there.

## P13: Mail Seal [khetan]
- [x] Given a mail signed by its From domain (test key, fake DNS), then verdict `unchanged`; with the PDF edited, `changed`; signed by a free mailbox or another domain, `wrong-signer`; from a lookalike domain, `lookalike`; unsigned, key missing or DNS down, `cant-tell` (src/lib/mail/verify.test.ts).
- [x] Given POST /api/mail with a body over 4 MB, then 413; a file with no From line, 400; the reply is no-store and nothing is stored.
- [x] Given a real company .eml with a PDF on PROD, then `unchanged` with the company's domain shown large; the same file with one PDF character edited gives `changed` (reported done by Khetan; no screenshot or file of the `unchanged` PDF case was seen. Seen: Skyscanner `unchanged` without a PDF; a bmsce.ac.in PDF mail with one character edited `changed` locally).
- [x] Given a phone at the PROD URL, when an .eml is chosen, then the verdict and the PDF (preview or "open in a new tab") are readable (reported done by Khetan; phone not named).

## P14: Revoke, security headers, rate limits [khetan]
- [x] Given POST /api/register/revoke, then a wrong or missing passcode gets 401, a good one marks the entry revoked, an unlisted number 404, a second revocation 400, a database failure a generic 500 (revoke/handler.test.ts, fake database).
- [x] Given one IP over the limit (revoke 10 and sign 30 per 5 min, mail 60 per 5 min, register 120 per min, per server instance), then 429 (handler tests for revoke, sign, mail).
- [x] Given /register at 390 px, then each listed row has a Revoke form, a wrong passcode says so, and nothing overflows (headless Chrome, local build; success path with a stubbed route).
- [x] Given the PROD URL, then curl -I shows CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP and HSTS.
- [x] Given one test certificate on PROD, when it is revoked with the passcode, then /register shows it as revoked with the reason and "Verify chain" still passes (BMSCE-2026-000010, revoked by Khetan at 16:32:59 IST; chain of 10 recomputed from the live snapshot).

## P15: Judges' certificates [khetan]
- [ ] (draft with /task P15)
