# Pinocchio: final pitch script (demo-led, about 4 min 50 s)

**Deck:** `pitch/Pinocchio-Deck.pptx` (8 slides). Rebuild it with `node pitch/build/build.js`.
**Cast:** Manya (hook and close) · Ishan (the phone, the demo) · Harshit Khetan (the slides behind the demo, Mail Seal)
**What the judges should remember:** *"I couldn't spot the fake. Their phone did, in seconds, and pointed at the line."*

The slides only set up the demo and explain it afterwards. **Most of the time goes to the phone.** Talk over the slides; don't read them out.

---

## Running order at a glance

| Time | Slide | Who | What happens |
|---|---|---|---|
| 0:00–0:15 | 1 · The claim | Manya | Hand over the two certificates. "One of these is fake." |
| 0:15–0:40 | 2 · The problem | Manya | Three numbers; checking means emailing the college and waiting |
| 0:40–1:00 | 3 · The invention | Ishan | One sentence on how it works, then "let us show you" |
| **1:00–3:20** | **4 · The demo** (stays up) | **Ishan, then Khetan** | **Pen forgery → FORGED, genuine → GENUINE, then up to three extra beats** |
| 3:20–3:45 | 5 · How it works | Khetan | Point at the diagram: what just happened on the phone |
| 3:45–4:05 | 6 · The evidence | Khetan | Measured numbers, and the "Try to beat it" card |
| 4:05–4:30 | 7 · The scope | Manya | Other kinds of paper, and how it pays for itself |
| 4:30–4:50 | 8 · What comes next | Manya | Roadmap, then the closing line. Stop. |

If you're running long, cut from the **extra demo beats (3 to 5)**, then slide 5. Never cut beats 1 and 2.

---

## Before you walk up (10 minutes before)

- [ ] **Two printed certificates in folders A and B.** One is untouched. On the other, **SGPA 7.20 is changed to 9.20 with a pen**. Only Ishan knows which is which.
- [ ] **A spare blank genuine print and a pen**, in case a judge wants to forge one themselves.
- [ ] Ishan's phone: brightness at full, Do Not Disturb on. `https://pinocchio-seal.vercel.app/xray` **opened once while online** so the offline reader is cached. Screen mirroring set up if there's a projector.
- [ ] Khetan's laptop: the deck on slide 1, and a second tab on `/mail`.
- [ ] Open the Supabase dashboard so the free project is awake (the register needs it).
- [ ] `/demo` on a spare tab if you want the running order in front of you.
- [ ] Do one test shot of each certificate. Bad network at the venue? Go straight to the **airplane-mode** version (beat 4) for the main demo.

---

## 0:00 · Slide 1, THE CLAIM · Manya (15 s)

*(No greeting, no "we are team…". Hand folders A and B to the nearest judge before saying a word.)*

> **Manya:** One of these is fake.
>
> *(Count to three. Let them look.)*
>
> Same college, same seal, same signature. Somebody changed **one number**. Paper can lie.

## 0:15 · Slide 2, THE PROBLEM · Manya (25 s)

> A single raid in Kerala last year found **a lakh fake certificates**. A forged marksheet costs **ten to fifteen thousand rupees**. **Nine in ten** job seekers have run into fake job offers.
>
> And how does a recruiter check a marksheet today? They email the college and wait for days. So most people never check. Now AI image tools make fakes the eye can't catch.

**Cue:** Manya: "Ishan, which one is it?"

## 0:40 · Slide 3, THE INVENTION · Ishan (20 s)

> The QR on these certificates isn't a link. **It is the certificate**: every mark, signed by the college. I take one photo. The phone reads what's printed, compares it with what the college signed, and **the line that doesn't match turns red**.
>
> **AI reads. Math decides.** Let me show you.

*(Khetan moves to slide 4 and leaves it up. All eyes go to the phone.)*

---

## 1:00 · Slide 4, THE DEMO (2 min 20 s)

Slide 4 lists the five beats so the judges can follow along. **Beats 1 and 2 always happen; 3, 4 and 5 only while time is left.**

### Beat 1 · The pen forgery · Ishan (40 s)

*(Take folder B, the forged one, back from the judge. Lay it flat. Photograph the whole page with the QR fully in frame. Hold the phone up while it runs.)*

> One photo.
>
> *(Let the stamp land. Point at the red box with your finger.)*
>
> **There.** Printed SGPA: **9.20**. The college sealed **7.20**. It doesn't just say "fake", it shows you **which line**. Every other field matches. See that red line growing out of the field? That's Pinocchio's nose.

### Beat 2 · The genuine copy · Ishan (20 s)

*(Photograph folder A.)*

> Same camera, the untouched paper: **GENUINE, every field matches**. And if my photo were blurry, it wouldn't guess. It would say **"Can't tell, retake."**

### Beat 3 · No app needed · Ishan (20 s, optional)

