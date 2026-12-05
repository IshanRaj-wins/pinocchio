# Handoff: Ishan (lane A)
_Updated: 2026-12-05 12:25_

## State
- P1, P2 done.
- P3 mostly built and pushed (1685b65 + docs/QR-size commit): server/gemini.ts, /api/ocr, src/lib/xray/{capture,qr,ocr-client,run}.ts, /v truth card, /xray (stamp + per-field FieldRow table + "what was sent where" footer), brand/SiteHeader.
- /api/ocr verified on PROD with Gemini (8/8 fields, 8 s). Acceptance P3 lines 2, 3, 5 ticked.

## Next: finish P3 [ishan] (slice I3)
1. Get a seal from the REAL issuer key: issue one at https://pinocchio-seal.vercel.app/issue (passcode), open /c#<seal>, print or screenshot it.
2. Check /v#<seal> valid view at 390 and 1440 px (acceptance line 1).
3. /xray with a photo/screenshot of that /c page: expect GENUINE; then edit SGPA in the image (or a screenshot with a changed value) and expect FORGED with the SGPA row first (line 4). Then tick line 6 and P3 in TASKS.md.
4. Then P4: overlay. run.ts already returns qr.corners in original-photo px; templates.ts has the mm boxes.

## Watch out for
- src/lib/seal.ts is locked. MUDRE1: and M1. stay.
- Gemini's confidence is always 1.0: not calibrated. Don't build features on it.
- jsQR: Khetan saw failures at ~1120 px long side on a rendered /c page; QR_SIZES is now 1600/2400/1200.
- .env.local has no Gemini keys, so local /api/ocr answers {fallback, disabled}. Test reading on prod.
- Playwright MCP may only write under the repo (.playwright-mcp/ is gitignored) and can't open file: URLs.
- Seal red only for FORGED, the stamp and the nose line.

## Requests
- (none)
