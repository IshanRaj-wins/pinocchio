# Pinocchio: system architecture

![System architecture](architecture.svg)

![X-Ray pipeline](xray-pipeline.svg)

> PNG versions (2400 px, for slides): architecture.png, xray-pipeline.png. Regenerate with `node scripts/make-architecture-diagrams.mjs docs <tmpdir>`. The text below is the source of truth.

## A. The idea in one picture
```
 COLLEGE (issuer)              STUDENT (holder)              ANYONE (checker: HR, warden, judge)
 ───────────────               ────────────────              ─────────────────────────────────
 types the marks   ──sign──▶   gets a printed A4    ──show──▶  1. scans the QR with any camera app
 into /issue                   with a SEAL QR on it              → sees "what this paper MUST say"
        │                                                      2. opens Pinocchio X-Ray, takes 1 photo
        │ (secret key on server signs the fields)                → each printed field compared to the seal
        ▼                                                         → FORGED field gets a red box on the photo
 PUBLIC REGISTER  ◀──── appends a hash of every certificate ──── (checker downloads the whole list,
 (hash chain, revocation)                                          so nobody learns what was checked)

 COMPANY mail server ──DKIM-signed email + offer PDF──▶ STUDENT ──.eml file──▶ /mail: "unchanged" / "edited" / "lookalike domain"
```

## B. Components and trust boundaries
```
┌──────────────────────────── PHONE / LAPTOP BROWSER (trusted zone for checking) ────────────────────────────┐
│  Next.js client pages                                                                                       │
│   /            landing: two doors "Scan a paper" / "Drop an email"                                          │
│   /issue       issuer console (passcode) ─────────────────────────────┐                                     │
│   /c#seal      printable A4 certificate, rendered FROM the seal        │                                     │
│   /v#seal      Quick Check: verifySeal() on device → truth card        │  (no server call at all)            │
│   /xray        X-Ray pipeline (below)                                  │                                     │
│   /mail        upload .eml                                             │                                     │
│   /register    list + "Verify chain" recomputed on device              │                                     │
│                                                                        │                                     │
│  On-device engines: @noble/curves Ed25519 · jsQR · homography · tesseract.js (offline OCR) · service worker│
│  Pinned public keys: src/lib/trust.ts (kid → public key, issuer name)                                       │
└──────────────┬───────────────────────────────┬──────────────────────────────┬──────────────────────────────┘
               │ POST /api/sign                │ POST /api/ocr                │ POST /api/mail   GET /api/register
               │ (fields + passcode)           │ (photo + LABELS only)        │ (.eml bytes)     (whole list)
┌──────────────▼───────────────────────────────▼──────────────────────────────▼──────────────────────────────┐
│  VERCEL SERVER ROUTES (Node runtime, region bom1) · rate-limited · security headers · zod-checked input     │
│   /api/sign      issueSeal() with PINOCCHIO_ISSUER_SECRET_KEY_HEX → append to register → {id, seal, url}   │
│   /api/ocr       Gemini (key rotation) → {fields:{key:{value,confidence}}} or {fallback:true}              │
│   /api/mail      mailparser + mailauth dkimVerify (real DNS) + lookalike → verdict + attachments           │
│   /api/register  GET snapshot · POST revoke (passcode)                                                      │
│  Secrets live ONLY here: issuer secret key, passcode, Gemini keys, Supabase service key                    │
└──────────────┬───────────────────────────────┬──────────────────────────────┬──────────────────────────────┘
               ▼                               ▼                              ▼
     Supabase Postgres (register)      Google Gemini API               Public DNS (DKIM public keys of
     RLS on, no anon access            (reads text only, never          the sender's domain)
                                        sees sealed values)
```
**What crosses each boundary:**
- **The seal** travels only in the URL `#fragment`, which browsers never send to a server.
- **The photo** goes to `/api/ocr` and Gemini only to read the text. Without a network, tesseract reads it on the phone.
- **The register** is downloaded whole, never looked up by ID.
- **The `.eml`** is processed in memory and never stored.
- **The secret key** never leaves the Vercel env.

