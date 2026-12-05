# Handoff: Khetan (lane B)
_Updated: 2026-12-05 13:45_

## State
- K1 (/issue, /api/sign) works: the register holds BMSCE-2026-000001 and -000002. P10 stays unticked until it is confirmed which was signed on prod.
- K2 (/c) works on paper: printed from /c, read by prod /xray. P11 unticked until the QR width is measured and acceptance lines are written.
- K3 done (P12 ticked).
- K4 (/mail, /api/mail, src/lib/mail/) built and tested with a fake resolver; real DNS tried locally for "no key" and "changed". P13 unticked: no genuine company email has been through it.
- Fresh clone: run `npx next typegen` once, or typecheck fails on `LayoutProps`.

- Review 1 demo: /mail has four sample buttons (public/mail-demo/). Keys for their .example domains are built in; say so when showing them.

## Next
1. Download 2-3 real company emails with a PDF (Gmail: open, ⋮ → Download message), drop them on PROD /mail. Then copy one, change one character inside the base64 PDF block, drop again: expect "changed". Keep the files out of the repo.
2. K5 (P14): revoke route + button, rate limits in src/proxy.ts. next.config.ts already has security headers incl. frame-src blob: (Ishan's file): check them, don't rewrite.
3. Measure the QR width (48 mm) on a printed sheet. Keep both printed sheets for the demo.
4. Keep the six /c URLs from the seed run in a local file (not committed). Re-seeding adds six new rows.

## Requests for Ishan
- Stamp: please add an optional `word` prop. Mail Seal uses GENUINE / FORGED / NOT SEALED / CAN'T TELL with its own sub line; UNCHANGED / CHANGED / LOOKALIKE would read better.
- Link /mail and /register from the landing page.
- X-Ray QR fix done in your files (you asked Khetan to take it): src/lib/xray/qr-search.ts. The BarcodeDetector path has not run on a real phone: check the overlay boxes there.
- X-Ray register status: `GET /api/register` returns the whole snapshot; `verifyChain(snapshot)` is in src/lib/register.ts (browser safe). Match on seal_id AND payload_hash = sha256(canonicalize(payload)).
- X-Ray: the certificate QR is 85-89 modules in 48 mm; jsQR failed 2 of 3 clean renders at about 1123 px long side.
- `/c` caption sends people to `/xray`, while the QR itself opens `/v`. Keep /xray live before certificates are handed out.

## Watch out for
- The register is append-only: every sign, including seeds and local tests (same database), stays forever.
- Run `npm test` from PowerShell at `C:\05.12.2026\pinocchio` (lowercase drive breaks vitest).
- Only one `next dev` per folder: if :3000 is already running, use it.
- `git pull --rebase origin main` before every push. Never force-push.
- Free Supabase projects pause when idle. Open the dashboard before each review.
