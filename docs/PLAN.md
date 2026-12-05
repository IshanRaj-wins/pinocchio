# Pinocchio: PLAN

> Paper can lie. Pinocchio can tell.
> Full architecture: [ARCHITECTURE.md](ARCHITECTURE.md). Lanes and file ownership: [LANES.md](LANES.md). Design rules: [DESIGN.md](DESIGN.md).
> Each person takes ONLY the phases tagged with their name. The detailed plan follows the phase list.

## Phases

### Lane A: Ishan (core: harness, crypto, design system, X-Ray)
**P1: Scaffold, harness, seal port, contracts, deploy [ishan] (I1)**
**P2: Design system and landing page [ishan] (I2)**
**P3: X-Ray core, api/ocr, Quick Check truth card [ishan] (I3)**
**P4: X-Ray overlay with QR-as-ruler, UV sweep, stamp [ishan] (I4)**
**P5: Review freeze, phone tests, backup video [ishan] (I5)**
**P6: Offline OCR and PWA, demo screen, Kannada line [ishan] (I6)**

### Lane B: Khetan (issuing, register, Mail Seal, hardening)
**P10: Issuer console and api/sign [khetan] (K1)**
**P11: Printable certificate page [khetan] (K2)**
**P12: Register snapshot, register page, demo seed [khetan] (K3)**
**P13: Mail Seal [khetan] (K4)**
**P14: Revoke, security headers, rate limits [khetan] (K5)**
**P15: Judges' certificates [khetan] (K6)**

---

# Pinocchio: build plan for Ishan, Khetan and C

## Context
- **Event:** ACM BMSCE 8-hour hackathon, Sat 5 Dec 2026. Planning finished around 10:00.
- **Judging:** the 15:00 review decides the shortlist. The final pitch comes later; C will confirm the time.
- **Idea:** already chosen and stress-tested in this folder (CONCEPT.md, tournament.md, PLAN-MODE-BRIEF.md). There it's called "Mudre"; **the product is now called Pinocchio** (see "Name" below):
  - an Ed25519-signed QR seal on certificates;
  - **X-Ray**, which catches a pen forgery from one phone photo and draws a red box on the changed field;
  - **Mail Seal**, which uses DKIM to prove an emailed offer letter wasn't changed;
  - a hash-chained **Public Register**.
- **Team:**
  - **Ishan** (Claude Pro) builds the core: harness, crypto, design system, X-Ray.
  - **Khetan** (Claude Pro) builds issuing, the register, Mail Seal and hardening.
  - **C** (no Claude) does the pitch, printing, forgeries, `.eml` files and the judges' names.
- **Ready:** Gemini key, Vercel, Supabase, venue printer. **UI direction:** security-print.
- **What has changed since the brief was written:** the review is at 15:00, not 13:20, which buys about 1.5 hours. The aim moves up: by 15:00, demo the **overlay "wow" and Mail Seal**, not only the red row in the table.

## Name: Pinocchio (replaces "Mudre" everywhere the user sees it)
- **Product:** **Pinocchio**. Repo `IshanRaj-wins/pinocchio`, folder `C:\05.12.2026\pinocchio`.
  - Live domain: **https://pinocchio-seal.vercel.app** (PUBLIC_ORIGIN in src/lib/trust.ts).
  - Vercel project: `pinocchio`, or `pinocchio-seal` if `pinocchio.vercel.app` is taken.
  - Keep the origin short. The reference URL had a 24-character origin and came to 480 characters (QR version 17). Add a test that the QR version stays ≤ 18.
- **Taglines:** *"Paper can lie. Pinocchio can tell."* Keep *"Forge the pixels all you want. You can't forge the math."* and *"AI reads. Math decides."*
- **Nose motif:** on a forged field, the red leader line "grows" out of the field to the floating sealed value, like Pinocchio's nose.
  - Use only that line. No character art, and **nothing in the style of Disney's Pinocchio**. Collodi's 1883 story is public domain; Disney's design isn't.
- **What keeps the old name:** the seal's internal format strings, the `MUDRE1:` domain-separation prefix and the `M1.` seal prefix.
  - They're inside the signed bytes and `reference/test-vectors.json`, and brief rule 1 says the format never changes. Users never see them.
  - In code and docs, call the format "seal v1".
- **Renamed:**
  - env vars: `PINOCCHIO_ISSUER_SECRET_KEY_HEX`, `PINOCCHIO_ISSUER_PASSCODE`;
  - register chain tag: `PINOCCHIO-REG1`;
  - every UI string and doc.
  - The Kannada word ಮುದ್ರೆ ("seal") can stay as the text on the red stamp for local flavour.