## C. The seal (format fixed by `reference/seal.mjs`)
```
payload   {v:"1", kid:"bmsce-2026", iss:"BMS College of Engineering", typ:"marks-card", tpl:"mc-v1",
           id:"BMSCE-2026-000042", iat:"2026-12-05", reg:"42",
           f:{name, usn, prog, sem, sgpa, result}}          ← strings only
canonical sorted keys, no spaces (JCS subset)
message   "MUDRE1:" + canonical                              ← internal prefix, unchanged
signature Ed25519(secret key, message)                      ← 64 bytes
seal      "M1." + base64url(canonical) + "." + base64url(signature)
QR text   https://<pinocchio domain>/v#<seal>                ← ~480–490 chars, QR version 17
```
**verifySeal** returns one of:
- `valid`: the signature checks out and the key is pinned;
- `invalid`: the data was edited or signed with the wrong key;
- `unknown-issuer`: the key ID isn't pinned;
- `malformed`.

## D. The X-Ray pipeline (Ishan's core)
```
 photo (camera input)
   │ 1. load with EXIF rotation → downscale to 1600px (keep a 2400px copy)
   ▼
 2. jsQR  ── try 1600 / 1200 / 2000px, attemptBoth ──▶ no QR? → NOT SEALED
   │ returns seal text + the QR's 4 CORNER POINTS
   ▼
 3. verifySeal(seal, trust.ts)  ── on device ──▶ invalid → FORGED · unknown → NOT SEALED
   │ sealed fields f{...}
   ├──────────────────────────────────────────────┐
   ▼                                              ▼
 4a. READ the paper                            4b. LOCATE fields ("the seal is also the ruler")
   /api/ocr → Gemini(photo, LABELS only)          homography(QR corners → paper mm)
   429/offline → tesseract.js on device           × templates.ts layout (mm boxes per field)
   → {value, confidence} per field                → a box per field on the photo
   │                                              │
   └───────────────┬──────────────────────────────┘
                   ▼
 5. compareField(sealed, read, kind)  per field → match / mismatch / unreadable (confidence < 0.6)
 6. verdict(sealStatus, results)     → GENUINE · FORGED · CAN'T TELL (retake) · NOT SEALED
 7. register snapshot (cached)       → listed / revoked / not listed / offline
 8. RESULT SCREEN: UV sweep reveals boxes → stamp thunks in → red box + "nose" line to "sealed 7.20"
                   + per-field table (red rows first) + footer: issuer, key ID, what was sent where
```
**Rule:** the LLM never sees the sealed values and never gives the verdict. The verdict comes from step 6 only.

## E. Mail Seal pipeline (Khetan)
```
 .eml (≤4 MB) → /api/mail (Node runtime)
   ├─ mailparser → From address/domain, attachments (filename, size, sha256, PDF bytes for preview)
   ├─ mailauth dkimVerify (real DNS) → per signature: result, signingDomain, selector, comment
   └─ decide:
        pass + signing domain aligned with From domain        → "Sent by <domain>'s mail server. Attachment unchanged."
        pass + free mailbox (gmail/outlook/yahoo…)            → "Signed by gmail.com, not by the company."
        pass + lookalike (edit distance ≤2 / brand+extra word) → amber warning, domain shown huge
        neutral + "body hash did not verify"                   → "Email or attachment changed after sending."
        no signature / key not in DNS                          → "Can't tell (no signature, or key rotated)."
```

