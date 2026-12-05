# Pinocchio: mentor pitch (3 min 30 s)

**Cast:** Manya (hook and close) · Ishan (the reveal) · Harshit Khetan (why it can't be beaten)
**The one idea the mentor must leave with:** *"I couldn't spot the fake. Their phone spotted it in seconds and showed me exactly where."*

---

## Props (set up before you walk over)

- **Two printed certificates that look identical.** One is genuine. On the other, one number is changed (SGPA 9.90 → 9.99). Put them in plain folders marked **A** and **B**. Only Ishan knows which one is fake.
- Ishan's phone, already open on `https://pinocchio-seal.vercel.app/xray`, brightness at full.
- Khetan's laptop open on `/register`.
- Open the Supabase dashboard 5 minutes before, so the free project is awake.
- A pen for the bonus round.

---

## 0:00 · THE HOOK: Manya (35 s)

*(No greeting and no "we are team…". Hand both certificates to the mentor before you say a word.)*

> **Manya:** One of these is fake.
>
> *(pause, let them look)*
>
> Take your time. Same college, same seal, same signature. Somebody changed **one number** on one of them.
>
> *(let them guess; most people point at the wrong one or shrug)*
>
> Right now, a recruiter or a scholarship office has the same problem you do. They look at paper and they trust it. **Paper can lie.**
>
> We built the thing that can tell.

**Cue:** Manya turns to Ishan. "Ishan, which one?"

---

## 0:35 · THE REVEAL: Ishan (70 s)

> **Ishan:** One photo.
>
> *(Photograph certificate A. Hold the phone up to the mentor while it runs.)*
>
> *(If A is genuine: green, every field matches.)* A matches everything the college signed.
>
> *(Photograph B.)*
>
> *(Wait for the red box to land, then point at it.)* **There.** Printed SGPA: 9.99. The college sealed 9.90. It doesn't just say "fake". It shows you **which line** was changed. And see that red line growing out of the field? *(beat)* That's Pinocchio's nose.
>
> Here's how. The QR in the corner is not a link. It **is** the certificate: every mark, signed by the college with the same kind of signature that secures your phone's software updates. The app reads the printed text, compares it with the signed values, and the math gives the verdict.
>
> **AI reads. Math decides.** The AI never sees the real answer and never gives the verdict. If the photo is blurry, it doesn't guess. It says "Can't tell, retake". *(Optional: tilt the phone and blur a shot to show the amber result.)*

**Cue:** Ishan: "So what stops someone from just faking the QR too? Khetan."

---

## 1:45 · WHY YOU CAN'T BEAT IT: Harshit Khetan (60 s)

> **Khetan:** That's the first thing everyone tries.
>
> **Copy the QR from a real certificate?** Then it carries the real marks, and every number you changed lights up red.
>
> **Make your own QR?** You'd need the college's secret key. It lives only on our server. The browser never sees it.
>
> **Edit a QR's contents?** The signature breaks, and the app tells you it isn't sealed by any college we trust.
>
> **So: forge the pixels all you want. You can't forge the math.**
>
> *(Turn the laptop to the mentor.)* Every certificate also goes into a **public register**, a hash chain. Each entry locks the one before it, and your device re-checks the whole chain. You don't have to trust our server.
>
> And we designed for privacy. Checking a certificate **never tells our server whose certificate you checked**. The app downloads the whole register and looks it up on your phone.

**Cue:** Khetan nods to Manya.

---

## 2:45 · THE CLOSE: Manya (40 s)

> **Manya:** Today, checking a marksheet means emailing a college and waiting. So most people don't check.
>
> With Pinocchio, the college adds one QR. The checker needs **only a phone camera**. It works on paper, the format the whole country already uses.
>
> *(Pick up the forged certificate.)*
>
> You couldn't find the lie. **Our phone found it in seconds, and pointed to the exact line.**
>
> Paper can lie. **Pinocchio can tell.**

*(Stop. Don't add "any questions?". Let the silence land; they will ask.)*

---

## Bonus round (only if the mentor is engaged and time is left)

> **Ishan:** Want to try to beat it? Take this pen and change any one number.

⚠️ **Rehearse this before you offer it.** Our tests so far used a digitally altered certificate and a photo of a screen. A pen change on real printed paper hasn't been photographed and checked yet. Do one pen test at the table before the mentor visit. If it doesn't come back red, **skip the bonus round**.

---

## Lines to have ready (short, confident answers)

| They ask | You say |
|---|---|
| "What if the AI misreads?" | "Then it says *Can't tell, retake*. It never guesses 'forged'. We caught that case ourselves with blurred photos and fixed it." |
| "Why not just look up the ID in a database?" | "Then the server learns who's being checked. Also, the paper has to say the right thing, not just the ID. We check every printed field." |
| "Copy the whole real certificate?" | "Then it's a true copy with the real marks. Nothing was forged, and the seal says whose it is." |
| "Is it built or slides?" | "It's live on our domain right now. You just watched it." |
| "What's next?" | "Mail Seal: the same idea for offer letters, using email signatures (DKIM). After that, revocation and an offline mode." |
| "Would colleges adopt it?" | "They add one QR to a template they already print. No new hardware, and no app for the checker." |

## Proof points (all run by us today; use any of them)

- On the live site with the real reader, the genuine certificate gives **GENUINE, 8 of 8 fields**. The forged one gives **FORGED: "SGPA: printed 9.99. Sealed 9.90."**
- A very blurry photo gives **CAN'T TELL**, never a false "forged".
- The public register on the live site holds **8 entries** and the chain verifies.
- **109 automated tests** pass, along with typecheck and lint.

## Never say

- "100% secure", "unforgeable", "authentic". Say **"matches what the college signed"**.
- That Mail Seal, revocation or offline mode work. They don't yet.
- Any statistic about how many fake certificates exist. We have no sourced number.

## Delivery rules

1. **The mentor holds the paper. Ishan holds the phone.** The mentor should feel the guess fail in their own hands.
2. **Silence after "One of these is fake."** Count to three. The pause is the hook.
3. **Point at the red box with your finger.** Don't describe it; show it.
4. **If the Wi-Fi or camera fails:** "Live demos, right?" Then show the backup screenshots or video at once. Retry once at most.
5. **Rehearse twice with a timer.** Cut Khetan's register paragraph first if you're over 3:30.
