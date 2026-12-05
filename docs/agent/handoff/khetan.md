# Handoff: Khetan (lane B)
_Updated: 2026-12-05 15:55_

## State
- P10, P11, P12 ticked. P14: only one real revocation on prod is open.
- P13: on prod, a real Skyscanner mail (no PDF) reads unchanged, a Gmail-sent one wrong-signer, a bmsce.ac.in one can't tell (expired). Still needed: a company mail WITH a PDF, its forged copy (scripts/tamper-mail.mjs), a phone.
- P15: scripts/issue-judges.mjs ready (dry run unless --issue); needs the names. Not run against prod.
- /api/mail twice stopped answering for a few minutes after a deploy; a later probe saw all routes fail together from the venue network (cause not confirmed). The page retries once after 35 s.

## Next
1. Real company email with a PDF on PROD /mail, then its tampered copy: "unchanged", then "changed". Keep both out of the repo.
2. Revoke one test certificate on PROD (permanent); tick P14.
3. Phone check of /mail.
4. P15: judges.txt (outside the repo), dry run, then --issue; print each /c page.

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
