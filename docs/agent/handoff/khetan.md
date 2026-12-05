# Handoff: Khetan (lane B)
_Updated: 2026-12-05 12:10_

## State
- K1 (/issue, /api/sign) works: the register holds BMSCE-2026-000001 and -000002. P10 stays unticked until it is confirmed which was signed on prod.
- K2 (/c) works on paper: printed from /c, read by prod /xray. P11 unticked until the QR width is measured and acceptance lines are written.
- K3 done (P12 ticked): register page and API on prod; demo seed run, entries -000003 to -000008, chain of 8 verifies.
- `scripts/spike-mail.mjs`: run only on an unsigned sample; real `.eml` files not tested yet.
- Fresh clone: run `npx next typegen` once, or typecheck fails on `LayoutProps`.

## Next
1. Keep the six /c URLs from the seed run in a local file (not committed). Re-seeding adds six new rows.
2. Paper test passed (clean GENUINE, pen 9.20 FORGED); photos in C:/05.12.2026/photos/. Still to measure: QR width 48 mm. Keep both printed sheets for the demo.
3. K4 (P13) Mail Seal, effort high. Upload: `<DropZone accept=".eml" title="…" />`.

## Requests for Ishan
- X-Ray QR fix done in your files (you asked Khetan to take it): new src/lib/xray/qr-search.ts; capture.ts now exports findQrInPhoto (BarcodeDetector, then jsQR whole at 1600/1200, then enhanced crops of a 3000 px frame); one line in XRay.tsx; QR_SIZES no longer has 2400. The BarcodeDetector path has not run on a real phone: check the overlay boxes there.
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
