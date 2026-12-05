# Handoff: Khetan (lane B)
_Updated: 2026-12-05 12:00_

## State
- K1 (/issue, /api/sign) pushed. Khetan reports a real sign was done, but the listed status came as unfilled text ("[Listed / Not listed]" local, "[Listed / Not listed / not tried]" prod). Confirm both, then tick P10 only if both show Listed.
- K2 built: `/c#<seal>` printable A4 (src/app/c/*), linked from /issue. Checked in a local browser with TEST-key seals only (see PROGRESS). Not printed on paper, not photographed, not opened on prod with a real seal, so P11 is unticked.
- `scripts/spike-mail.mjs`: run only on an unsigned sample; real `.eml` files not tested yet.
- Fresh clone: run `npx next typegen` once, or typecheck fails on `LayoutProps`.

## Next
1. On prod: issue, "Print certificate", print on A4 at 100%, check QR is 48 mm wide with a ruler, photograph it.
2. K3 (P12): GET /api/register, /register with Verify chain, scripts/seed-demo.mjs (docs/KHETAN-START.md).
- K4 /mail upload: `<DropZone accept=".eml" title="…" />`.

## Requests for Ishan
- X-Ray: the certificate QR is 85-89 modules in 48 mm. In clean renders jsQR decoded at 1600 px long side and up, and failed 2 of 3 at about 1123 px.
- `/c` caption sends people to `/xray`, while the QR itself opens `/v`. Keep /xray live before certificates are handed out.
- Long names/programmes print on two lines inside the same value box.

## Watch out for
- Run `npm test` from PowerShell at `C:\05.12.2026\pinocchio` (lowercase drive breaks vitest).
- `git pull --rebase origin main` before every push. Never force-push.
- Test on the Vercel URL from a phone, not localhost (the camera needs HTTPS).
- Free Supabase projects pause when idle. Open the dashboard before each review.
