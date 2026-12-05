# Handoff: Khetan (lane B)
_Updated: 2026-12-05 12:10_

## State
- K1 (/issue, /api/sign) works: the register holds BMSCE-2026-000001 and -000002. P10 stays unticked until it is confirmed which was signed on prod.
- K2 (/c) built; not printed on paper, not photographed, not opened on prod with a real seal. P11 unticked.
- K3 done (P12 ticked): register page and API on prod; demo seed run, entries -000003 to -000008, chain of 8 verifies.
- `scripts/spike-mail.mjs`: run only on an unsigned sample; real `.eml` files not tested yet.
- Fresh clone: run `npx next typegen` once, or typecheck fails on `LayoutProps`.

## Next
1. Keep the six /c URLs from the seed run in a local file (not committed). Re-seeding adds six new rows.
2. On prod: print one /c page on A4 at 100%, check the QR is 48 mm wide with a ruler, photograph it.
3. K4 (P13) Mail Seal, effort high. Upload: `<DropZone accept=".eml" title="…" />`.

## Requests for Ishan
- URGENT, X-Ray QR (src/lib/xray/qr.ts, capture.ts): a sharp 3000x4000 phone photo of -000003 on a laptop screen decodes nowhere as a whole page (jsQR at 800..4000 px long side, with blur or median at 1600/2400: no hit). Cropped to the QR it decodes: crop resized to 700 px + blur, or 400 px + light blur. An automatic search also finds it: rank square windows (0.3/0.38/0.48 of the short side) by edge count, take the top 3, resize each to 400/500/600/750, try raw, 3x3 box blur once, twice. 1 hit in 108 tries (try 48, ~8 s in node), so it is fragile. Map the corners back by the crop offset for the homography. Run: node docs/agent/handoff/khetan-qr-spike.cjs <photo> (photo: ask Khetan for xray1.jpg). Paper not tested.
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
