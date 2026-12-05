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
- [ ] (draft with /task P4)

## P5: Review freeze, phone tests, backup video [ishan]
- [ ] (draft with /task P5)

## P6: Offline OCR and PWA, demo screen, Kannada line [ishan]
- [ ] (draft with /task P6)

## P10: Issuer console and api/sign [khetan]
- [ ] (draft with /task P10)

## P11: Printable certificate page [khetan]
- [ ] (draft with /task P11)

## P12: Register snapshot, register page, demo seed [khetan]
- [x] Given GET /api/register, then the whole snapshot comes back per contracts.ts with cache-control no-store; the handler takes no request, so there is no per-ID lookup; a database failure gives a generic 500.
- [x] Given /register, when "Verify chain" is pressed, then every entry hash and link is recomputed on the device with no further request; an edited row is named; loading, empty and error states exist; 390 px has no horizontal overflow.
- [x] Given scripts/seed-demo.mjs against a stub issuer, then it sends six valid certificates (one Ananya Rao, SGPA 7.20), prints their /c URLs, never prints the passcode, and stops at the first refusal.
- [x] Given the PROD URL, when the seed has run, then /register lists the six entries and "Verify chain" passes there.

## P13: Mail Seal [khetan]
- [ ] (draft with /task P13)

## P14: Revoke, security headers, rate limits [khetan]
- [ ] (draft with /task P14)

## P15: Judges' certificates [khetan]
- [ ] (draft with /task P15)