*(Open the phone's normal camera app, point it at the QR, tap the link.)*

> No app to install. The normal camera opens this Quick Check: what the college sealed, and that the signature is valid. The seal sits after the `#` in the link, so **it never reaches any server, ours included**.

### Beat 4 · Airplane mode · Ishan (25 s, optional)

*(Turn on airplane mode. Photograph the forged page again.)*

> Now there's no network at all. *(Wait for it.)* **Still forged.** The signature check and the text reader both run on the phone. The photo never left it.

⚠️ **Rehearse this beat on the real phone first.** Airplane mode on a real phone has not been tested by a person yet (TASKS.md P6). If the rehearsal fails, skip this beat.

### Beat 5 · Mail Seal · Khetan (25 s, optional)

*(On the laptop at `/mail`, open the unchanged sample, then the edited one. The samples need no network.)*

> Offer letters arrive by email, and job seekers get fake ones. Every big company's mail server already signs its mail; that's called DKIM. Mail Seal checks that signature. **Unchanged** for the real one. For this one, someone edited the PDF: **changed**, and it says why. Companies don't have to adopt anything.

**Cue:** Khetan: "So what actually happened on that phone?" *(Go to slide 5.)*

---

## 3:20 · Slide 5, HOW IT WORKS · Khetan (25 s)

*(Point at the diagram as you talk; left to right.)*

> The college signs once. **The secret key never leaves our server.** Everything else happens **on the checker's phone**: find the QR, check the signature against the college's key, then use the QR's corners **as a ruler** to find every printed field, even on a tilted photo. The AI only reads the text; it never sees the right answers. A plain function decides.
>
> And we can't see who checks what. The register is downloaded whole, so **our server never learns whose certificate you checked**.

## 3:45 · Slide 6, THE EVIDENCE · Khetan (20 s)

> We tried to break it ourselves. The pen forgery you just saw took **4.8 seconds** on real paper in our test this afternoon. The clean print matched **8 of 8** fields. **206 automated tests** pass.
>
> *(Point at the card.)* Copy a real QR onto a fake? Forged. Make your own QR? Not sealed. Blurry photo? It says "can't tell", **never a false "forged"**.
>
> What we don't prove: that the person holding the paper is the person named on it. Check their ID for that.

## 4:05 · Slide 7, THE SCOPE · Manya (25 s)

> Marks cards are only the start. **Any paper that decides something** works the same way: internship letters, event certificates, hostel and rent receipts, admissions. Marks cards and emailed offer letters work today. The rest only need a new template.
>
> How it pays: **checking is always free.** Colleges issue for free and pay for bulk issuing and key safety. HR and verification firms pay to check a whole batch at once. And signed QR codes already work at country scale: about **a billion CoWIN vaccine certificates** used them.

## 4:30 · Slide 8, WHAT COMES NEXT · Manya (20 s)

> Next: a pilot with one autonomous college. Later: a shared list of every college's key, and the seal hidden in the font itself, with no QR at all.
>
> The college adds **one QR**. The checker needs **one phone**. It costs **nothing** per certificate.
>
> *(Pick up the forged certificate.)*
>
> You couldn't find the lie. **Our phone found it in seconds, and pointed at the line.**
>
> Paper can lie. **Pinocchio can tell.**

*(Stop. Don't say "any questions?". Let the silence land.)*

---

## If something breaks during the demo

| Problem | Do this |
|---|---|
| No QR found | Flatten the page, step back so the whole page and QR are in frame, more light. Retry **once**. |
| "Can't tell, retake" on the forgery | Say: "Honest: it won't guess on a soft photo." Retake closer and steadier. That's a feature, so say so. |
| Venue network is dead | Turn on airplane mode and do beat 4 as the main demo. The reader works offline once the page has been opened online. |
| The phone dies | Khetan opens `/xray` on the laptop and uploads the forged page's PDF (`/c` page → print to PDF). |
| Everything fails | "Live demos, right?" Show slide 6 (real numbers from today) and the live site's QR on slide 8. Don't retry a third time. |

## Questions they will ask (short answers)

| They ask | You say |
|---|---|
| "What if the AI misreads?" | "It says *can't tell, retake*. It never guesses 'forged'. We check the photo's sharpness before it reads." |
| "Isn't this just DigiLocker?" | "DigiLocker shows a record exists if the holder shares it online. We check the paper in your hand, offline, and point at the changed line. A college can do both." |
| "Copy the whole real certificate?" | "Then it's a true copy with the real marks. Nothing was forged, and the seal says whose it is." |
| "What if the college's key leaks?" | "Every seal names its key. The college revokes it and issues with a new one; the public register shows anything issued off the books." |
| "Can a certificate be cancelled?" | "Yes. Revocation is live on the public register today." |
| "Who pays?" | "Checking is free forever. Colleges and HR firms pay for scale: bulk issuing, key custody, batch checks. It's a proposed model; we haven't sold it yet." |
| "Would colleges adopt it?" | "It's one QR on a template they already print. No new hardware, nothing for the checker to install." |
| "Is it built or slides?" | "Live on our domain. You just watched it. Scan the QR on the last slide." |

## Never say

- "100% secure", "unforgeable", "authentic". Say **"matches what the college signed"**.
- A market size or revenue number. We have no source; the business model is **proposed**.
- That anything on slide 7 marked NEXT or LATER works today.
- That airplane mode works on a phone, unless you saw it work in rehearsal.

## Delivery rules

1. **The judges hold the paper. Ishan holds the phone.** Let them feel their own guess fail.
2. **Silence after "One of these is fake."** Count to three.
3. **Point at the red box with your finger.** Show it, don't describe it.
4. Talk **over** the slides; never read a slide aloud.
5. Rehearse twice with a timer. Over 4:50? Cut beats 3 to 5 first, then slide 5.