## Ground rules (from PLAN-MODE-BRIEF.md §1, unchanged)
These are copied into CLAUDE.md and AGENTS.md.
1. The seal format is `reference/seal.mjs`, byte for byte. `src/lib/seal.ts` must pass `reference/test-vectors.json` before any UI uses it, and is locked once it does.
2. **AI reads, math decides.** The LLM gets the photo and the labels only, never the sealed values, and never gives the verdict.
3. Never force a binary verdict. If a field can't be read clearly, the answer is amber "Can't tell, retake".
4. The secret key lives only in a server env var. Public keys are pinned in `src/lib/trust.ts`.
5. The seal stays in the URL fragment. `/v` makes no server calls.
6. Print "Verify only at <pinocchio domain>" under every QR.
7. Read the installed package's types before using an API. The known gotchas are in brief §8.

## Changes I recommend to the brief
1. **The certificate page renders from `/c#<seal>`, not `/c/[id]`.**
   - The server never stores names; the register keeps only hashes.
   - The issuer's console keeps the issued seals in localStorage so they can be reprinted.
2. **The register check is private.** X-Ray downloads the **whole** register snapshot (`GET /api/register`), so the server never learns which certificate was checked. This answers the CIS critique of CoWIN. The snapshot is cached for offline use.
3. **Photo capture uses `<input type="file" accept="image/*" capture="environment">` first.** It works on every phone at full resolution with no permission prompt. A live viewfinder is a stretch goal.
4. **Gemini key rotation.** `GEMINI_API_KEYS=k1,k2,k3` (Ishan, Khetan and C each make a free key) is tried in turn when one returns 429, which roughly triples the free quota. When all keys are used up, `{fallback:true}` → tesseract.js.
5. **Shared contracts are fixed at 10:40 and then locked:**
   - `src/lib/templates.ts`: mc-v1 field keys, labels and kinds, **plus the print layout in mm relative to the QR**;
   - `src/lib/contracts.ts`: API request and response types.
6. **The QR is the ruler for the overlay:** it maps each field's mm box onto the photo through the QR's 4 corners (Part 9). Gemini is used only to read the text, never for boxes.

---

# SYSTEM ARCHITECTURE
This is committed to the repo as `docs/ARCHITECTURE.md`, so both Claude sessions and C build from the same picture.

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

## Part 1: Repo and harness (Ishan, 09:55 to 10:40)
Use the `/new-project` skill, Path B (adopt an existing folder):

