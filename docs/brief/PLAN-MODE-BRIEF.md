# Mudre — brief for Claude Code plan mode

Paste this whole file into Claude Code in **plan mode**, together with the `reference/` folder and your own GitHub repo references. Read `CONCEPT.md` for the why. Times assume the final pitch is around 17:00 IST; shift if the organisers say otherwise.

## 0. Product in one paragraph
Mudre puts an Ed25519-signed seal (a QR code) on every certificate a college issues. Anyone can scan it with a phone camera to see what the paper must say. **X-Ray** takes one photo of the paper, reads the QR and the printed text from the same image, and marks each field green (matches), red (forged) or amber (can't read, retake), with boxes drawn on the photo. **Mail Seal** takes an email file (`.eml`) and uses the sender's DKIM signature to prove an attached offer letter came unchanged from that domain's mail server. A **Public Register** lists every issued seal ID in a hash chain, with revocation.

## 1. Rules that must never be broken
1. **The seal format is `reference/seal.mjs`, byte for byte.** Port it to `lib/seal.ts` and make `reference/test-vectors.json` pass in a unit test before any UI uses it. Issuer and verifier share this one module. Never change the format.
2. **AI reads, math decides.** The OCR/LLM call receives the photo and the field *labels* only. Never send the sealed values to the LLM (it would "agree" with them) and never let the LLM produce the verdict. Verdict = `verdict()` from the reference.
3. **Never force a binary verdict.** Low OCR confidence or ambiguous characters → `unreadable` → amber "Can't tell, retake photo".
4. **The issuer secret key lives only in a server env var** (`MUDRE_ISSUER_SECRET_KEY_HEX`). Never in client code, git, logs or chat. Public keys are pinned in `lib/trust.ts`.
5. **The seal never leaves the phone during a check.** It travels in the URL fragment (`/v#M1....`). Verification runs client-side. Don't add analytics or server calls on `/v`.
6. **The camera-app path is convenience, the X-Ray path is the trusted one.** X-Ray runs inside our app with pinned keys. Print "Verify only at <our domain>" under every QR.
7. **Don't guess APIs.** Read the installed package's own types/README before using it. Known traps are listed in section 8.
8. Small commits, test before commit, never force-push or rewrite history. Tag `pre-event`-style checkpoints before each judge visit.

## 2. Stack (pick yours if your reference repos differ, but keep the libraries in bold)
- Next.js (App Router) + TypeScript + Tailwind + shadcn/ui, deployed on **Vercel free** (HTTPS is required for the phone camera).
- Crypto: **`@noble/curves` 2.4.x** → `import { ed25519 } from '@noble/curves/ed25519.js'` (tested).
- QR: **`qrcode` 1.5.x** to generate, **`jsqr` 1.4.x** to read from a photo (tested round trip).
- OCR primary: **Gemini API free tier** via a server route; model name from env `GEMINI_MODEL` (copy the exact ID from AI Studio's Rate limit page). OCR fallback/offline: **`tesseract.js`** in the browser (check the installed major version's API).
- Email: **`mailauth` 8.2.x** + **`mailparser` 3.15.x** in a Node-runtime route (not Edge), real DNS (tested with a fake resolver).
- Register storage: Supabase free Postgres (or any free KV). One table.
- Tests: Vitest for `lib/`.

## 3. Architecture

```
Issuer (laptop)                       Holder (paper)                 Checker (any phone)
/issue  --POST-->  /api/sign  ---->   printed A4 with seal QR  ---->  camera app → /v#seal  (Quick Check, on-device)
   (passcode)     (secret key,                                         Mudre app → /xray     (trusted path)
                   register append)                                         │ one photo
                                                                            ├─ jsQR: seal from the photo → verifySeal (on-device)
                                                                            ├─ OCR: /api/ocr (Gemini) or tesseract.js (offline)
                                                                            └─ compareField per field → verdict → overlay
Email file (.eml) → /mail → /api/mail → mailauth dkimVerify + mailparser → verdict + attachment preview
Public: /register (hash chain of {seal id, sha256(canonical), issued_at, prev_hash}), /api/register
```

### Routes
| Route | Owner | What |
|---|---|---|
| `/issue` | A | Form for template `mc-v1` fields, passcode gate (env `MUDRE_ISSUER_PASSCODE`), calls `/api/sign`, opens `/c/[id]` |
| `/api/sign` | A | Validates fields, builds payload, `issueSeal`, appends register entry, returns `{id, seal, url}` |
| `/c/[id]` | A | Printable A4 certificate (print CSS). Large clear text, QR ≥ 4.5 cm with quiet zone, "Verify only at <domain>" |
| `/v` | B | Reads `location.hash`, `verifySeal` with pinned keys, shows the **sealed truth card** (what the paper must say) + "Now X-Ray the paper" button |
| `/xray` | B | Camera/upload → one photo → QR from photo → verify → OCR → compare → verdict screen + overlay |
| `/api/ocr` | B | POST image → Gemini structured output `{fields: {key: {value, confidence, box: [ymin,xmin,ymax,xmax] 0-1000}}}`. On 429/error return `{fallback: true}` so the client runs tesseract.js |
| `/mail` + `/api/mail` | A | Upload `.eml` → DKIM result, signing domain, From domain alignment, lookalike warning, attachment list + preview |
| `/register` + `/api/register` | A | List entries, head hash, revoke (passcode) |

### Certificate template `mc-v1` (fields and comparison kind)
| key | label printed | kind |
|---|---|---|
| name | Name | text |
| usn | USN | exact |
| prog | Programme | text |
| sem | Semester | exact |
| sgpa | SGPA | exact |
| result | Result | text |
Plus `id` (Certificate No., exact) and `iat` (Date of issue, exact) printed and compared too. Keep 6–8 fields; QR stays at version ~17 (480-char URL, tested). Labels left, values right, one field per row, ≥ 14 pt values, high contrast, no background art behind values.

### Verdict screen
- Big state: **GENUINE** (green) / **FORGED** (red) / **CAN'T TELL — retake** (amber) / **NOT SEALED** (grey).
- Per-field rows: label, printed (read), sealed, status. Red rows first.
- Overlay (SHOULD): the photo with a box per field; red boxes show the sealed value floating above ("sealed: 7.20").
- Footer: issuer name + key ID, register status (listed / revoked / not listed / offline), "Checked on this phone. Nothing uploaded." (true for the seal; say "photo sent for reading" when Gemini is used).

### Mail Seal verdicts
- `pass` + signing domain aligned with From domain → "Sent by **<domain>**'s mail server. Attachment unchanged."
- `pass` but domain is a free mailbox (gmail.com, outlook.com, yahoo.com…) or doesn't match the company named → "Signed by **gmail.com**, not by the company."
- `pass` + lookalike (edit distance ≤ 2 or contains a famous brand + extra words, e.g. `infosys-careers.co`) → amber warning.
- Not `pass` with comment "body hash did not verify" → **"Email or attachment changed after sending."**
- No signature / key not found in DNS → "Can't tell (no signature, or the company has rotated its key)."

## 4. Who builds what (parallel, no shared files except `lib/seal.ts`)
- **Coder A (Claude account 1): Issuer, Register, Mail Seal, deploy.** First 20 min: create the repo, deploy hello-world to Vercel, port `lib/seal.ts` + vectors test, push. Coder B pulls `lib/seal.ts` and never edits it.
- **Coder B (Claude account 2): Quick Check, X-Ray, overlay, offline.** Starts with the OCR spike while A ports the seal (doesn't need it yet).
- **Person C: pitch, evidence and test material.** Prints certificates, makes forgeries (pen; MS Paint/phone markup; one AI-edited image made with an ordinary image tool), exports genuine `.eml` files from their own inbox (Gmail → ⋮ → Download message), collects judges' names at Review 1 for personalised certificates, checks the "verify" items in `CONCEPT.md`, records the backup video, owns the deck.

## 5. Slices, matched to judge visits
| Time | Coder A | Coder B | Person C |
|---|---|---|---|
| 09:50–10:20 | Repo, Vercel deploy, `lib/seal.ts` + vectors green | **OCR spike:** print/screen a sample certificate, phone photo → Gemini JSON and tesseract.js. Record accuracy per field in `docs/LESSONS.md` | Ask organisers final pitch time; print 3 sample pages from the reference QR to test scanning |
| 10:20–12:00 | `/issue` → `/api/sign` → `/c/[id]` printable | `/v` truth card; `/xray` photo → QR from photo → `verifySeal` | Forgery kit; `.eml` samples; slide outline |
| 12:00–13:10 | Register table + list page; seed 5 demo certificates; prod deploy | OCR → `compareField` → results table + verdict | Print demo certificates; rehearse the 60 s Review-1 demo |
| **13:20 Review 1** | Show: issue → print → **pen forgery → photo → red row** | | Collect judges' names |
| 13:30–15:15 | Mail Seal (`/mail`, `/api/mail`, lookalike check); revoke | Overlay boxes + floating sealed value; PWA offline + tesseract fallback; airplane-mode test | Personalised "Certificate of Judging" per judge; deck draft |
| 15:15–15:45 | Polish, error states, security headers, rate limit on `/api/*` | Polish, retake flow, slow-network states | Deck final |
| **15:45 FEATURE FREEZE** | Record backup demo video (both phones), fix only blockers | | Rehearse the pitch 3× with the live demo |

**Cut order if late:** register revocation → Kannada line → Mail Seal lookalike check → offline mode → overlay (fall back to the table) → Mail Seal entirely. **Never cut:** issue → print → photo → red row.

## 6. Acceptance tests (run on real phones, Android + iPhone)
1. Vectors test passes in `lib/seal.ts`.
2. Camera app scans a printed certificate → `/v` shows GENUINE truth card in < 2 s.
3. Pen-edited SGPA → X-Ray shows FORGED with the SGPA row red.
4. Genuine QR cut out and taped onto a forged page → FORGED (name/marks mismatch).
5. Certificate with a QR generated by us using a different key → NOT SEALED / FORGED.
6. Blurry photo → CAN'T TELL, never FORGED.
7. Airplane mode (after first load) → seal check still works; OCR uses tesseract.js.
8. Genuine `.eml` with PDF → "unchanged"; same `.eml` with edited attachment → "changed after sending".
9. `/api/sign` without passcode → 401. No secret key in the client bundle (`grep` the build output).

## 7. Prompts to start plan mode
**Coder A:**
> Read PLAN-MODE-BRIEF.md (sections 1–8), CONCEPT.md and reference/. Plan the Coder A track: repo setup and Vercel deploy, port reference/seal.mjs to lib/seal.ts with a Vitest test that passes reference/test-vectors.json, then /issue, /api/sign, /c/[id], the register, and later Mail Seal using reference/dkim-test.mjs as the working example. Follow my reference repos for structure and UI style: <links>. Plan in small slices that each end in a working deploy. Do not change the seal format.

**Coder B:**
> Read PLAN-MODE-BRIEF.md (sections 1–8), CONCEPT.md and reference/. Plan the Coder B track: first an OCR spike comparing Gemini structured output and tesseract.js on a phone photo of a printed certificate, then /v (truth card from the URL fragment), /xray (one photo → jsQR → verifySeal → OCR → compareField → verdict), then the overlay and offline PWA. Import lib/seal.ts from Coder A; never edit it. Follow my reference repos for UI style: <links>. Rule: the LLM never sees sealed values and never decides the verdict.

## 8. Known gotchas (checked today)
- `mailauth` 8.2: **import from the package root**: `import { dkimSign, dkimVerify } from 'mailauth'`. The README's `mailauth/lib/dkim/verify` path does not exist in the published package. A tampered body returns `status.result: 'neutral'` with comment `"body hash did not verify"`, not `'fail'`.
- `@noble/curves` 2.x: the import path ends in `.js` (`@noble/curves/ed25519.js`); use `ed25519.verify(sig, msg, pub, { zip215: false })`.
- `jsqr` on big phone photos: downscale to ~1200–1600 px on the long side first; retry at a second scale if it fails.
- Camera needs HTTPS: test on the Vercel URL, not `localhost`, from phones. iOS Safari has no `BarcodeDetector`; that's why we use jsQR.
- Gemini free tier was cut to about 20 requests/day for Flash in Dec 2025; check your project's actual limits in AI Studio. Use tesseract.js during development; save Gemini calls for testing and the demo. Return `{fallback:true}` on 429.
- QR is version ~17 at error correction M with a 480-char URL: print it ≥ 4.5 cm wide with a 4-module quiet zone. Keep field values short.
- Vercel serverless has no persistent disk: the register must be in a database, not a JSON file.
- Gemini bounding boxes (if used) are `[ymin, xmin, ymax, xmax]` scaled 0–1000 — verify against current docs during the spike; fall back to tesseract.js word boxes.
