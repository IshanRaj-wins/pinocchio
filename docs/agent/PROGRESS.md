# Progress

Newest first. One entry per session or phase: what changed, what was verified, what was not. The SessionStart hook prints the top entry; the Stop hook blocks a turn that changed code without touching this file.

## 2026-12-05 17:20 ishan: deck slides 5 and 6 redesigned (pitch only)
- Slide 5 "We tried to break it ourselves": hero 4.8 s pen test (SGPA 9.20 vs sealed 7.20), then 8/8, 206 tests, 0 bytes; "Try to beat it" card unchanged. Slide 6: four audience columns, horizontal roadmap (revocation moved to Live today, P14), close + QR.
- Verified: npx vitest run 206/206 (24 files) for the new FACTS row 6; deck built and rendered through PowerPoint (render.ps1), slides 5 and 6 checked by eye.
- 17:45: deck is now 8 slides: new 4 "The demo" (five beats, stays up while the phone runs) and new 7 "The scope" (six use cases marked LIVE/NEXT/LATER, proposed business model, CoWIN/EU scale with FACTS rows 9-10); 8 is roadmap (live / pilot / invention) + close. New docs/PITCH-SCRIPT.md (4:50, demo-led, beats, fallbacks, Q&A). All 8 slides rendered via render.ps1 and checked by eye. Airplane-mode beat flagged as unrehearsed on a real phone.
- Not mine: the uncommitted src/app/admin, src/app/college, grades.ts, Book3D.tsx, page.tsx and brand/index.ts changes come from another session; not reviewed or tested here.
## 2026-12-05 17:00 khetan: P13 closed on Khetan's report
- Khetan reported P13 done (company mail with a PDF, and the phone check); both open acceptance lines ticked on that report.
- Checked here: the .eml files in Downloads locally (verdicts only): Skyscanner unchanged (no PDF), Gmail offer wrong-signer, bmsce.ac.in PDF mail can't tell, both edited copies changed. None of them is an unchanged company mail with a PDF.

## 2026-12-05 16:50 khetan: Mail Seal retries a failed connection; honest message
- 16:41-16:44 IST from Khetan's laptop: home page and /api/mail 0 of 12 (UND_ERR_CONNECT_TIMEOUT), github and google 12 of 12; all fine a few minutes later. So the requests never reached the server. Cause of the unreachability not known (this network, or Vercel blocking its address).
- postMail now also tries once more after a failed connection; the page says it couldn't reach Pinocchio's server instead of blaming key lookups. This does not help during a long outage.
- Verified: vitest 199/199, typecheck, eslint (1 old warning), next build; headless Chrome on the local build with the request aborted once (verdict shown) and always (message, 2 requests).
- Local backup for a demo: `npm run build` then `npx next start -p 3000`; the four sample emails need no network.

## 2026-12-05 16:35 khetan: P14 done (first revocation on prod)
- Khetan revoked BMSCE-2026-000010 on prod /register (16:32:59 IST); screenshot shows Revoked, the reason and "Entry hash recomputes".
- Verified from here: GET /api/register on prod lists it revoked with that reason; all 10 entry hashes and links and the head recompute (own script).
- Note: X-Ray and /v do not read the register, so this certificate can still read genuine there.

## 2026-12-05 16:10 khetan: P13 real emails on prod (part: no real PDF yet)
- Khetan's screenshots of PROD /mail: a Skyscanner mail gives unchanged (signed by sender.skyscanner.com; headline says "Email", so no attachment); a mail sent from Gmail gives wrong-signer; a bmsce.ac.in announcement gives can't tell (expired).
- "expired" now reads in plain words (decide.ts), with a test; an edited mail with an expired signature still reads changed.
- Not verified: a real company mail with a PDF, its tampered copy, a phone.

## 2026-12-05 khetan: P11 closed
- Khetan reported P11 complete; the open line (QR 48 mm on paper) is ticked on that report. No measurement figure recorded; not re-checked in this chat.

## 2026-12-05 15:55 khetan: P10 closed; helpers for P13 (real mail) and P15 (judges)
- P10 ticked on existing evidence (tests, 401 on prod, BMSCE-2026-000002 signed and listed from prod). P11 acceptance written; only the ruler measurement is open.
- scripts/tamper-mail.mjs changes one character of a real .eml's PDF (copy must be outside the repo). scripts/issue-judges.mjs issues one mc-v1 card per name; dry run unless --issue.
- Verified: vitest 196/196, typecheck, eslint (1 old warning). The judges script ran only against a stub issuer: nothing was signed.
- Not verified: a real company email, a phone, a prod revocation, the QR width on paper.