1. `npx create-next-app@latest pinocchio --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm`, in **`C:\05.12.2026\pinocchio`**.
   - The **`--src-dir`** flag matters: vibe-kit's node profile already covers `src/` in codePaths.
   - Write the drive as uppercase `C:`, because vitest breaks on a lowercase `c:\`. Reopen VS Code from that path.
2. Copy in the vibe-kit files without overwriting. Run `kit/init.mjs --profile node --name Pinocchio --slug pinocchio`. Create a **public** GitHub repo.
   - Public because Vercel's free Hobby plan may not deploy a collaborator's commits from a private repo, and the repo holds no secrets.
   - Add Khetan with `gh api -X PUT repos/IshanRaj-wins/pinocchio/collaborators/<khetan-gh-user>`.
3. Copy `reference/` to the repo root and lock it. Copy `CONCEPT.md`, `CONTEXT.md`, `PLAN-MODE-BRIEF.md` and `tournament.md` into `docs/brief/`, this plan into `docs/PLAN.md`, and the SYSTEM ARCHITECTURE section into `docs/ARCHITECTURE.md`. Add `docs/brief/README.md` saying: "These files say Mudre. The product is now Pinocchio. The seal format strings `MUDRE1:` and `M1.` stay as they are."
4. **Install every dependency for both people now**, so Khetan never has to edit package.json:
   - runtime: `@noble/curves qrcode jsqr mailauth mailparser @supabase/supabase-js @google/genai tesseract.js motion zod perspective-transform lucide-react sonner`;
   - dev: `vitest prettier @types/qrcode @types/mailparser`;
   - `@serwist/turbopack` comes after the review.
5. Port `reference/seal.mjs` → `src/lib/seal.ts`, keeping the format byte for byte. Write the Vitest test `src/lib/seal.test.ts` as a port of `reference/test.mjs`, then add `seal.ts` to `lockedPaths`.
6. Create `src/lib/trust.ts`, `src/lib/templates.ts` and `src/lib/contracts.ts`.
   - Generate the real issuer keypair with a one-off node script. The public key goes into trust.ts.
   - The secret goes into Vercel env and into both people's `.env.local`, shared over WhatsApp or Signal and never through git.
6b. Write `docs/KHETAN-START.md` (Part 11) and `docs/LANES.md`. Draw `docs/architecture.svg` and export `.png` (Part 7).
7. Vercel: import the repo and set the env vars `PINOCCHIO_ISSUER_SECRET_KEY_HEX`, `PINOCCHIO_ISSUER_PASSCODE`, `GEMINI_API_KEYS`, `GEMINI_MODEL`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Deploy, then open the URL on a phone.

### vibe-kit fixes, made in the pinocchio repo during step 2
The report found two problems: the kit is built for one person, and its node profile is set up for Vite.
- **`.claude/project.json`:**
  - codePaths: `src/`, `next.config.ts`;
  - lockedPaths: `reference/`, `src/lib/seal.ts`;
  - gate: `tsc --noEmit` → `eslint` → `vitest run`, then `next build` as a CI-only check, since Vercel builds anyway.
- **`.gitignore`:** add `.next/`, `.vercel`, `next-env.d.ts`, `*.tsbuildinfo`.
- **Two-person mode:**
  - `.gitattributes`: `merge=union` for `docs/agent/{PROGRESS,LEARNINGS,DECISIONS}.md` and `docs/AI-LOG.md`.
  - `docs/LANES.md`: who owns which folders and phases.
  - TASKS phases are tagged `P2a [ishan]` / `P2b [khetan]`.
  - Per-person handoff files: `docs/agent/handoff/{ishan,khetan}.md`. Patch `session-context.mjs` to load the file whose name matches `git config user.name`, falling back to `HANDOFF.md`.
  - `CLAUDE.local.md` on each machine (already gitignored): "I am X, my lane is Y, only take my phases."
- **Hackathon git flow:** commit small changes straight to `main`, and always `git pull --rebase origin main` before `git push` (guard.mjs allows this).
  - Replace the heavy `/wrap-up` with a light **`/sync`** skill: typecheck, test, commit, pull --rebase, push.
  - Use `/handoff` when context reaches about 60%.
- **settings.json allow-list:** add `npm run *`, `npm install *`, `npx *`, `git pull *`, `git fetch *`. Keep push as "ask".
- **`.mcp.json`:** add Playwright, so `verify-ui` and `ui-critic` work on both machines.
- **New project skills:**
  - `design-system`: points at `docs/DESIGN.md` and lists the components to use and the banned patterns.
  - `vercel-deploy`: env vars, deploy, a phone check on the prod URL.
  - `demo-check`: walks through brief §6 on the prod URL.
- **New project agent:** `seal-auditor`, read-only. It greps for a secret in the client bundle, for sealed values sent to `/api/ocr`, for any fetch from `/v`, and for any edit to seal.ts.
- **The template itself:** after the event, run `/kit-sync` to send the generic changes back to vibe-kit (a Next profile, two-person mode, the allow-list, `.mcp.json`, `vercel-deploy`). Don't spend hackathon minutes on the template.

### Claude Pro budget (both people)
- Use `/model sonnet` for building. Keep Opus for planning and for a bug that survives two fixes.
- Don't spawn subagents, keep one feature per chat, and use `/clear` between features.
- The 5-hour usage window that starts around 10:00 resets around 15:00, so the heavy work should go before 12:30 and after the review.

---

## Part 2: Design system, security-print (Ishan, 10:40 to 11:20, pushed before 11:20)
Write `docs/DESIGN.md`, then build `src/components/brand/*`. Khetan uses these and never restyles them.
- **Palette:**
  - paper `#F3EFE6`, paper-2 `#E8E1D2`;
  - ink `#14213D`, ink-2 `#3B4A6B`;
  - **seal-red `#B3261E`**, verified `#1E6B47`, caution `#A86A12`, void `#6B6B6B`;
  - hairline rules in ink at 15%.
- **Shapes:** sharp corners, thin rules, perforation dividers, form-style numbering ("Form M-1 · §2").
- **Fonts** (all through `next/font/google`, so they're self-hosted, fit `font-src 'self'` and work offline):
  - **Bodoni Moda** for display: a Didone with an engraved banknote feel;
  - **IBM Plex Sans** for body, with Plex Sans Condensed for form labels;
  - **IBM Plex Mono** for hashes and IDs;
  - **Noto Serif Kannada** for ಮುದ್ರೆ.
  - Certificate *values* are printed in Plex Sans 600, which is easy for OCR. Avoid Instrument Serif, Fraunces and Inter, which read as the "AI landing page" look.
- **Components:**
  - `Guilloche`: procedural SVG hypotrochoid rosettes and wave bands that draw themselves (stroke-dashoffset).
  - `Microtext`: repeating tiny text along a border.
  - `Stamp`: a rubber-stamp verdict with an SVG feTurbulence ink texture and a "thunk" (scale 1.6→1, rotate −8°, a small shake). On FORGED it also calls `navigator.vibrate`.
  - `PaperCard`: noise texture with a deckled edge.
  - `HashChip`: mono text with copy.
  - `FieldRow`: label | printed | sealed | status. On a mismatch, the printed value is struck through in red and the sealed value is written above it, like a teacher's correction.
  - `UVScan`: during processing, a "UV lamp" beam sweeps the photo.
- **Banned:** indigo or purple gradients, glassmorphism, emoji icons, the generic hero with three feature cards, everything in rounded-2xl, and the default shadcn look.
- **Motion:** use `motion` for the stamp and reveals, with a 200–400 ms ease-out. Respect `prefers-reduced-motion`.

## Part 3: Who builds what
| Area | Owner | Files (owner-only) |
|---|---|---|
| Harness, seal port, trust, templates, contracts | **Ishan** | `src/lib/{seal,trust,templates,contracts}.ts` |
| Design system and landing page `/` | **Ishan** | `src/components/brand/*`, `src/app/page.tsx`, `globals.css`, `docs/DESIGN.md` |
| Quick Check `/v` (truth card) | **Ishan** | `src/app/v/*` |
| **X-Ray** `/xray`, `/api/ocr`, overlay, tesseract fallback, offline PWA | **Ishan** | `src/app/xray/*`, `src/app/api/ocr/*`, `src/lib/xray/*` |
| Issuer `/issue`, `/api/sign`, printable certificate `/c` | **Khetan** | `src/app/{issue,c}/*`, `src/app/api/sign/*` |
| Register (Supabase hash chain, list, verify chain, revoke) | **Khetan** | `src/lib/register.ts`, `src/app/register/*`, `src/app/api/register/*`, `supabase/schema.sql` |
| Mail Seal `/mail`, `/api/mail`, lookalike check | **Khetan** | `src/app/mail/*`, `src/app/api/mail/*`, `src/lib/mail/*` |
| Security headers, rate limiting, batch issuing of judges' certificates | **Khetan** | `next.config.ts` (headers only), `src/proxy.ts` (Next 16's new name for middleware) |
| Pitch, deck, printing, forgery kit, `.eml` samples, judges' names, backup video | **C** | — |

## Part 4: Timeline (to be adjusted once C confirms the final pitch time)
| Time | Ishan | Khetan | C |
|---|---|---|---|
| 09:55–10:40 | Part 1: repo, harness, seal port with vectors passing, contracts, Vercel | **No repo yet.** Supabase `register` table plus an `append_entry` SQL function that locks the chain head. **Mail spike:** run 2–3 real Gmail `.eml` files through `dkimVerify` with real DNS (copy of `reference/dkim-test.mjs`) | Confirm the final pitch time. **OCR spike, no code:** print a mock certificate with mc-v1 fields and the sample QR, photograph it, and test the Gemini JSON prompt in AI Studio |
| 10:40–11:20 | Part 2: design system v0, pushed | Clone the repo, write CLAUDE.local.md, build `/issue` and `/api/sign` (passcode → 401, validation, `issueSeal`, register append) | Export `.eml` files with PDF attachments. Ask the college office "how do you check a certificate today?" |
| 11:20–12:45 | `/xray` core: capture → downscale (EXIF-aware) → jsQR (multi-scale retries) → `verifySeal` → `/api/ocr` (Gemini, labels only, key rotation) → `compareField` → `verdict` → results. Then the `/v` truth card | `/c#seal` A4 print page with brand components (guilloche frame only *outside* the value area, values ≥14 pt in sans, QR ≥4.5 cm). `/register` list. Seed 6 demo certificates | Print certificates as soon as `/c` works. Build the forgery kit: pen, Paint edit, a genuine QR taped onto a forged page |
| 12:45–13:15 | Lunch, plus the first full end-to-end run on two phones | Lunch | Draft the review script |
| 13:15–14:15 | **Overlay, with the QR as the ruler** (Part 9): homography from jsQR's 4 corners plus the mm layout in templates.ts. Red box with the sealed value floating above it, UVScan sweep revealing boxes as it passes, Stamp thunk, Web Audio thunk, `navigator.vibrate` (Android only) | **Mail Seal:** dropzone, `/api/mail` (Node runtime), DKIM, From alignment, free-mailbox and lookalike checks, attachment SHA-256 and PDF preview | Deck v1 |
| 14:15–14:40 | Landing page polish. Phone tests on prod (Android and iPhone) | Revoke, security headers, rate limits on `/api/*`, phone tests | Rehearse the review demo twice |
| **14:40** | **Freeze for review:** tag `review-1` and record a backup video | | |
| **15:00** | **Review 1:** run the script below | | Collect the judges' names |
| 15:15 → final −45 min | tesseract.js fallback, offline PWA with an airplane-mode test, Kannada verdict line, `/demo` presenter screen, judges' feedback | Batch-issue "Certificate of Judging" for each judge, a "Verify chain" animation on `/register`, Mail polish | Final deck. Print the judges' certificates |
| final −45 min | **Feature freeze.** Backup video, then rehearse 3 times | Fix blockers only | Owns the deck |

**Cut order if late** (from the brief, unchanged): revocation → Kannada → lookalike check → offline → overlay → Mail Seal. **Never cut:** issue → print → photo → red row.

## Part 5: Review-1 script (90 s)
1. "Last November a Bengaluru engineer forged an Aadhaar card with one prompt. Looking at a document is over."
2. A judge scans the printed certificate with their **own phone camera**, and `/v` shows the sealed truth card.
3. Hand the judge a pen and ask them to change SGPA 7.20 to 9.20.
4. X-Ray: a UV sweep, a **FORGED** stamp, and a red box on the SGPA with "sealed 7.20" floating above it.
5. Drop the tampered `.eml`: "Attachment changed after sending."
6. "AI reads. Math decides."

## Part 6: Verification
- `npm test`: the vectors pass in `seal.test.ts`, and the gate is green before every push.
- Brief §6 acceptance tests 1–9 on the **prod URL** with real Android and iPhone phones:
  - pen forgery → red;
  - a QR taped onto another page → FORGED;
  - a QR signed with a different key → NOT SEALED;
  - a blurry photo → CAN'T TELL;
  - airplane mode (after the review);
  - a genuine or tampered `.eml`;
  - `/api/sign` with no passcode → 401;
  - grep `.next/static` for the secret.
- `seal-auditor` passes before tagging `review-1`. `verify-ui` screenshots are taken at 390 px and 1440 px.

## Part 7: Architecture as an image
- Right now the architecture is the text diagrams in sections A–I above. In this session I'll also draw it as **`docs/architecture.svg`**, hand-drawn in the security-print style (paper, ink-blue, seal-red, trust boundaries as dashed perforation lines). It scales and renders on GitHub.
- A Playwright screenshot gives **`docs/architecture.png`** at 2400 px wide for C's deck.
- Two diagrams: (1) system and trust boundaries (section B), (2) the X-Ray pipeline (section D).
- Done while npm installs run in Part 1, so it costs no extra time on the clock.

## Part 10: Effort level for each build part
Use `/effort` (or the model picker) before each slice. **Medium is the default.** Raise it only where a mistake is expensive or the work needs taste or maths. Higher effort uses Pro quota faster.

| Effort | Ishan | Khetan |
|---|---|---|
| **low** | commits, `/sync`, docs, handoff notes, copy changes | commits, `/sync`, seeding demo data, docs |
| **medium** (default) | repo scaffold and harness (Part 1, skill-driven), `/v` truth card, landing page *wiring*, PWA manifest | `/issue` + `/api/sign`, `/register` list, revoke, security headers and rate limits (copied from pakka), judges' batch certificates, Mail Seal UI |
| **high** | `seal.ts` port + vectors test (byte-exact crypto), **design system** (taste), **X-Ray pipeline** (jsQR retries, OCR route, compare), **homography overlay** (maths), tesseract offline setup | **`/c` printable certificate** (mm-exact layout, print CSS, looks), **Supabase schema** (locking, append-only trigger), **`/api/mail` DKIM decision logic** (real emails are messy) |
| **xhigh** | only for a bug that survived 2 fixes (e.g. QR not decoding on iPhone photos, overlay offset) | only for a bug that survived 2 fixes (e.g. DKIM failing on a genuine Gmail `.eml`) |

Model: **Sonnet at medium/high** for building. Switch to **Opus** only for the high-effort design system, the homography and xhigh debugging.

## Part 11: Khetan's start kit (send him this section on WhatsApp)
**Step 0, right now (10 min, no Claude needed):**
1. `node -v` must print **22 or higher** (install Node 22 LTS if not). Check `git --version` and `gh auth login`. Claude Code should be installed and logged in with his Pro account.
2. Send Ishan your **GitHub username** and accept the collaborator invite when it arrives.
3. **Supabase:** create a project named `pinocchio`, region **Mumbai (ap-south-1)**. Copy the Project URL and the **service_role** key into a private note, never into chat with others.
4. **Gmail:** open 2–3 emails *from companies* with a PDF attachment (an offer or internship letter, an invoice, a ticket), then ⋮ → **Download message**. That gives `.eml` files. Also forward one to yourself from a personal Gmail account (the "signed by gmail.com" case).
5. Ishan sends the `mudre-kit` folder (zip on WhatsApp). Unzip it to `C:\05.12.2026\khetan-spike`, with an **uppercase C:**.

**Step 1, spike before the repo exists (10:20–10:50).** Open Claude Code in `C:\05.12.2026\khetan-spike`, then run `/model sonnet` and set effort **high**:
> Read reference/dkim-test.mjs and PLAN-MODE-BRIEF.md section 8 (mailauth gotchas: import from the package root; a tampered body gives "neutral" + "body hash did not verify"). In this folder run `npm i mailauth@8 mailparser@3`, then write `spike-mail.mjs` that takes .eml paths as arguments and, using REAL DNS (no custom resolver), prints for each file: every DKIM signature's result, signingDomain, selector, comment; the From address domain; and the attachment filenames and sizes. Run it on the .eml files in ./eml/. Then make a copy of one file where you change one character inside the base64 attachment, run it again, and confirm the result is no longer "pass". Report a table. Don't build any UI.

Then, at effort **high**:
> Write supabase/schema.sql for an append-only, hash-chained register, following this spec: [paste section F of docs/ARCHITECTURE.md]. Include: RLS on with no policies; revoke all from anon and authenticated; a plpgsql function append_entry(seal_id, payload_hash, kid, issued_at) that locks the current head row (FOR UPDATE), computes entry_hash = sha256('PINOCCHIO-REG1' || prev_hash || seal_id || payload_hash || issued_at) with genesis prev_hash = 64 zeros, and inserts; a trigger that blocks UPDATE except setting revoked_at/revoke_reason once, and blocks DELETE. Explain how to run it in the Supabase SQL editor.

Run the SQL in Supabase → SQL Editor. Keep `spike-mail.mjs`: its logic moves into the app in the Mail Seal slice.

**Step 2, join the repo (about 10:50, when Ishan says "pushed"):**
```powershell
cd C:\05.12.2026
gh repo clone IshanRaj-wins/pinocchio
cd C:\05.12.2026\pinocchio
npm ci
git config user.name "khetan"
```
- Create `.env.local` by pasting the values Ishan sends privately. Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from Step 0.
- Create `CLAUDE.local.md` with:
  > I am Khetan. My lane is B: issuing (/issue, /api/sign, /c), the register (/register, /api/register, supabase/), Mail Seal (/mail, /api/mail, src/lib/mail/), and hardening (headers, src/proxy.ts). I only take phases tagged [khetan]. I never edit src/lib/seal.ts, trust.ts, templates.ts, contracts.ts, src/components/brand/* or package.json. If I need a change there, I write it in docs/agent/handoff/khetan.md under "Requests for Ishan" and tell Ishan.
- Copy `supabase/schema.sql` and `spike-mail.mjs` from the spike folder into the repo (`supabase/`, `scripts/`).
- Open Claude Code in `C:\05.12.2026\pinocchio`, then `/model sonnet`.

**Step 3, slice prompts (run `/clear` between slices, and `/sync` after each one):**

| # | Effort | Prompt |
|---|---|---|
| K1 | medium | "/resume. Read CLAUDE.md, CLAUDE.local.md, docs/ARCHITECTURE.md (sections B, C, G), docs/LANES.md and docs/DESIGN.md. Build **/issue** (passcode field + mc-v1 fields from src/lib/templates.ts, using src/components/brand and ui only) and **POST /api/sign** per contracts.ts: zod-validate, 401 without the right PINOCCHIO_ISSUER_PASSCODE, build the payload (v, kid, iss, typ, tpl, id = BMSCE-2026-<6-digit seq>, iat = today), issueSeal with the env secret, call append_entry in Supabase, return {id, seal, url}. Store issued seals in localStorage for a 'recently issued' list. Add a vitest for the route handler with a fake DB. Then /sync." |
| K2 | **high** | "Build **/c** — the printable A4 certificate rendered from location.hash (the seal); decode the payload client-side (no server call). Use print CSS with @page A4 and margin 0. Position the QR and every field's value box **absolutely in mm from the layout in src/lib/templates.ts** (this is critical: X-Ray maps boxes from the QR corners). Values in IBM Plex Sans 600 ≥ 14pt, no art behind values; Guilloche frame + Seal emblem (seeded by the seal id) + Microtext border only outside the values area; QR ≥ 45 mm with a quiet zone; under it 'Verify only at <domain>/xray'. A 'Print' button. Then /sync." |
| K3 | medium | "Build **GET /api/register** (the whole snapshot, per contracts.ts) and the **/register** page: a table of entries with HashChip, chain links drawn between rows, and a 'Verify chain' button that recomputes every entry_hash on device with WebCrypto and marks each link ✓. Write scripts/seed-demo.mjs that issues 6 demo certificates (one is Ananya Rao, SGPA 7.20) through /api/sign and prints their /c URLs. Then /sync." |
| K4 | **high** | "Build **Mail Seal**: move the spike logic into src/lib/mail/verify.ts (Node runtime) plus lookalike.ts (Levenshtein ≤ 2 against a brand list: infosys, tcs, wipro, accenture, google, microsoft, amazon, flipkart, deloitte, cognizant, hcl, capgemini, ibm, oracle, zoho; also brand + extra words like infosys-careers.co; and a free-mailbox list). POST /api/mail takes a raw .eml (≤ 4 MB) and returns the contract shape, using the decision table in docs/ARCHITECTURE.md section E. /mail page: DropZone, the signing domain shown HUGE, a verdict Stamp, the attachment list with sha256 and a PDF preview (blob URL). Add tests using reference/dkim-test.mjs's fake resolver for pass and tampered cases. Then /sync." |
| K5 | medium | "Add **POST /api/register/revoke** (passcode) and a revoke button on /register. Add security headers in next.config.ts (copy pakka-saboot's CSP; keep connect-src 'self'; allow blob: workers and 'wasm-unsafe-eval'), and per-IP rate limits in src/proxy.ts for /api/* (copy pakka-saboot's lib/server/limits.ts pattern). Check that /api/sign without a passcode gives 401 on prod. Then /sync." |
| K6 (after review) | medium | "Batch-issue a 'Certificate of Judging' for each judge name in docs/judges.txt (template cj-v1 if Ishan added it, else mc-v1 fields reused) and print them." |

