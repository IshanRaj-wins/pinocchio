# Handoff: Ishan (lane A)
_Updated: 2026-12-05 12:40_

## State
- P1, P2, P3 done. P3 verified on prod with real seal BMSCE-2026-000002 (/v valid; /xray GENUINE 8/8 and FORGED SGPA 9.99 vs 9.90).
- Test images (gitignored): .playwright-mcp/cert-genuine.png, cert-forged.png. Seal URL: decode the QR in cert-genuine.png.

## Next: P4 overlay [ishan] (slice I4, Opus)
- /task P4 first. run.ts returns qr.corners in original-photo px; templates.ts has mm boxes (qr 146,108,48x48). Homography corners -> mm, map each field box onto the photo, UVScan sweep, stamp, red nose line from the forged box to the sealed value.

## Watch out for
- src/lib/seal.ts is locked. MUDRE1: and M1. stay.
- Gemini's confidence is always 1.0: not calibrated. Don't build features on it.
- jsQR: Khetan saw failures at ~1120 px long side on a rendered /c page; QR_SIZES is now 1600/2400/1200.
- .env.local has no Gemini keys, so local /api/ocr answers {fallback, disabled}. Test reading on prod.
- Playwright MCP may only write under the repo (.playwright-mcp/ is gitignored) and can't open file: URLs.
- Seal red only for FORGED, the stamp and the nose line.

## Requests
- (none)
