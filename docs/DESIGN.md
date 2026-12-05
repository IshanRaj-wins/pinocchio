# Pinocchio design system: "security print"

The product checks paper, so it looks like the people who make paper you can trust: mints, passport offices, banknote printers. Warm paper, one deep ink, one seal red. Engraved lines, microtext, serial numbers. Calm and exact, with one moment of drama: the stamp landing.

## Tokens (Tailwind v4 `@theme` in `src/app/globals.css`)
| Token | Hex | Use |
|---|---|---|
| `paper` | `#F3EFE6` | page background |
| `paper-2` | `#E8E1D2` | panels, table stripes |
| `paper-3` | `#FFFDF8` | cards, the certificate sheet |
| `ink` | `#14213D` | text, rules, QR, primary buttons |
| `ink-2` | `#3B4A6B` | secondary text |
| `ink-3` | `#6B7590` | captions, microtext |
| `rule` | `#14213D` at 15% | hairlines |
| `seal` | `#B3261E` | **only** for FORGED, the seal stamp and the nose line. Never decorative |
| `verified` | `#1E6B47` | GENUINE / match |
| `caution` | `#A86A12` | CAN'T TELL / retake / lookalike |
| `void` | `#6B6B6B` | NOT SEALED / not listed |
| `uv` | `#3D2C8D` | X-Ray "UV lamp" sweep only (a security-print reference, not a brand colour) |

Every verdict colour comes with a pattern or icon too (hatching, a stamp shape), never colour alone.

## Type
- **Display:** Bodoni Moda (a Didone with an engraved, banknote feel). Large, tight tracking, used for verdicts and the hero.
- **Body/UI:** IBM Plex Sans. Plex Sans Condensed for form labels and table headers (small caps feel, tracking +0.06em).
- **Data:** IBM Plex Mono for hashes, seal IDs, key IDs, timestamps. Group hashes in fours.
- **Kannada:** Noto Serif Kannada for ಮುದ್ರೆ (on the seal stamp).
- **Certificate values:** Plex Sans 600, at least 14 pt, solid ink, no art behind them (OCR must read them).
- **Not:** Inter, Instrument Serif, Fraunces, Space Grotesk, Clash Display. They read as the "AI landing page" look.

## Shape and texture
- Sharp corners (radius 0–2 px). Thin rules (1 px, `rule`). Double rules for section ends.
- Form numbering: "Form P-1 · §2", "Exhibit 03 / Field: SGPA".
- Perforation dividers (a dashed rule with small half-circle notches) between steps.
- Paper grain: a very faint SVG noise on `paper`. Never on the certificate value area.
- Guilloche: procedural hypotrochoid rosettes and wave bands in `ink` at 8–20% opacity. Decorative only, outside data.

## Brand components (`src/components/brand`)
| Component | What |
|---|---|
| `Guilloche` | SVG rosette or band, seeded, draws itself (stroke-dashoffset) on mount |
| `Seal` | Seeded guilloche emblem with edge microtext (from pakka-saboot, restyled); seed = seal ID |
| `Stamp` | Rubber-stamp verdict: double-ring border, feTurbulence ink texture, rotated −6°, "thunk" in (scale 1.5→1 + small shake). GENUINE / FORGED / CAN'T TELL / NOT SEALED |
| `Microtext` | Tiny repeating text along a rule or border (e.g. the key fingerprint) |
| `HashChip` | Mono hash in groups of 4, with copy |
| `FieldRow` | Label · printed · sealed · status. On mismatch the printed value is struck through in seal red and the sealed value written above, like a teacher's correction |
| `UVScan` | X-Ray sweep: a violet band moves down the photo; boxes appear as it passes |
| `QrCode` | QR as one SVG path; the **symbol** fills exactly the given mm box, with the quiet zone outside it |
| `PaperCard` | A card with paper texture and a hairline border |

## Motion
- 200–400 ms ease-out (`cubic-bezier(.2,.8,.2,1)`). The stamp uses a press ease (`cubic-bezier(.3,1.4,.5,1)`).
- Motion only where it explains: the stamp lands, the scan sweeps, the chain links light up, guilloche lines draw.
- `prefers-reduced-motion`: no sweep, no shake. Results appear at once.

## Banned
Indigo or purple gradients, glassmorphism, neon glows, emoji icons, the hero plus three feature cards, rounded-2xl everywhere, the default shadcn look, stock 3D blobs, Pinocchio character art (and anything Disney-like). The only Pinocchio reference allowed is the red "nose" leader line from a forged field to its sealed value.

## Voice
Plain, exact, a little dry. "Printed 9.20. Sealed 7.20." Never "authentic" or "100% secure". Always say what we don't prove.
