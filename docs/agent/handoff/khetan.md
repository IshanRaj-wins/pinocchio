# Handoff: Khetan (lane B)
_Updated: 2026-12-05 12:10_

## State
- K1 (/issue, /api/sign) works: the register holds BMSCE-2026-000001 and -000002. P10 stays unticked until it is confirmed which was signed on prod.
- K2 (/c) built; not printed on paper, not photographed, not opened on prod with a real seal. P11 unticked.
- K3: GET /api/register, /register with Verify chain, scripts/seed-demo.mjs. Page and API checked on prod (2 entries, chain holds). The seed has NOT been run. P12 unticked until the prod line in ACCEPTANCE.md passes.
- `scripts/spike-mail.mjs`: run only on an unsigned sample; real `.eml` files not tested yet.
- Fresh clone: run `npx next typegen` once, or typecheck fails on `LayoutProps`.

## Next
1. After seeding, open https://pinocchio-seal.vercel.app/register, press Verify chain, then tick P12.
2. Seed once (adds 6 permanent register rows; save the printed /c URLs):
   `node --env-file=.env.local scripts/seed-demo.mjs https://pinocchio-seal.vercel.app`
3. On prod: print one /c page on A4 at 100%, check the QR is 48 mm wide with a ruler, photograph it.
4. K4 (P13) Mail Seal, effort high. Upload: `<DropZone accept=".eml" title="…" />`.

## Requests for Ishan
- Link /register from the landing page.
- X-Ray register status: `GET /api/register` returns the whole snapshot; `verifyChain(snapshot)` is in src/lib/register.ts (browser safe). Match on seal_id AND payload_hash = sha256(canonicalize(payload)). Ask if you want a `registerStatus()` helper there.
- X-Ray: the certificate QR is 85-89 modules in 48 mm. In clean renders jsQR decoded at 1600 px long side and up, and failed 2 of 3 at about 1123 px.
- `/c` caption sends people to `/xray`, while the QR itself opens `/v`. Keep /xray live before certificates are handed out.
- Long names/programmes print on two lines inside the same value box.

## Watch out for
- The register is append-only: every sign, including seeds and local tests (same database), stays forever.
- Run `npm test` from PowerShell at `C:\05.12.2026\pinocchio` (lowercase drive breaks vitest).
- `git pull --rebase origin main` before every push. Never force-push.
- Test on the Vercel URL from a phone, not localhost (the camera needs HTTPS).
- Free Supabase projects pause when idle. Open the dashboard before each review.
