---
name: demo-check
description: Run the judge-demo acceptance checklist (brief §6) against the PROD URL before a review, and print a pass/fail table. Use before the 15:00 review, before the final pitch, or when asked "are we demo-ready?".
---

# Demo check (prod URL, real phones)

Ask the user to do the phone steps and report back. Fill this table honestly. "Not run" is allowed; "assumed" is not.

| # | Check | How | Result |
|---|---|---|---|
| 1 | Vectors | `npm test` (seal.test.ts) | |
| 2 | Quick Check | the camera app scans a printed certificate → `/v` shows the truth card in < 2 s | |
| 3 | Pen forgery | change SGPA with a pen → X-Ray → FORGED, SGPA row red, red box on the photo | |
| 4 | Pasted QR | a genuine QR taped onto another page → FORGED (name or marks mismatch) | |
| 5 | Foreign key | a QR signed with the reference TEST key → NOT SEALED | |
| 6 | Blurry photo | → CAN'T TELL, never FORGED | |
| 7 | Airplane mode | (after P6) the seal check works offline; OCR uses tesseract | |
| 8 | Mail Seal | a genuine `.eml` → unchanged; an edited attachment → changed after sending | |
| 9 | Secrets | `/api/sign` without a passcode → 401; no secret in `.next/static` | |
| 10 | Supabase awake | `/register` loads entries | |

End with: what to fix first, and whether to fall back to the backup video.