**Rules for Khetan's Claude:**
- Pull before starting a slice: `git pull --rebase origin main`.
- Never force-push.
- If a brand component is missing something, don't restyle it locally; request it from Ishan.
- Test on the Vercel prod URL from a phone, not localhost.

## Part 12: Ishan's slice prompts (this session continues Part 1 straight after approval)
| # | Effort | What |
|---|---|---|
| I1 | medium (seal port: high) | Part 1: scaffold, harness fixes, deps, **seal.ts + vectors**, trust/templates/contracts, Vercel, architecture SVG/PNG, KHETAN-START.md |
| I2 | **high** (Opus) | Part 2: design system + landing `/` |
| I3 | **high** | X-Ray core + `/api/ocr` + `/v` truth card |
| I4 | **high** (Opus) | Overlay: homography, UV sweep, stamp, nose line, sound, haptics |
| I5 | medium | Phone tests, landing polish, freeze for review, backup video |
| I6 (after review) | high | tesseract offline + PWA, `/demo` presenter, Kannada line |

## Part 8: What to borrow from pakka-saboot
Copy these at setup (Ishan, step 2b, about 10 min). Use `gh api -H "Accept: application/vnd.github.raw" repos/IshanRaj-wins/pakka-saboot/contents/<path>`. pakka-saboot uses the same stack: Next 16.4, React 19, Tailwind v4 `@theme inline`, zod 4, vitest, Supabase.

