# Tournament — which of the 12 problem statements to build (fast mode, clock running)

## Verdict

**Build Track 2 · PS04 (Digital Identity & Document Authenticity Checker) as "Mudre" (ಮುದ್ರೆ, Kannada for "seal").**
Pitch line: *"Forge the pixels all you want. You can't forge the math."*

| Rank | PS | Idea | Score /100 |
|---|---|---|---|
| **1** | T2-PS04 | **Mudre**: a signed seal on every certificate. Any phone camera scans it, then a photo of the paper is compared field by field and the forged spot glows red | **89** |
| 2 | T2-PS05 | **6-Hour Clock**: incident companion with a reporting countdown and a hash-chained, tamper-evident action log | 72 |
| 3 | T1-PS03 | **Say-it-run-it**: a judge speaks a workflow, an app is generated, judges fill it on their phones, the approver's phone buzzes | 71 |

One scorer. Gaps of 2 to 4 points are noise; the 17-point gap between #1 and #2 is not.

**Why #1 wins:** it is the only idea with all three of a fresh local hook (a Bengaluru techie showed AI forging Aadhaar/PAN cards in Nov 2025), a repeated real-world harm (fake-degree rackets busted again and again in 2026), and a **live attack-then-defend demo** in which a judge forges the document with an ordinary pen or photo editor and the judge's own phone catches it.

---

## Hunt (compressed: 6 searches)

