# Learnings

Things that cost time to find out. Add one when a bug or a false diagnosis took more than a few minutes, symptom first so the next session can match it. Keep under 120 lines; merge duplicates.

Format: `- **<symptom>.** <cause>. <fix or rule>.`

## Tooling

- **Hook does nothing on Windows.** Hooks are Node scripts called as `node "$CLAUDE_PROJECT_DIR/.claude/hooks/x.mjs"`; if `node` isn't on PATH for the Claude Code process, they silently skip. Check with `node -v` in the same terminal.
- **jsQR finds no QR on a clean certificate render.** The seal QR is dense (85 to 89 modules in 48 mm); at about 1123 px page long side (about 2 px per module) 2 of 3 renders failed, at 1600 px and above all 12 decoded. Don't rely on a 1200 px pass in X-Ray.
- **Every vitest file fails with "Cannot read properties of undefined (reading 'config')" from Git Bash.** Lowercase drive path. Run `npm test` from PowerShell after `Set-Location "C:\05.12.2026\pinocchio"`.
- **/xray says no seal on a sharp photo of a screen, yet the camera app reads the QR.** jsQR fails on the whole page (moire, version 17 QR); crop to the QR, resize to 400-700 px and box-blur. Test paper separately.
- **/xray says no seal on a sharp photo of a screen, yet the camera app reads the QR.** jsQR fails on a whole dense QR with moire; area-resize and box-blur crops around it (xray/qr-search.ts). Run `npx eslint` before pushing even a throwaway script.
- **Prod X-Ray says FORGED on a genuine certificate, response shows model "test-intercept".** A `page.route('**/api/ocr')` from an earlier local test stays active on the Playwright MCP page and also answers prod requests. Call `page.unrouteAll()` before testing prod, and log `model` from the /api/ocr response to know whether it was Gemini.
- **X-Ray says FORGED on a genuine certificate whose text is blurred (QR sharp).** The OCR model guesses values for text nobody can read and reports confidence 1.0, so MIN_CONFIDENCE never fires. Don't trust model confidence: sharpness.ts measures edge width in mm on the QR-mapped boxes and run.ts skips OCR above 1.2 mm. Test with `sharp(img).blur(s)` composited over the original QR (blur only the text), not a whole-image blur (that destroys the QR and gives NOT SEALED).
- **Overlay boxes right size and tilt but shifted far from the printed fields, only on Android.** The phone's BarcodeDetector corners were used as the QR corners. Use them for the text only; corners come from jsQR (qr-search.ts), and a hit with `approx: true` draws no boxes. Test the homography with jsQR corners on the same photo first: if it lands, the bug is the corners, not the maths.
- **Service worker stays "installing" forever; the cache has the pages but no assets.** Install precached the same /_next/static files from three pages at once with cache.add, and some of those calls failed or never settled, so event.waitUntil never finished. Collect all asset URLs into one Set, fetch them four at a time with fetch + cache.put, and race the whole install against a 20 s timer (public/sw.js).
- **Tesseract reads a genuine certificate as FORGED ("PA SS" for PASS) on a slightly soft photo.** It splits words and reports high confidence. Read one rectified strip per field (rectify.ts), refuse lines under 80, and in run.ts treat a spaces-only difference from a tesseract read as the sealed text. A real changed digit still mismatches.
- **eslint reports 1000+ problems after adding public/ocr.** It linted the minified tesseract files and sw.js. eslint.config.mjs now ignores public/**.