## 2026-12-05 15:50 khetan: CI lint fix; probe of prod after the P14 deploy
- CI was red from 6306b0a: eslint read pitch/build/build.js (CommonJS). pitch/** is now ignored in eslint.config.mjs.
- Probe after 91c706d deployed: both sample mails and a wrong-passcode sign answered for 52 s; later, rounds failed after about 10.6 s on all routes, once including the static home page together. That points to the connection from this network rather than the mail route, but the error codes were not captured and no other network was tried.
- Revoke limit on prod: 429 appears, after more than 10 requests in all (counts are per instance).

## 2026-12-05 15:40 khetan: P14 revoke, rate limits, mail retry (part: one prod revoke left)
- POST /api/register/revoke + a Revoke form on /register. Per-IP limits inside the route handlers (not src/proxy.ts) on revoke, sign, mail, register.
- Mail Seal: a request with no answer in 35 s is sent once more (src/lib/mail/post.ts), and /api/mail logs "received" and "body-read" so runtime logs can show where a silent request stops. This is a workaround; the cause of the hang is still unknown.
- Verified: typecheck, vitest 190/190, eslint (1 old warning), next build; headless Chrome on the local build: revoke form at 390 px (real server with a wrong passcode only), four mail samples give unchanged / changed / wrong-signer / cant-tell.
- Not verified: a real revocation against the database (permanent, needs a certificate chosen by Khetan); a phone.

## 2026-12-05 14:42 khetan: CI green at 7336e19; /api/mail hung again right after that deploy (cause NOT confirmed)
- CI run 47502323887 passed the full gate. Vercel reports the deploy completed.
- Right after it, all four sample emails got no reply from prod /api/mail in 60 s; unsigned failed once more (45 s) while genuine and a tiny mail answered in under 0.4 s. At 14:40:53 IST all four, three rounds, gave 200 in under 0.2 s (verdict bodies not re-read).
- Second time after a deploy (see 13:55). Runtime logs not read: the project is not in the Vercel team this chat can reach. Not pushed, to avoid another deploy before the review.

## 2026-12-05 khetan: CI fix (.github/workflows/ci.yml)
- CI stopped at typecheck (`Cannot find name 'LayoutProps'`): a fresh clone has no generated route types. Added a `next typegen` step, and moved CI from Node 20 to 22 (package.json engines >=22; vitest 5 needs 22.12+).
- Before the push, at 9665109 locally: typecheck, vitest 178/178, eslint (0 errors, 1 old warning) passed; the four sample emails gave the expected verdicts on prod /api/mail. The CI result is only known from the run on GitHub.
- For Ishan: this touches shared CI config.

## 2026-12-05 ishan (side chat): 6-slide judges' deck (pitch/Pinocchio-Deck.pptx), docs only
- Generator pitch/build/build.js (pptxgenjs + sharp in pitch/build/package.json): security-print look, real prod screenshot, native architecture diagram, speaker notes (5:10 total). Numbers added to docs/FACTS.md rows 1-8.
- Verified: validate.py passed; rendered all 6 slides through PowerPoint (pitch/render.ps1) and checked each for overflow. vitest 174/174 for the test count. Not committed.

## 2026-12-05 14:25 ishan: P7 PDF upload in X-Ray (done, software side)
- pdfjs-dist 6.5.438, loaded only for a PDF; module worker is one /_next/static/media file; no eval, so no CSP change. src/lib/xray/pdf.ts draws page 1 on the device at 1600 px, then 3000 px if no seal is found (scans); XRay.tsx runs the usual steps on that image. DropZone has an optional second button ("Or choose a PDF"), because `capture` makes phones skip the file picker. Footer says the PDF itself stays on the phone.
- Found and fixed a P6 risk: tesseract read "9.90" as "92.90" at confidence 72-80 on clean renders, and one genuine PDF came out FORGED at 80. run.ts now needs on-phone confidence >= 0.9 (MIN_TESS_MISMATCH) before a differing value counts as changed; below that it is CAN'T TELL. Regression test in run.test.ts.
- Verified in Chromium: dev, local Gemini off (phone reader): vector print-to-PDF genuine GENUINE 8/8, edited SGPA 9.99 FORGED; scanned-style PDF forged FORGED, genuine CAN'T TELL (USN unsure); cert PNGs unchanged (GENUINE / FORGED). Prod build: network off and HTTP cache disabled, edited PDF FORGED, 0 /api requests, worker in the SW cache. typecheck, vitest 178/178, eslint, next build ok. 390 px: no overflow.
- Not verified: a real phone; Gemini on a PDF (prod); a PDF from another tool than Chromium's print.

## 2026-12-05 khetan: in progress, clearer sample-email labelling on /mail (uncommitted)
- Found uncommitted at the start of a chat that only explained Mail Seal for the pitch: MailResult.tsx shows a "Sample email · not a real company check" box (the unsigned sample too), verify.ts words a sample pass as sample only, demo.test.ts has a test for that wording.
- Not verified in this chat: no typecheck, tests or browser run. Not committed or deployed.

## 2026-12-05 14:15 khetan: sample results can't be read as a real company check
- A banner "Sample email · not a real company check" now sits at the top of the verdict card for all four samples (including unsigned); the stamp sub line says "Sample email only"; a passing sample's headline no longer says a mail server sent it.
- Verified: typecheck, eslint, vitest 169/169 before push.

## 2026-12-05 14:05 khetan: Mail Seal sample emails for review 1
- Four made-up emails in public/mail-demo/ (genuine, salary edited in the PDF, signed by another domain, unsigned), made by scripts/make-demo-mail.mjs. They use reserved .example domains; their public keys are built in (src/lib/mail/demo-keys.ts), private keys never saved. /mail has a button and a download for each and says on screen that a sample's key is built in. Real mail still uses real DNS.
- Verified: typecheck, eslint src scripts (1 old warning), vitest 168/168; local dev server: all four verdicts via the buttons at 390 px, no horizontal overflow, no console errors.
- Not verified: a genuine real-company email (P13 stays unticked); on a phone.

## 2026-12-05 13:55 khetan: /api/mail on prod hung for signed mail right after the P13 deploy (cause NOT confirmed)
- Seen: from about 13:44 to 13:48 IST (deploy ready 13:43:50) the "no key" and "changed" test emails got no reply in 45-60 s, twice each; unsigned mail answered in 1.8 s. From 13:49 the same bytes answer in under 1 s, as do 8 other variants.
- Ruled out: our code on a local `next build` + `next start` with real DNS (all three emails under 0.4 s). "changed" makes no DNS lookup (logged with a fake resolver), so slow DNS alone does not explain it.
- Not done: no code change. Runtime logs not read (the Vercel project is in Ishan's account). Check again on the next fresh deploy, signed mail first.

Entry format:

```
## 2026-12-05 13:45 khetan: P13 (K4) Mail Seal (part: built, no real company email tested yet)
- New src/lib/mail/ (verify.ts, decide.ts, lookalike.ts, limits.ts), POST /api/mail (raw .eml, 4 MB cap, no-store, only the verdict logged) and the /mail page (DropZone, signing domain large in mono, Stamp, signatures, attachments with SHA-256 and PDF preview from a blob URL).
- Verified: typecheck, eslint src, vitest 162/162. Mail tests use a throwaway key and a fake resolver: pass, edited attachment, edit re-signed by the editor, l= appended text, gmail signer, lookalike, other signer, no signature, missing key, DNS failure, changed header, second From line.
- Verified on a local dev server with REAL DNS: unsigned lookalike mail = CAN'T TELL plus warning; signature with a nonexistent gmail.com selector = "key is not in DNS"; same mail with the body edited = "changed". Screens seen at 390 px (no horizontal overflow) and 1440 px; non-email file shows the 400 message.
- Not verified: a genuine email passing on real DNS (no .eml on this machine; khetan-spike/eml is empty). The GENUINE layout was seen only with a stubbed reply. Not checked on a phone.

## 2026-12-05 13:00 khetan: paper test passes: GENUINE on the clean print, FORGED on the pen forgery
- Khetan printed BMSCE-2026-000003 twice and over-wrote SGPA 7.20 to 9.20 on one with a pen. Khetan reports /xray works on a phone.
- Verified on PROD, both original 3000x4000 photos uploaded in Chromium at 390 px: clean = GENUINE 8/8 (4.6 s); forged = FORGED, "SGPA: printed 9.20. Sealed 7.20.", other 7 match (4.8 s).
- One photo of each, one pen, one printer. Not verified: QR width with a ruler; other lighting or angles; which phone and whether its built-in reader was used.
## 2026-12-05 16:30 ishan (side chat): mentor pitch script, docs only
- Added docs/MENTOR-SCRIPT.md (3.5 min, Manya / Ishan / Khetan; "one of these is fake" hook) and docs/TECH-SCRIPT.md (3 min technical walkthrough, Khetan then Ishan, plus a how-it-works reference; constants checked against seal.ts, run.ts, sharpness.ts). No code touched. The xray/package changes in the tree belong to the P6 session.
- Not verified: the optional pen-forgery bonus round (pen change on real printed paper has never been photographed through X-Ray).

## 2026-12-05 17:05 ishan: P6 done on the software side (offline reader, PWA, /demo, Kannada line)
- Slice 3: /demo presenter (src/app/demo: nine steps, Say / Do / They should see, arrow keys, an Online/Offline badge that turns amber), Kannada verdict line under the headline (src/lib/xray/kannada.ts, lang="kn", Noto Serif Kannada; wording to be checked by a Kannada reader), /demo added to the service worker's saved pages. Checked in Chromium on dev: /demo at 1280 and 390 px (no horizontal overflow, badge reads Offline when the network is off), X-Ray result at 390 px shows the line and the red box. ACCEPTANCE P6 written; TASKS P6 ticked for the software side.
- Slices 1-2 below.
- Offline reader: src/lib/xray/rectify.ts cuts every field box out of the photo flat and upright through the QR homography; src/lib/xray/tesseract.ts reads each strip with tesseract.js from self-hosted files (public/ocr: worker, the three LSTM core builds, eng.traineddata.gz, ~15 MB; only the LSTM cores are needed because v7 defaults to LSTM-only). XRay.tsx readPrinted(): server reader first; if it is offline, busy, off or errors, the phone reader runs (needs jsQR corners, so not on an approx hit). Strict: line confidence under 80 gives no value (can't tell). run.ts: for a tesseract read, a difference that is only spaces counts as the sealed text ("PA SS", "B.E.CS"); any other difference stays a mismatch. Tuned on the real renders in .playwright-mcp: genuine and forged read perfectly (forged: SGPA 9.99 vs 9.90); blurred strips (sigma 1.5 to 5) read empty or under 80, so they give CAN'T TELL, not FORGED.
- Copy stays honest: the footer says the photo never left the phone only when the phone was offline; if the server got the photo first it says so.
- PWA: src/app/manifest.ts (starts on /xray), icons in public/icons, public/sw.js (pages and /_next/static saved at install; /ocr and static cache-first; pages and /api/register network-first; never POSTs or /api/ocr), registered in production only (src/components/pwa/RegisterSW.tsx). XRay warms the phone reader 2.5 s after opening when online and not on data saver. eslint now ignores public/**.
- Bug found on the way: precaching the same file from three pages at once with cache.add left the worker stuck in "installing" forever. Fixed with one deduplicated list and four fetches at a time.
- Verified: gate passed (typecheck, lint, 114 tests). Production build served on :3200, Chromium via Playwright: with the network switched off, /xray opens from the cache and cert-forged.png gives FORGED "SGPA: printed 9.99. Sealed 9.90.", cert-genuine.png gives GENUINE 8 of 8, no /api request made; /v opens offline; an unvisited page falls back to /xray. NOT verified: a real phone in airplane mode, iOS (IndexedDB eviction), the Vercel deploy.

## 2026-12-05 16:05 ishan: untracked probe file in src/lib/xray (not mine, left alone)
- src/lib/xray/zz-probe.test.ts (untracked, 13:06) was written by another Claude session in this folder, not by this P5 session. It calls findQrInCrops with a hint argument and reads an image from another session's temp dir. I did not edit, run, commit or delete it. Whoever owns it: finish or delete it before pushing, so it doesn't land in `git add -A`. My P5 work is pushed (tag review-1 on 3c1c642, docs fix on 7bc37d1).

## 2026-12-05 15:50 ishan: P5 sharpness gate (blurred text never gives FORGED)
- New src/lib/xray/sharpness.ts: median edge width of the printed strokes in mm of paper, inside the field boxes the QR corners give (px per mm from the QR side), measured on the same ~1600 px image the reader gets. run.ts: above MAX_EDGE_MM (1.2) it skips OCR, marks every field unreadable and verdict() gives CANT_TELL; reason "blurry". Wired in XRay.tsx through capture.ts photoEdgeMm.
- Threshold from data: sharp page 0.3-0.4 mm, real screen photo 0.40, blur sigma 1.5/2/3 = 0.76/1.10/1.73 mm, sigma 5 = 2.48 mm. On prod Gemini read every field right through sigma 3 (1.73 mm) and guessed wrong at sigma 5, so 1.2 mm sits well before it breaks. Side effect: a photo that Gemini could read at 1.2 to 1.7 mm now asks for a retake (safe side).
- Verified: vitest 109/109 (new: sharpness.test.ts incl. the real fixture photo, 2 run.test cases), tsc, eslint clean. Local browser (dev :3100): cert-textblur (sigma 5) and cert-tb-3 give CAN'T TELL "too blurry", 0 /api/ocr requests; cert-tb-1.5 and cert-genuine.png still call /api/ocr (local has no Gemini key, so they end "reader switched off").
- Prod after the 218207b deploy, real Gemini gemini-3.5-flash-lite: cert-textblur (sigma 5) and cert-tb-3 give CAN'T TELL "too blurry" with no /api/ocr response; cert-tb-1.5 and cert-genuine.png give GENUINE 8 of 8; cert-forged.png gives FORGED "SGPA: printed 9.99. Sealed 9.90.". node scripts/gate.mjs passed (typecheck, lint, 109 tests). Tagged review-1.
- Not verified: a real phone photo that is slightly soft (the 1.2 mm gate has only been tuned on one real photo, a screen, plus synthetic blur).

## 2026-12-05 15:15 ishan: P5 prod smoke test found a rule-3 violation (blurred text gives FORGED)
- Ran on prod with Playwright (route handlers cleared first; /api/ocr model gemini-3.5-flash-lite): /v genuine seal in 1.05 s; /api/sign no passcode 401; no secret names in /xray chunks; vitest 101/101; a QR-destroying blur gives NOT SEALED, nothing sent.
- **Bug:** cert-genuine.png with only the text blurred (QR sharp, sharp.blur(5), .playwright-mcp/cert-textblur.jpg) gives FORGED "Name: printed suhan. Sealed Ishan.", 6 of 8 fields mismatched. Cause (confirmed from the response, not yet fixed): Gemini returns confident wrong guesses for text a human can't read, and MIN_CONFIDENCE only helps if confidence varies (it is always 1.0). Nothing in the pipeline measures photo sharpness. This breaks product rule 3 and demo-check row 6.
- Not run: pasted QR, Mail Seal (/mail 404 on prod, Khetan's P13 not shipped), offline, any real phone item.

## 2026-12-05 14:45 ishan: P4 checked on prod with real Gemini
- Prod (after the 9a234cc deploy), Playwright, model gemini-3.5-flash-lite: cert-genuine.png gives GENUINE 8 of 8 with 8 green boxes; cert-forged.png gives FORGED "SGPA: printed 9.99. Sealed 9.90.", red filled box on SGPA with the "sealed 9.90" tag and nose line, 7 green boxes. Screenshots in .playwright-mcp/prod-cert-*-p4.png (gitignored).
- A first prod run showed FORGED on the genuine image: not a prod bug; my earlier local page.route fake OCR reply was still active in the test browser (response model "test-intercept"). Re-run after unrouteAll gave the results above. Lesson added to LEARNINGS.
- Not verified: real tilted or rotated phone photos, sound, vibration, BarcodeDetector on a phone.

## 2026-12-05 14:20 ishan: P4 leftovers (landing /register link, reduced motion, no-boxes fallback)
- Landing footer now links to /register (Khetan's request). Pulled Khetan's qr-search fix first: typecheck and vitest 101/101 pass.
- Verified in local Chromium (dev server, OCR reply intercepted because local has no Gemini key): with reduced motion emulated, cert-forged.png gives FORGED, 8 boxes, every animation 1 ms and finished; with a photo cropped to the QR only (sharp, 4x), the verdict and table are unchanged, 0 boxes, and the page says the fields could not be mapped; 0 console warnings or errors.
- Not verified: prod with real Gemini; real tilted or rotated phone photos; sound and vibration; BarcodeDetector on a real phone (Khetan's new path).

## 2026-12-05 12:45 khetan: P3 fix, X-Ray finds the QR in the screen photo (Ishan asked Khetan to fix it)
- Added xray/qr-search.ts: phone's BarcodeDetector first, then jsQR whole, then jsQR on area-resized, blurred crops of the busiest squares. Fixture: tests/fixtures/photos/screen-moire-000003.jpg.
- Verified: vitest 101/101 (new: whole-frame read fails on the fixture, crop search reads it, signature verifies, corners on the QR); typecheck; eslint 0 errors. Local /xray in Chromium with the original 3000x4000 photo: seal found and verified in about 10 s, field boxes drawn; OCR is off locally.
- Removed the earlier spike .cjs, which had made lint fail.
- Verified on PROD (commit 2545a32), original photo uploaded in Chromium at 390 px: GENUINE, 8 of 8 fields match, boxes sit on the values, about 12 s from choosing the file.
- Not verified: a phone; BarcodeDetector (absent on this laptop); paper; time on a photo with no QR.

## 2026-12-05 12:35 khetan: X-Ray QR miss reproduced on the original photo (cause narrowed, not fixed)
- Ran jsQR (node + sharp) on Khetan's 3000x4000 screen photo: no hit on the whole page at any tried size; hit on a crop around the QR once resized and blurred. Pattern fits screen moire plus a dense (version 17) QR; not shown for paper.
- Prototype in docs/agent/handoff/khetan-qr-spike.cjs finds it automatically (1 of 108 tries). qr.ts/capture.ts are Ishan's: not edited; request is in Khetan's handoff.

## 2026-12-05 12:20 khetan: first phone test of a real seal (part: /xray did not find the QR)
- Khetan scanned the QR of BMSCE-2026-000003 (shown on a laptop screen) with a phone: prod /v showed "Signature valid, key pinned" with issuer, seal ID, Name and USN (screenshot; the other fields were below the fold).
- Prod /xray on a photo of the whole page on the same screen: NOT SEALED, "No Pinocchio seal found in this photo". The photo shows strong moire; that this is the cause is a guess, not tested.
- Not verified: /xray on a paper print or a zoomed photo.
## 2026-12-05 13:45 ishan: P4 overlay (part: phone checks left for P5)
- homography.ts (own 4-point solver; perspective-transform dep removed), fieldQuads() with a sanity check; UVScanPhoto: SVG polygons in photo px over the <img>, zoomed to fields + labels + QR, red filled box + nose line + "sealed X" tag on a mismatch; Stamp delayMs (lands after the sweep); feedback.ts thunk (Web Audio) + vibrate (FORGED/GENUINE), audio primed in the tap; EXIF aspect guard hides boxes if the <img> and bitmap disagree.
- Verified: typecheck; vitest 95/95; eslint clean on changed files. Playwright local dev, cert-forged.png with /api/ocr intercepted in the test browser (local has no Gemini key): FORGED, all 8 boxes on their values at 1440 and 390 px, red box on SGPA 9.99 with "sealed 9.90", no horizontal overflow, 0 console errors/warnings.
- Field boxes from the real jsQR corners are within 1.55 px of the affine estimate; the sheet's far corners drift ~6 px (jsQR estimates the bottom-right corner).
- Not verified: prod with real Gemini; real tilted/rotated phone photos; sound and vibration; reduced motion in a browser; the no-boxes fallback in the UI.
- Spike on .playwright-mcp/cert-genuine.png: jsQR corners are the QR symbol's outer corners (3.785 px/mm); projecting the A4 page corners from the QR alone lands within ~1 px of the rendered page edges; jsQR's estimated bottom-right is 0.3 px from the affine prediction.

## 2026-12-05 12:12 khetan: P12 done (demo seed on prod)
- Khetan ran scripts/seed-demo.mjs against prod; the register now holds BMSCE-2026-000003 to -000008, issued 06:39:00 to 06:39:02 UTC.
- Verified on PROD in Playwright: /register shows "All 8 entries recompute and every link holds", none revoked.
- Not verified: the printed /c URLs themselves were not opened; saving them is Khetan's step (the register cannot rebuild them).

## 2026-12-05 12:10 khetan: P12 slice K3 register (part: seed not run, prod not checked)
- Built GET /api/register (whole snapshot, no-store, no per-ID lookup), register.ts read + verifyChain (WebCrypto), /register (ledger with chain links, Verify chain, honest limits) and scripts/seed-demo.mjs.
- Verified: typecheck; vitest 82/82; eslint on the new files. Playwright on local dev against the real Supabase: 2 entries (BMSCE-2026-000001 at 11:41:25 IST, -000002 at 11:58:33 IST), "All 2 entries recompute and every link holds" (SQL hashes match the browser's), 0 console errors, no overflow at 390 px; tampered, empty and 500 replies faked in the browser show the right states.
- K1 follow-up: both signed certificates are listed in the register. Which one came from prod is not known.
- Not verified: the seed script against a real server (it writes permanent rows; not run); /register on Vercel; reduced-motion in a browser.
## 2026-12-05 12:40 ishan: P3 done
- Real seal BMSCE-2026-000002 (signed on prod /issue by Ishan, "Listed in the register": real sign + Supabase append work, Khetan's P10 open item).
- Verified on PROD with that seal: /v valid truth card at 390 px (8 fields, key bmsce-2026 19d5 68db), no seal-carrying request; /xray with a screenshot of /c -> GENUINE 8 of 8 (1440 px); same page with SGPA edited 9.90 -> 9.99 -> FORGED "SGPA: printed 9.99. Sealed 9.90.", SGPA row first (390 px). 0 console errors, no horizontal overflow.
- Fixed: FieldRow truncated USN / certificate no. / date at 390 px -> values wrap, status stacks under the value on phones (f390f14), re-verified on prod.
- Gate: typecheck, lint 0 errors, vitest 62/62.
- Not verified: a real phone camera photo of a printed page (P5).
- Verified on PROD after push (commit 97d5960): GET /api/register 200 with 2 entries, cache-control no-store; /register at 390 px, "All 2 entries recompute and every link holds", no overflow, 0 console errors.
- Not verified: the seed script against a real server (it writes permanent rows; not run); reduced-motion in a browser.

## 2026-12-05 12:25 ishan: P3 X-Ray core, api/ocr, /v (part: no real-key seal tested yet)
- Built server/gemini.ts (labels-only prompt, JSON schema, key then model rotation), /api/ocr (injectable handler, JPEG check, 20/5min per IP, {fallback} not HTTP errors), lib/xray/{capture,qr,ocr-client,run}.ts, /v truth card, /xray (stamp + FieldRow table + sent-where footer), brand/SiteHeader. Commit 1685b65.
- Verified: gate (typecheck, lint 0 errors, vitest 54/54; 24 new tests cover rotation, 429/400/5xx/budget, every verdict path, QR corner mapping).
- Verified on PROD: POST /api/ocr with a synthetic JPEG -> 200 source gemini, model gemini-3.5-flash-lite, 8/8 fields exact (SGPA 9.20), 8.2 s. Gemini keys work.
- Verified in Playwright: /v FORGED (local, 390 px) and NOT SEALED unknown issuer (prod, 1440 px), 0 console errors, no request carries the seal; /xray with a QR PNG -> jsQR decodes, FORGED, /api/ocr not called. Local /api/ocr -> {fallback, disabled} (no Gemini keys in .env.local).
- Fixed: stamp's 1.5x landing caused a brief sideways scroll at 390 px -> overflow-x-clip on /v and /xray mains. QR retry sizes now 1600/2400/1200 (Khetan saw jsQR fail at ~1120 px).
- Not verified: /v valid view and /xray GENUINE/FORGED-with-rows (need a seal from the real issuer key: issue one at /issue); a phone photo; gemini confidence is always 1.0 (not a useful signal; ambiguity guard in compareField still applies).

## 2026-12-05 12:00 khetan: P11 slice K2 /c printable certificate (part: not yet printed on paper)
- K1 follow-up: Khetan reports signing a certificate. The listed status arrived as unfilled template text ("[Listed / Not listed]" local, "[Listed / Not listed / not tried]" prod), so register listing is NOT recorded as verified and P10 stays unticked.
- `/c#<seal>` (src/app/c/*): verifies on the device against trust.ts (anything else is refused), draws A4 with QR and label/value boxes at templates.ts mm, values Plex Sans 600 14 pt (wraps to 2 lines; Print blocked if still too long), frame/rosettes/microtext/emblem outside the fields, "Verify only at pinocchio-seal.vercel.app/xray", "SPECIMEN · Pinocchio demo". /issue links to it (new tab).
- Verified: typecheck; vitest 38/38; eslint src/app/c src/app/issue clean. Playwright on local dev with seals signed by the reference TEST key (pinned key swapped inside the test browser only): QR box 146,108,48x48 mm and value boxes x=64, y=98..196, 72x10 mm; print-to-PDF 1 page 595x842 pt; no /api/ calls from /c; 390 px no horizontal overflow; /issue link opens /c in a new tab.
- Verified: jsQR decodes the rendered page at 1600/2000/2400/3600 px long side (3 seals), corners within about 0.25 mm of the template. It did not decode 2 of 3 at about 1123 px long side.
- Not verified: a paper print; a phone photo; /c with a seal from the real issuer key; the Vercel deploy.

## 2026-12-05 11:40 ishan: P1 done
- GEMINI_API_KEYS, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY added on Vercel Production (Preview skipped: only main deploys).
- Pushes to main now auto-deploy (both P2 pushes did). Redeployed production with the new env: Ready in 47s, aliased to pinocchio-seal.vercel.app.
- Verified: curl https://pinocchio-seal.vercel.app/ -> 200, landing copy present, CSP header present, no login wall.
- Not verified: the Gemini and Supabase keys themselves (first used in P3 /api/ocr and Khetan's P12).

## 2026-12-05 11:20 ishan: P1 deploy leftovers (part)
- Vercel project connected to GitHub (`vercel git connect`): pushes to main now deploy. pinocchio-seal.vercel.app was already on the project.
- Khetan (Harshit-Khetan-31) is already a collaborator.
- Verified: `npm run build` OK; `grep -rl PINOCCHIO_ISSUER_SECRET .next/static` finds nothing.
- Not done: GEMINI_API_KEYS, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY are not on Vercel yet (values needed from Ishan).
## 2026-12-05 11:25 khetan: P10 slice K1 /issue and api/sign (part: live sign not run)
- POST /api/sign (injected deps, fake-DB vitest), /issue on Ishan's brand components, supabase/schema.sql, scripts/spike-mail.mjs.
- Verified: typecheck; vitest 30/30; eslint 0 errors. Playwright against local dev, 1280 and 390 px: the real route returned 401 for a wrong passcode; the success card and recent list were checked with a MOCKED /api/sign response; no horizontal overflow.
- Not verified: a real sign with the right passcode writing to Supabase; schema.sql run on Supabase; the Vercel deploy.

## 2026-12-05 11:08 ishan: P2 I2 design system and landing (done)
- Tokens (globals.css), fonts (layout.tsx), brand/* (Guilloche, Seal, Stamp, Microtext, HashChip, FieldRow, UVScan, QrCode, PaperCard) and ui/* (Button, Chip, DropZone, Toaster) pushed at 11:01 for Khetan.
- Landing `/`: hero with a specimen marks card (SGPA 9.20 struck, nose line to "sealed 7.20", FORGED stamp), two doors (/xray, /mail), four-step how-it-works, proves / doesn't-prove ledger, key-fingerprint microtext footer.
- Verified: typecheck, eslint, vitest 17/17 (new tests/qrcode-box.test.ts pins the QR symbol to the exact mm box). Playwright at 1440x900 and 390x844: no horizontal overflow (fixed a 26 px one), no console errors.
- Not verified: FieldRow, UVScan, HashChip, DropZone on screen (no page uses them yet; P3/P4 will); prod deploy (Vercel auto-deploy was still not connected at P1).

## 2026-12-05 11:20 khetan: P10 issuer console and POST /api/sign (part, slice K1)
- `POST /api/sign` (src/app/api/sign/{route,handler,issue}.ts): JSON size cap, passcode check first (401, constant-time), zod + template input rules (400, names the field), next_seal_no, BMSCE-2026-<6 digits>, payload v/kid/iss/typ/tpl/id/iat (iat = today in India), issueSeal with the env key, append_entry, returns {id, seal, url, registered}. The append failing still returns the seal, with registered:false. The env key must match the pinned public key for its kid, or 500.
- `src/lib/register.ts`: the Supabase adapter for next_seal_no and append_entry (behind a SealRegister interface).
- `/issue` (src/app/issue/{page,IssueConsole}.tsx): passcode + mc-v1 fields, brand Seal/QrCode/PaperCard, "recently issued" list in localStorage (read with useSyncExternalStore).
- Verified: vitest 30/30 (13 new in src/app/api/sign/handler.test.ts: fake register, 401/400/500 paths, IST date edge 20:30Z → 6 Dec, independent sha256 of the canonical payload); tsc clean; eslint clean on the new files. Dev server with dummy env: /issue 200, /api/sign with no or wrong passcode 401.
- Not checked: the 200 path against real Supabase (supabase/schema.sql is not yet run on the project); /issue on screen (no Playwright pass yet); Vercel prod.
- Committed the spike files (supabase/schema.sql, scripts/spike-mail.mjs) with this slice.

## 2026-12-05 10:35 ishan: P1 scaffold, harness, seal port, contracts, deploy (part, nearly done)
- Next 16.5 app plus the vibe-kit harness in two-person mode (LANES, per-person handoff, /sync, seal-auditor, design-system/vercel-deploy/demo-check skills).
- src/lib/seal.ts ported, locked. Verified: npm test, 16/16 against reference/test-vectors.json, including a node:crypto cross-check and a jsQR round trip.
- trust.ts (issuer key bmsce-2026, pub 19d568db…), templates.ts (mc-v1 plus mm layout), contracts.ts, server helpers and CSP headers from pakka-saboot.
- Deployed: https://pinocchio-three.vercel.app (200, CSP present). Issuer env vars set on Vercel.
- Not done: Vercel GitHub auto-deploy (the app needs repo access), Khetan collaborator invite, GEMINI_API_KEYS and SUPABASE_* env vars, the pinocchio-seal.vercel.app domain.

## YYYY-MM-DD: P<n> <name> (done | part k | in progress)
<one-line summary>
- <change, with file paths and measured numbers>
- Verified: <commands run and their results>
- Not checked: <explicit list, or "nothing">
```

## 2026-12-05: Bootstrap
Project created from the vibe-kit template.
- Harness: CLAUDE.md, AGENTS.md, .claude/{settings.json, project.json, hooks, skills, agents}, docs/agent/*, features.json, scripts/gate.mjs.
- Verified: hook smoke test (kit/test-hooks.mjs) passed
- Not checked: gate commands against real code (no code yet).

## 2026-12-05 13:10 ishan: overlay boxes in the wrong place on a real Android phone
- Symptom (phone screenshot, forged SGPA 9.20 photo): boxes have the right size and tilt but sit about 7 rows up and 55 mm left of the printed values; the zoomed view cut the QR off. Same photo run through jsQR in node (probe, not committed): Name box lands on the Name row, so homography.ts and the overlay maths are right.
- Cause (inferred, not seen on the phone): Android's BarcodeDetector corner points are used as the QR corners when the jsQR re-read around them fails. Evidence: only a translation error, jsQR path exact at 960 px and at 3000 px with a hint. Not confirmed on the device.
- Fix: qr-search.ts findQrAnywhere now always gets corners from jsQR (hinted crops, then whole frame, then unhinted crops). If jsQR can't re-read it the phone's hit is returned with `approx: true`; XRay.tsx then draws no boxes (photo + table only) and skips the blur gate (edgeMm null). qr.ts QrHit.approx documents it.
- Verified: vitest 110/110 (new: corners from jsQR not the phone's reader; approx flag), tsc, eslint clean. Not verified: on the phone after deploy.

## 2026-12-05 17:10 ishan: college portal, admin page, 3D book shelf (final push)
- /college: batch marks entry (5 subjects with credits, rows typed or pasted from a spreadsheet), SGPA on the 10-point scale and PASS (>=40 in every subject) worked out in src/lib/grades.ts, then one /api/sign call per student (mc-v1, same template and contract). 401/429 stop the batch. Results go into the same localStorage list /issue shows.
- /admin: links to every tool plus RegisterView (imported as is).
- Landing: nav links and a "whole ledger" shelf of four CSS 3D books (Book3D, motion in globals.css .book3d; still under reduced motion).
- Verified: tsc, vitest 206/206 incl. grades.test.ts (hand-calculated), eslint on new files; Playwright on local dev: paste 3 rows gives 8.69 PASS / 5.44 FAIL / 10.00 PASS, wrong passcode stops with "Wrong passcode. Nothing was issued.", book turns on hover (computed transform), admin at 390 px.
- Not verified: a real batch issue (prod register is append-only); local /api/register answers 500 (local env), so the register part of /admin was only seen on prod.