**Lens A, proven elsewhere.** France's **2D-Doc**: a 2D barcode carrying a document's key fields plus an issuer signature, run by ANTS for the Interior Ministry, used on proof-of-address bills and tax notices. [yousign](https://yousign.com/fr-fr/blog/faux-justificatif-de-domicile-2d-doc) · [IDnow SmartStamp](https://idnow.io/developers/smartstamp/) · [IN Groupe Smart Verify, offline verification](https://ingroupe.com/app/uploads/2023/09/in-groupe-smart-verify-brochure---eng---final.pdf). Microblink argues the visible text vs. signed barcode **mismatch** is what exposes perfect AI fakes. [microblink](https://microblink.com/fr/?p=41633)
No equivalent for Indian college certificates found. Searched: "France 2D-Doc signed barcode", "fake degree certificate racket India 2026": found none. *(DigiLocker / NAD and UIDAI's signed Aadhaar QR exist — **unverified from memory**, Person C to check; they answer "is it in our database", not "was this paper altered".)*

**Lens C, big problem + fresh hook.**
- Nov 2025: Bengaluru techie Harveen Singh Chadha made realistic fake PAN and Aadhaar cards with Nano Banana Pro; experts say visual checks are no longer viable. [Deccan Herald](https://www.deccanherald.com/amp/story/technology%2Fartificial-intelligence%2Fbengaluru-techie-creates-fake-pan-aadhaar-proofs-using-nano-banana-pro-3809967) · [Sify](https://www.sify.com/?p=24389) · [OECD AI incident](https://oecd.ai/en/incidents/2025-11-25-423c)
- Kerala Police, Dec 2025: about 100,000 fake degree certificates linked to around 22 universities. [Arab Times](https://www.arabtimesonline.com/news/massive-india-wide-fake-degree-scam-cracked-over-100000-certificates-seized)
- Delhi, Apr 2026: fake degree racket, 7 arrested, blank certificate sheets seized. [Careers360/PTI](https://news.careers360.com/delhi-fake-degree-racket-busted-seven-arrested-govindpuri-forged-certificates-seized-police-investigation)
- Kanpur, Jun 2026: racket charging ₹10,000 to ₹15,000 per forged marksheet, active for years. [ThePrint/PTI](https://theprint.in/india/kanpur-police-busts-international-fake-degree-racket-4-arrested/2955457/)

**Lens D / "what doesn't stand out".** Chatbots over documents (T1-PS02), embedding matchers (T3-PS05), report maps (T4-PS06), phishing URL classifiers (T2-PS01) and forecasting dashboards (T4-PS05) are what most teams in the hall will ship.

**Free AI tier reality (drives the architecture).**
- Gemini free tier was cut in Dec 2025: Flash went from 250 to 20 requests/day. [Technobezz](https://www.technobezz.com/news/google-slashes-free-gemini-api-requests-to-20-per-day-2025-12-20-gl06) · [Google forum](https://discuss.ai.google.dev/t/do-they-really-think-we-wouldnt-notice-a-92-free-tier-quota/111262)
- Groq shut down Llama 4 Scout (its free vision model) on 17 Jul 2026. [Groq changelog](https://console.groq.com/docs/changelog)
- Gemma models on AI Studio reportedly allow 14,400 requests/day. [free-llm-api-resources](https://mintlify.com/cheahjs/free-llm-api-resources/providers/free/google-ai-studio) — **unverified for Dec 2026; check the Rate Limit page in AI Studio.**
- **Consequence:** the signature check and the field comparison run with no LLM at all. The LLM only reads the photo (with Tesseract.js as the free offline fallback).

---

## All 12, with the sharpest twist we could find for each

| PS | Twist (viewpoint) | Imp | Nov | Demo | Feas | Priv | Adopt | Tech | **Total** |
|---|---|---|---|---|---|---|---|---|---|
| T1-PS01 Learning coach | Root-cause tutor: trace a failed topic back through a prerequisite graph to the real gap (student) | 3 | 3 | 3 | 4 | 4 | 3 | 3 | 66 |
| T1-PS02 Campus agent | Answers with snippets and also flags contradictions between two circulars (operator) | 3 | 2 | 2 | 5 | 4 | 4 | 3 | 65 |
| T1-PS03 Workflow builder | Say-it-run-it: spoken workflow, generated form, judges fill it on their phones, approver's phone buzzes (stage judge) | 3 | 3 | 5 | 4 | 3 | 3 | 4 | **71** |
| T2-PS01 Phishing analyzer | Scam-script detector for "digital arrest" calls (end user) — still on the overused list | 4 | 2 | 3 | 4 | 4 | 3 | 3 | 67 |
| **T2-PS04 Doc authenticity** | **Mudre: signed field-level seal, works on a photo of paper, pinpoints the forged field, beats AI forgeries (privacy engineer + contrarian)** | **5** | **4** | **5** | **4** | **4** | **4** | **5** | **89** |
| T2-PS05 Incident companion | 6-Hour Clock: reporting countdown plus hash-chained, tamper-evident action log (security researcher) | 4 | 3 | 3 | 4 | 4 | 3 | 4 | **72** |
| T3-PS02 Queue intelligence | Judges scan a QR, get a token, phone buzzes on their turn (end user) | 3 | 2 | 4 | 4 | 4 | 3 | 3 | 66 |
| T3-PS05 Opportunity matching | Resume-to-opportunity embeddings (student) — crowded | 3 | 1 | 2 | 5 | 3 | 3 | 3 | 57 |
| T3-PS06 Volunteer coordination | Kannada voice note becomes a task, the right volunteer's phone buzzes (low-literacy user) | 3 | 3 | 4 | 4 | 3 | 3 | 3 | 66 |
| T4-PS02 Water leak | Night-flow test from phone photos of an analog meter (operator) | 3 | 3 | 2 | 4 | 5 | 3 | 3 | 66 |
| T4-PS05 Canteen forecasting | Forecast vs. baseline with a plate-waste photo loop (operator) | 3 | 2 | 2 | 4 | 5 | 3 | 3 | 63 |
| T4-PS06 Env. reporting | Duplicate detection by image embedding plus location (field worker) — report maps are overused | 3 | 1 | 3 | 4 | 4 | 3 | 3 | 60 |

**Kill round:** nothing killed outright. Spared but bottom-ranked: T3-PS05 (job/internship matching is offered by large platforms; no clear reason they fail — unverified, not searched given time) and T4-PS06 (report maps are the most common hackathon output).

---

## Judge panel (top 4)

| Idea | J1 Security researcher | J2 Impact | J3 Builder (8 h, 2 Claude Code) | J4 Stage | J5 End user (HR clerk / admissions office) | Mean | Spread |
|---|---|---|---|---|---|---|---|
| **Mudre** | 4 (real primitive, honest limits) | 5 | 4 | 5 | 4 | **4.4** | 1 |
| 6-Hour Clock | 4 | 4 | 4 | 3 | 3 | 3.6 | 1 |
| Say-it-run-it | 2 (LLM generating executable flows is a risk) | 3 | 4 | 5 | 3 | 3.4 | 3 |
| Root-cause tutor | 3 | 3 | 4 | 3 | 4 | 3.4 | 1 |

Small spread with a high mean: **Mudre is the safe pick and the wow pick at the same time.** Say-it-run-it has the biggest spread: great on stage, weak on "why does this matter".

---

## Red team (top 3)

**Mudre**
- Prior art: France 2D-Doc and IDnow/IN Groupe do signed seals (links above). *Defence:* we don't claim the seal is new. We claim: brought to Indian campus documents, free, no app (any phone camera opens a web verifier), and **automatic field diff on a photo of paper with the forged spot highlighted** — 2D-Doc readers show the data and leave the comparison to a human.
- "DigiLocker already exists." *Defence:* DigiLocker proves a record exists online; it says nothing about the piece of paper in front of a small employer or hostel warden, and needs the holder to share access. Mudre works on the paper itself, offline for the signature. *(DigiLocker behaviour: unverified, Person C to check.)*
- "Attacker copies a genuine QR onto a forged certificate." *Defence:* signature is valid, but the photo's name and marks don't match the signed fields: **caught**. This is a demo card.
- "Attacker makes his own QR." *Defence:* he has no private key, so the signature fails.
- "OCR misreads a field → false alarm." *Defence:* an **"Can't read clearly — retake"** state, never a forced verdict; the signed data is always shown so a human can compare.
- **Verdict: survives.** Must verify: OCR quality on a phone photo of a printed page (spike, 20 min, first thing).

**6-Hour Clock** — survives, but the demo is a form plus a timer; "why is this better than a checklist PDF" is hard to answer in 30 s. The 6-hour CERT-In reporting rule needs a link (**unverified**).

**Say-it-run-it** — drops to #3: Zapier, n8n and Power Automate already sell "describe a workflow in words" (**unverified, not searched**), so the novelty claim is weak, and the impact story is generic productivity.

---

## Switch triggers (decide in the next 10 minutes, not later)
- **Switch to #3 (Say-it-run-it)** only if the team strongly prefers an AI-track story and feels uneasy explaining signatures on stage.
- **Don't switch** if Gemini's free tier won't give a key: Mudre's core needs no LLM; Tesseract.js reads the photo.
- After 10:00, no switching. 8 hours does not survive a restart.

## Other things that matter for winning
- **Open with the Bengaluru Nano Banana story**: "Last November, a Bengaluru engineer forged an Aadhaar card with a prompt. Looking at a document is over."
- **Physical object:** a printed certificate and a pen. Hand the pen to a judge.
- **One number from the field:** Person C asks 2 or 3 people (college office, a startup HR, a hostel warden) "how do you check a certificate today?" and quotes the answer.
- **Close the loop on stage:** the judge forges it, the judge's own phone catches it.
- **Three questions judges will ask:** "What if they copy the QR?" (field mismatch) · "What if the college key leaks?" (key ID in the seal, rotate and revoke) · "Isn't this just DigiLocker?" (paper vs. database).

## Things to verify (ranked by how much the pick depends on them)
1. **OCR on a phone photo of a printed or on-screen certificate** reads names and numbers correctly (Gemini/Gemma vision and Tesseract.js). 20-minute spike, first thing.
2. Your AI Studio project's actual free limits for the model you choose (AI Studio → Rate limits page).
3. Whether the venue has a printer (paper + pen demo) or you'll demo on a screen with a photo editor.
4. DigiLocker / Aadhaar Secure QR behaviour, for the "existing solutions" slide.
