# Facts

Every number shown to users or judges (slides, README, UI copy), with its source. Add the row before the number goes anywhere. No source, no number. Our own results are not typed here; they come from the results file the evaluation script writes.

| # | Claim (as shown) | Where shown | Source | Checked |
|---|---|---|---|---|
| 1 | "1,00,000" fake certificates from about 22 universities, seized in one bust (Kerala, Dec 2025) | Deck slide 2 | [Arab Times](https://www.arabtimesonline.com/news/massive-india-wide-fake-degree-scam-cracked-over-100000-certificates-seized) via docs/brief/CONCEPT.md | 2026-12-05 (from brief, link not re-opened) |
| 2 | "9 in 10" job seekers met fake job offers (Jul 2026) | Deck slide 2 | [Business Today](https://www.businesstoday.in/jobs/story/more-than-9-in-10-job-seekers-encounter-fake-job-offers-542006-2026-07-09) via CONCEPT.md | 2026-12-05 (from brief) |
| 3 | "₹10–15k" per forged marksheet (Kanpur, Jun 2026) | Deck slide 2 | [ThePrint/PTI](https://theprint.in/india/kanpur-police-busts-international-fake-degree-racket-4-arrested/2955457/) via CONCEPT.md | 2026-12-05 (from brief) |
| 4 | Nov 2025 Bengaluru: fake PAN/Aadhaar made with an AI image model | Deck slide 2 | [Deccan Herald](https://www.deccanherald.com/amp/story/technology%2Fartificial-intelligence%2Fbengaluru-techie-creates-fake-pan-aadhaar-proofs-using-nano-banana-pro-3809967) via CONCEPT.md | 2026-12-05 (from brief) |
| 5 | "4.8 s" photo to verdict, pen forgery on real paper; "8 / 8" fields on the clean print | Deck slide 5 | Our run on prod, PROGRESS.md 2026-12-05 13:00 khetan (one photo each) | 2026-12-05 |
| 6 | "174" automated tests pass, "16" reference seal vectors | Deck slide 5 | `npx vitest run` 2026-12-05 14:06 (18 files, 174 passed, includes uncommitted kannada.test.ts); PROGRESS.md 10:35 (16/16 vectors) | 2026-12-05 |
| 7 | "0" bytes of the seal sent to our server during a check | Deck slide 5 | Design (seal in URL fragment) + Playwright check "no request carries the seal", PROGRESS.md 12:25 ishan | 2026-12-05 |
| 8 | "₹0" per certificate | Deck slide 5 | Design reasoning: an Ed25519 signature has no per-use cost; free-tier hosting (CONCEPT.md "Adoption path") | 2026-12-05 |
