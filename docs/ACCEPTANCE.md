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
- [ ] (draft with /task P3)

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
- [ ] (draft with /task P12)

## P13: Mail Seal [khetan]
- [ ] (draft with /task P13)

## P14: Revoke, security headers, rate limits [khetan]
- [ ] (draft with /task P14)

## P15: Judges' certificates [khetan]
- [ ] (draft with /task P15)
