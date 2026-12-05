# Handoff: Ishan (lane A)
_Updated: 2026-12-05 14:20_

## State
- P1, P2, P3 done. P3 verified on prod with real seal BMSCE-2026-000002 (/v valid; /xray GENUINE 8/8 and FORGED SGPA 9.99 vs 9.90).
- Test images (gitignored): .playwright-mcp/cert-genuine.png, cert-forged.png. Seal URL: decode the QR in cert-genuine.png.

## Now: P4 nearly done (see ACCEPTANCE P4)
- Ticked locally: reduced motion, no-boxes fallback. Landing footer links /register.
- Khetan fixed the QR miss on screen photos (src/lib/xray/qr-search.ts, BarcodeDetector first). Not run on a real phone.
- Left for P4: prod check with real Gemini (genuine + forged images, after the push deploys); real tilted/rotated phone photos, thunk and vibration need a phone (do them in P5 with Khetan's phone).

## Next: P5 review freeze [ishan] (Sonnet, medium)

## Watch out for
- src/lib/seal.ts is locked. MUDRE1: and M1. stay.
- Gemini's confidence is always 1.0: not calibrated. Don't build features on it.
- jsQR: Khetan saw failures at ~1120 px long side on a rendered /c page; QR_SIZES is now 1600/2400/1200.
- .env.local has no Gemini keys, so local /api/ocr answers {fallback, disabled}. Test reading on prod.
- Playwright MCP may only write under the repo (.playwright-mcp/ is gitignored) and can't open file: URLs.
- Seal red only for FORGED, the stamp and the nose line.
- Playwright full-page screenshots restart CSS animations: screenshot the viewport or an element after waiting.
- To see FORGED locally, intercept /api/ocr in the test browser (page.route) with the printed values; never in shipped code.

## Requests
- (none)
