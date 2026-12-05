# Mudre (ಮುದ್ರೆ) — proof for paper
**"Forge the pixels all you want. You can't forge the math."**
ACM BMSCE Hackathon · Track 2 · PS04 Digital Identity & Document Authenticity Checker · 5 Dec 2026

## The one-sentence moment
A judge takes a pen, changes one digit on a printed marks card, photographs it with their own phone, and Mudre draws a red box on that exact digit: **"Printed 9.20, sealed 7.20."**

## Why now (sourced)
- **Nov 2025, Bengaluru:** an engineer at Sarvam AI made realistic fake PAN and Aadhaar cards with Google's Nano Banana Pro; experts said checking documents by eye is no longer viable. [Deccan Herald](https://www.deccanherald.com/amp/story/technology%2Fartificial-intelligence%2Fbengaluru-techie-creates-fake-pan-aadhaar-proofs-using-nano-banana-pro-3809967) · [Sify](https://www.sify.com/?p=24389)
- **Fake-degree rackets keep getting busted:** about 100,000 fake certificates from around 22 universities seized in Kerala (Dec 2025) [Arab Times](https://www.arabtimesonline.com/news/massive-india-wide-fake-degree-scam-cracked-over-100000-certificates-seized); Delhi, 7 arrested (Apr 2026) [Careers360/PTI](https://news.careers360.com/delhi-fake-degree-racket-busted-seven-arrested-govindpuri-forged-certificates-seized-police-investigation); Kanpur, ₹10,000–15,000 per forged marksheet (Jun 2026) [ThePrint/PTI](https://theprint.in/india/kanpur-police-busts-international-fake-degree-racket-4-arrested/2955457/).
- **Fake offer letters:** more than 9 in 10 job seekers report meeting fake job offers (Jul 2026). [Business Today](https://www.businesstoday.in/jobs/story/more-than-9-in-10-job-seekers-encounter-fake-job-offers-542006-2026-07-09) · Mumbai airport job scam with fake offer letters, ₹7.26 lakh (Jan 2026). [Lokmat Times](https://www.lokmattimes.com/mumbai/mumbai-airport-job-scam-six-youths-duped-of-rs726-lakh-by-fake-recruitment-agent-a522)

## The insight: India already solved this once, for vaccines
- CoWIN's vaccine certificates carried a digitally signed QR that could be verified offline; about 1 billion were issued through DIVOC. [CIS India](https://cis-india.org/internet-governance/blog/do-we-really-need-an-app-for-that-examining-the-utility-and-privacy-implications-of-india2019s-digital-vaccine-certificates) · [Business Standard](https://business-standard.com/content/press-releases-ani/one-billion-vaccination-certificates-issued-via-divoc-on-the-cowin-platform-in-india-121102201212_1.html)
- The EU issued more than 2 billion Digital COVID Certificates with signed QR codes, verifiable offline. [EU Commission report](https://data.consilium.europa.eu/doc/document/ST-16352-2022-INIT/en/pdf) · [ITU](https://itu.int/en/ITU-T/Workshops-and-Seminars/2023/0911/Documents/EU%20DCC%20-%20ITU%20workshop%2020230911.pdf)
- France runs **2D-Doc**, a signed 2D barcode on proof-of-address bills and tax notices. [Yousign](https://yousign.com/fr-fr/blog/faux-justificatif-de-domicile-2d-doc)
- **Nobody brought it to the paper that decides your job:** marks cards, degree certificates, internship letters, offer letters. Searched "fake degree certificate racket India 2026", "France 2D-Doc signed barcode": found no Indian campus equivalent. *(DigiLocker/NAD exist for some degrees — Person C to check what they do and don't cover. Unverified.)*

## The remix: what we borrow, from where

| Mechanism | Proven where | What Mudre does with it |
|---|---|---|
| Signed QR seal carrying the document's key fields | EU DCC, CoWIN/DIVOC, France 2D-Doc | Every certificate carries an Ed25519-signed seal of its own printed fields |
| Offline verification with pinned keys | EU DCC, CoWIN | Signature checked on the phone, works in airplane mode |
| Barcode-vs-visible-text cross-check | Microblink argues the mismatch exposes perfect AI fakes [link](https://microblink.com/fr/?p=41633) | **X-Ray**: AI reads the photo, the math compares, the forged field glows red on the photo |
| Domain signatures on every email (DKIM, RFC 6376) | Every major mail provider; a valid DKIM signature also proves attachments weren't changed [Wikipedia](https://en.wikipedia.org/wiki/DomainKeys_Identified_Mail) | **Mail Seal**: zero-adoption proof that an offer letter PDF came unchanged from the company's mail server |
| Append-only public log | Certificate Transparency (web PKI) — unverified link, well-known | **Public Register**: every issued seal ID is listed in a hash chain, so off-book certificates and revocations are visible |
| Privacy fix from a known critique | CIS India found the CoWIN verifier made a revocation call to the server on each scan, leaking metadata [CIS](https://cis-india.org/internet-governance/blog/do-we-really-need-an-app-for-that-examining-the-utility-and-privacy-implications-of-india2019s-digital-vaccine-certificates) | Seal data sits in the URL fragment, which browsers never send to a server; checks happen on the phone |
| Information hidden in font glyphs, readable from a phone photo of paper | Columbia FontCode, 2017 [paper](https://arxiv.org/pdf/1707.09418) | **Roadmap only**: the seal disappears into the text itself |

**The "first time seen" combination:** a seal from vaccine certificates + an AI X-ray that points at the forged spot on a photo of paper + airplane mode + a zero-adoption email check for offer letters + a public register. One product, two doors: **"Scan a paper"** and **"Drop an email"**.

Design rule we say out loud: **"AI reads. Math decides."** The language model only reads the photo. It never sees the sealed values and never gives the verdict.

## Features and the demo beat each one buys

| Tier | Feature | Demo beat |
|---|---|---|
| MUST (by 13:20) | Issuer console: fill fields, sign, print an A4 certificate with the seal | "ACM BMSCE could issue today's certificates with this." |
| MUST | Quick Check: any phone camera scans the QR, page shows "this is what the paper must say" | Judge uses their own phone, no install |
| MUST | X-Ray v0: one photo, QR and text read from the same image, per-field green/red/amber table | Pen forgery caught |
| SHOULD | X-Ray overlay: boxes drawn on the photo, sealed value floats over the forged one | The "whoa" moment |
| SHOULD | Mail Seal: drop a `.eml`, get "sent by X's mail server, unchanged", "attachment changed after sending", or "signed by gmail.com, not the company" | Fake offer letter caught with zero company cooperation |
| SHOULD | Airplane mode (PWA, on-device OCR fallback) | Phone goes offline on stage, still catches it |
| SHOULD | Public Register + revocation | "Even a corrupt insider leaves a trace" |
| COULD | Personalised sealed "Certificate of Judging" for each judge | Hand each judge their own document and a pen |
| COULD | Verdict line in Kannada / Hindi | Hostel warden, small employer |
| WON'T today | Invisible font seal, national trust list, W3C Verifiable Credentials export | Roadmap slide |

## Threat model: what we stop and what we don't

| Attack | Result | How |
|---|---|---|
| Change a printed field with a pen or photo editor | **Caught** | Photo text ≠ signed field |
| AI regenerates the whole document with a new QR | **Caught** | Signature invalid, or issuer unknown |
| Copy a genuine QR onto a forged document | **Caught** | Signature valid, but the printed name/marks ≠ sealed ones |
| Edit an emailed PDF offer letter | **Caught** | DKIM body hash fails |
| Photocopy of a genuine document | Passes, **correctly** | Mudre proves the content is what the issuer signed, not that you hold the original |
| Someone uses another person's genuine certificate | **Not stopped** | Mudre doesn't prove who is holding it. Check ID separately. |
| Attacker prints a QR that points to *his own* fake verifier site that always says "genuine" | **Not stopped by the camera path** | The trusted path is the X-Ray scan inside the real Mudre app (pinned keys). Certificates print "Verify only at <our domain>". Say this before a judge does. |
| Issuer's signing key is stolen | Limited | Key ID in every seal, revoke and rotate; Public Register exposes certificates that were never listed |
| Scammer emails from his own domain with valid DKIM | **Flagged, not blocked** | DKIM proves which domain sent it, not that the domain is the real company. Mudre shows the domain large and warns on lookalikes. |
| Company rotated its DKIM key since the email | "Can't tell" | Honest third state, never a forced verdict |
| OCR misreads a field | "Can't tell, retake photo" | Never a forced binary verdict |

**Privacy:** the seal holds only what is already printed; the seal never leaves the phone during a check; the register stores hashes, not names; emails are processed in memory and not stored.

## What we prove and what we don't (slide)
- **We prove:** this content was issued by the holder of this key, and this paper matches it field by field; this attachment left this domain's mail server unchanged.
- **We don't prove:** the person holding it is the person named; the issuer is honest; a domain belongs to a real company.

## Adoption path
- **First users:** autonomous colleges that print their own marks cards and certificates (BMSCE is autonomous — Person C to confirm), hackathon/event organisers (ACM chapters), internship issuers.
- **Who checks:** HR teams at small companies, hostel wardens, landlords, visa agents, other colleges at admission.
- **Cost:** zero per certificate (a signature is free); the verifier is a static web app.
- **Mail Seal needs no adoption at all**: every large company's mail server already signs.

## Judge questions with answers
1. *"Isn't this just DigiLocker?"* DigiLocker proves a record exists in a database if the holder shares it online. Mudre checks the paper in your hand, works offline, and points at the forged field. They can coexist: a college could do both.
2. *"What if someone copies the QR?"* Then the QR is genuine but the paper isn't: the photo's name and marks don't match the signed ones. Live demo.
3. *"What if the college's key leaks?"* Key ID in every seal, revoke and rotate, and the Public Register shows certificates that were never listed.
4. *"Why do you need AI at all?"* Only to read a photo of paper. The verdict is cryptography. If AI is unavailable, on-device OCR takes over, or the human compares with the sealed card.
5. *"What if OCR gets it wrong?"* We show "Can't tell, retake", never a false "forged" on a low-confidence read.