## F. Data model (Supabase, one table, append-only)
```sql
register(
  seq          bigserial primary key,
  seal_id      text unique not null,        -- e.g. BMSCE-2026-000042 (no names stored)
  payload_hash text not null,               -- sha256(canonical) hex
  kid          text not null,
  issued_at    timestamptz not null,
  prev_hash    text not null,               -- entry_hash of seq-1 (genesis for first)
  entry_hash   text not null,               -- sha256("PINOCCHIO-REG1" ‖ prev_hash ‖ seal_id ‖ payload_hash ‖ issued_at)
  revoked_at   timestamptz, revoke_reason text
)
-- RLS on, no policies, revoke all from anon/authenticated; append_entry() locks the head (FOR UPDATE);
-- trigger: rows can't be updated except to set revoked_at once.
```

## G. API contracts (`src/lib/contracts.ts`, locked at 10:40)
| Route | Request | Response |
|---|---|---|
| `POST /api/sign` | `{passcode, fields:{name,usn,prog,sem,sgpa,result}}` | `200 {id, seal, url}` · `401` · `400 {error,message}` |
| `POST /api/ocr` | `{image: base64 JPEG ≤ ~1.5 MB, tpl:"mc-v1"}` | `{source:"gemini", fields:{[key]:{value,confidence}}}` or `{fallback:true}` |
| `POST /api/mail` | raw `.eml` (≤ 4 MB) | `{verdict, dkim:{result,domain,selector,comment}, from:{address,domain}, aligned, freeMailbox, lookalike, attachments:[{filename,size,sha256,mime,b64?}]}` |
| `GET /api/register` | — | `{head, entries:[{seq,seal_id,payload_hash,kid,issued_at,prev_hash,entry_hash,revoked_at}]}` |
| `POST /api/register/revoke` | `{passcode, seal_id, reason}` | `200` · `401` |

## H. Code map (owner in brackets)
```
pinocchio/
├─ reference/                     LOCKED: seal.mjs, test-vectors.json, dkim-test.mjs
├─ docs/  ARCHITECTURE.md PLAN.md DESIGN.md LANES.md brief/ agent/
├─ supabase/schema.sql            [Khetan]
├─ scripts/make-issuer-key.mjs    [Ishan]
├─ public/ocr/                    tesseract worker + core wasm + eng.traineddata   [Ishan]
└─ src/
   ├─ app/
   │  ├─ page.tsx                 landing                         [Ishan]
   │  ├─ v/  xray/                Quick Check, X-Ray              [Ishan]
   │  ├─ issue/  c/  register/  mail/                             [Khetan]
   │  └─ api/ ocr/ [Ishan] · sign/ register/ mail/ [Khetan]
   ├─ lib/
   │  ├─ seal.ts (LOCKED) trust.ts templates.ts contracts.ts bytes.ts   [Ishan]
   │  ├─ xray/ capture.ts qr.ts homography.ts ocr-client.ts tesseract.ts run.ts   [Ishan]
   │  ├─ mail/ verify.ts lookalike.ts                                 [Khetan]
   │  ├─ register.ts                                                  [Khetan]
   │  └─ server/ env.ts limits.ts respond.ts db.ts gemini.ts          [shared: Ishan sets up, Khetan uses]
   ├─ components/ brand/ (Guilloche, Seal, Stamp, Microtext, HashChip, FieldRow, UVScan, QrCode) [Ishan]
   │              ui/ (Button, Chip, Sheet, DropZone, Toaster)                                     [Ishan]
   └─ proxy.ts                    rate limits                                                       [Khetan]
```

## I. Threat model, condensed (full version in docs/brief/CONCEPT.md)
- **Caught:**
  - a field changed with a pen or a photo editor;
  - a whole page regenerated by AI with a new QR;
  - a genuine QR pasted onto a fake page;
  - an emailed PDF that was edited.
- **Honest "can't tell":** a blurry photo, or a DKIM key that has been rotated.
- **Not stopped (and we say so):**
  - someone holding another person's genuine paper;
  - a QR that points to a fake verifier site. The defence is "Verify only at <domain>" and the in-app X-Ray.
  - a scammer's own domain with valid DKIM. It is flagged with the domain shown large, but not blocked.

---