| From pakka-saboot | To pinocchio | Use |
|---|---|---|
| `components/seal/{Seal.tsx,geometry.ts}` | `src/components/brand/` | **The guilloche emblem** (seed-based band, rosette, edge text, engrave and press animation). Seed it with the seal ID, so every certificate gets its own emblem. Restyle it from teal to ink and seal-red. |
| `components/proof/QrCode.tsx` | `src/components/brand/QrCode.tsx` | QR drawn as one SVG path, sharp in print |
| `components/proof/HashText.tsx`, `components/ui/useCopy.ts` | `brand/HashChip` | Hashes shown in groups of 4, with copy |
| `components/verify/DropZone.tsx` | `src/components/ui/` | `.eml` upload (Khetan) and photo upload (Ishan) |
| `components/verify/VerdictBanner.tsx` + the `.stamp-in`/`.rise`/`seal-press` keyframes | the brand `Stamp` | Verdict banner with pattern and colour, never colour alone |
| `components/verify/FrameInspector.tsx` | `src/lib/xray/` reference | Red corner brackets over regions of a photo, the basis for the overlay |
| `components/ui/{Button,Chip,Sheet,Toaster}.tsx` | `src/components/ui/` | Accessible primitives, restyled |
| `lib/core/bytes.ts` | `src/lib/bytes.ts` | hex, sha256 (WebCrypto), constant-time equality |
| `lib/core/chain.ts` (pattern) | `src/lib/register.ts` | Register chain: `entry = sha256("PINOCCHIO-REG1" ‖ prev ‖ seal_id ‖ payload_hash ‖ issued_at)` with a genesis value, and a client-side `recomputeChain()` behind a "Verify chain" button |
| `supabase/schema.sql` (RLS locked down, `revoke all from anon`, a `FOR UPDATE` trigger) | `supabase/schema.sql` | Append-only register, plus a rule that only allows revoking |
| `lib/server/{env,limits,respond,db}.ts` + the one-line `route.ts` → `handleX(req, deps)` pattern | `src/lib/server/` | zod-checked env, IP rate limiter with salted hashes, `{error,message}` responses, size-capped JSON, Supabase service client |
| `next.config.ts` security headers + `vercel.json` `{"regions":["bom1"]}` | same | CSP etc. Add Gemini only as a server call (`connect-src 'self'` stays). Allow `blob:` workers and `'wasm-unsafe-eval'` for tesseract. |
| `scripts/make-server-key.mjs` | `scripts/make-issuer-key.mjs` | Swap in Ed25519: writes `.env.local`, prints only the key ID |
| `lib/client/{recorder.ts (camera constraints + cameraError), api.ts (fetchJson timeouts/429), debug.ts}` + `DebugPanel` | `src/lib/client/` | Live viewfinder (stretch). `?debug=1` on-phone log, for jsQR and OCR debugging |
| `.claude/agents/crypto-auditor.md`, `.claude/skills/{verify-before-use,debug-on-phone,judge-ready,nextjs-app-conventions}` | `.claude/` | Adapt the text to Pinocchio. **Do not copy pakka's guard.mjs banned-words list:** it blocks "genuine" and "certificate". |
| `docs/WEAKNESS-FIXES.md`, the `judge-ready` Q&A | C's deck prep | Template for the "what we stop / what we don't" slide |

