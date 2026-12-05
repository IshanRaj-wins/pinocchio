# Progress

Newest first. One entry per session or phase: what changed, what was verified, what was not. The SessionStart hook prints the top entry; the Stop hook blocks a turn that changed code without touching this file.

Entry format:

```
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
