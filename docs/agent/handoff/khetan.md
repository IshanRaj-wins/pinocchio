# Handoff: Khetan (lane B)
_Updated: 2026-12-05 15:40_

## State
- P12 ticked. P14 built (revoke route + /register form, per-IP limits, headers checked on prod); one real revocation on prod left.
- P13: sample emails work; no real company email and no phone yet.
- P10: unticked until it is confirmed which register entry was signed on prod, and acceptance lines are written. P11: needs the QR width measured on paper and acceptance lines.
- P15 not started: needs the judges' names.
- /api/mail twice stopped answering for a few minutes after a deploy. A later probe saw all routes, the home page too, fail together from the venue network, so suspect the network first (not confirmed: try mobile data). The page retries once after 35 s.

## Next
1. 2-3 real company emails with a PDF on PROD /mail; change one character in the base64 PDF block: expect "changed". Keep them out of the repo.
2. Revoke one test certificate on PROD (permanent). Then tick P14.
3. Phone check of /mail. Measure the printed QR (48 mm).
4. P15 when the names arrive.

## Requests for Ishan
- /api/mail hang after deploys: please read the Vercel runtime logs (your account). From this push the route logs "received" and "body-read"; a hung request with no "received" never reached the function.
- Revoked certificates: X-Ray and /v do not look at the register, so a revoked one can still read GENUINE there. /register shows it.
- CI: .github/workflows/ci.yml now runs `next typegen` and Node 22.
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