**Not in pakka-saboot** (build fresh): jsQR, OCR/Gemini/tesseract, mailauth, Ed25519.

**Lessons from pakka-saboot that apply today:**
- **vitest breaks on Windows when the drive letter is lowercase (`c:\`).** Open the terminal and VS Code at `C:\05.12.2026\pinocchio`, with an uppercase drive letter.
- If the Vercel project is imported before `package.json` exists, the preset becomes "Other" and the site returns 404. Import it after the first push, and set Framework = Next.js.
- Hobby deploys are blocked by commit author, so make the repo public or add Khetan's email. Turn off Deployment Protection so judges' phones can open the site.
- A free Supabase project pauses when idle, so open its dashboard before each review.
- Wording: sending the photo to Gemini breaks a "nothing leaves the phone" claim. Show "Seal checked on this phone. Photo sent only to read the text." Keep it exact.

## Part 9: Research results (checked 5 Dec 2026), plus what to check at build time
**Versions and environment:**
- Next.js **16.5.0**. Route `params` are async, **`middleware.ts` is now `proxy.ts`**, and Turbopack is the default.
- `@google/genai` **3.7.0**, which **needs Node 22+**. Check `node -v` on both laptops and set `"engines": {"node": ">=22"}`.
- tesseract.js **7.0.0**, `motion` **15** (import from `motion/react`), mailauth **8.2.0**.
- PWA: **`@serwist/turbopack`**.
- **Vercel request bodies are capped at 4.5 MB.** Resize photos in the browser to about 1600 px JPEG (quality 0.85) before `/api/ocr`.

**OCR model:**
- Use **`GEMINI_MODEL=gemini-3.5-flash-lite`**, which is free. Fall back to `gemini-3.8-flash`. `gemini-2.5-flash` shut down on 1 Dec.
- Daily limits are shown only per project in AI Studio. Check them, and use the 3-key rotation.
- Use structured JSON output with a zod schema (`z.toJSONSchema`) and `thinking_level: "minimal"`.
- Interactions API: `ai.interactions.create`. `generateContent` is legacy but still works. Read the installed types first.

**tesseract v7 fallback:**
- Call `recognize(img, {}, { blocks: true })`, then walk blocks → paragraphs → lines → words. Each word has `text`, `confidence` and `bbox`.
- Self-host `worker.min.js`, **all six** core `*.wasm.js` builds (`corePath` is a folder) and `eng.traineddata.gz` under `/public/ocr/`.

**mailauth:** import from the package root, as tested in brief §8. The research quoted the README path, which the brief says doesn't exist in the published package. A tampered body returns `neutral` + "body hash did not verify".

**The overlay uses the QR as a ruler (changes Part 4's overlay slice):**
- Gemini's boxes are unreliable: Roboflow found loose boxes and broken JSON. Instead, jsQR returns the QR's **4 corner points**.
- `src/lib/templates.ts` holds the mc-v1 **layout in mm relative to the QR**: one value box per field.
- A homography from the 4 corners (the `perspective-transform` npm package, or about 30 lines to solve it yourself) maps each field's box onto the photo, so boxes land on the paper even when it's tilted. This also works offline with tesseract.
- Pitch line: *"The seal is also the ruler."*
- **What this needs from Khetan's `/c` page:**
  - Position the QR and the value boxes absolutely in **mm**, read from `templates.ts`.
  - Put the QR **next to the fields block**, not in a far corner, to keep extrapolation error small.
  - Print at **100% / Actual size** with no margins. Check this on the first printout.
- Gemini/tesseract boxes are only a secondary signal, used when the homography fails.

**Optional, only if Gemini quota runs out before the final:** Groq `qwen/qwen3.8-27b` vision (free status UNVERIFIED).

**If Khetan's commits don't trigger a Vercel deploy** (Hobby author rule): Ishan runs `git pull && npx vercel --prod`.
