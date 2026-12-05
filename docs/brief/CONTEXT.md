# CONTEXT — ACM BMSCE Hackathon (Sat 5 Dec 2026)

Single source of truth for every later stage and any new chat.

## 1. Competition
- Name: ACM BMSCE Hackathon, organised by the ACM Student Chapter, BMS College of Engineering, Bengaluru.
- Format: 8-hour build, clock started about 09:00 IST today. Judges walk around for **Review 1 at 13:20**. Final pitch 4 to 5 minutes (time unknown, assume about 17:00).
- Problem statements: 12, in 4 tracks (AI/Agentic, Cybersecurity, Smart Society, ClimateTech). Team may pick **any one**.
- Judges and official criteria: **unknown**. Nothing about this event is published online (searched "ACM BMSCE hackathon 2026", "BMSCE ACM student chapter hackathon December 2026 8 hour": found none).
- Rules known: pre-built code allowed; importing from GitHub and the internet allowed.

## 2. Unknowns (every pick must survive all of them)
- Who the judges are (faculty? industry? security people?). Assume a mixed faculty + senior-student panel that rewards a working demo, a clear "why now", and visible engineering.
- Official rubric: unknown, so the default rubric in section 5 is used.
- Whether Review 1 is scored: assume yes. Something must work end to end by 13:20.
- Printer at the venue: **ask the organisers** (decides whether the demo uses paper).

## 3. Team and hard limits
- 3 people. Coder A and Coder B each drive a Claude Pro account with Claude Code. Person C owns the pitch, research, test material and everything non-code.
- Budget: zero. Free tiers only.
- Devices: laptops, Android/iOS phones, good Wi-Fi.
- AI for the app itself: free tier only. Gemini API free tier quotas were cut sharply in Dec 2025 (Flash from 250 to 20 requests/day per forum and news reports), so **the core of the product must not depend on an LLM**, and the LLM call must have a free fallback.

## 4. Baseline
None. Fresh project.

## 5. Rubric (default, out of 100)
Total = 4·Impact + 3·Novelty + 3·Demo + 3·Feasibility + 3·Privacy/Threat-model + 2·Adoption + 2·Tech depth (each criterion 1 to 5).

## 6. Kill rules
Paid service or custom hardware · can't be shown working in 8 h by 2 Claude Code coders · collects sensitive data with no strong reason · no sourced evidence of the problem · near-identical product already widely used, with no answer to why it fails.

## 7. Answer rules
Every fact has a link or says **unverified**. Gap claims say what was searched. One scorer, so a 2 to 4 point gap is noise. Verdict first.
