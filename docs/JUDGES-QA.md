# Judges' Q&A: Pinocchio

**How to use this:** each answer is two layers. **Say** is the 1–2 sentence answer you speak first. **If they push** is the detail, only if they ask a follow-up. Answer, then stop talking.

**Who takes what:** Ishan takes crypto, X-Ray and AI questions. Khetan takes issuing, the register, Mail Seal and security. Manya takes the problem, users, business and scope questions.

**Three lines to fall back on:**
- "AI reads. Math decides."
- "It never guesses forged: if it can't read a field, it says *can't tell, retake*."
- "It shows the paper matches what the college signed, not that the marks were earned."

---

## 1. The idea

**What is it, in one line?**
Say: A college signs each certificate's fields and prints the signature as a QR code. One phone photo of the paper then shows exactly which printed field doesn't match what was signed.

**What's actually new here? Signed QR codes already exist.**
Say: Signed QRs only tell you what the paper *should* say, and a human still has to compare it line by line. We read the printed text from the same photo, compare every field, and draw a red box on the one that was changed.
If they push: The QR is also the ruler. Its four corners give us the page's geometry (a homography), so we know where every printed field sits on the photo without asking an AI for box positions.

**Isn't this just DigiLocker?**
Say: DigiLocker shows a record exists if the holder shares it online. We check the paper in your hand, offline, and point at the changed line. A college can use both.

**Why not just scan the QR and compare by eye?**
Say: You can, and the Quick Check page shows exactly that, with no app. But people don't compare eight fields carefully at a hostel desk or an HR counter. X-Ray does the comparison and points at the line.

**Who is the user?**
Say: Anyone who receives a paper certificate: HR teams, hostel wardens, admissions offices, scholarship desks. The college is the issuer. The student just carries the paper.

---

## 2. Security and crypto

**What signature scheme do you use?**
Say: Ed25519. The college's secret key lives only in the server's environment. The public keys are pinned in the app.
If they push: The seal is the canonical JSON of the fields plus a 64-byte signature, base64url-encoded into the QR. The format is checked against 16 reference test vectors.

**Can someone forge a QR?**
Say: Not without the college's secret key. Change one character in the QR and the signature fails. The page then says it's not sealed.

**What if someone photocopies a genuine certificate?**
Say: Then it's a true copy with the real marks. Nothing was forged, and the seal still says whose certificate it is. We don't claim to detect copies, and we say so on the site.

**What if someone pastes a real QR onto a fake certificate?**
Say: That's exactly the attack X-Ray catches. The QR says SGPA 7.20, the paper says 9.20, and we draw the red box on that field.

**What if the college's key leaks?**
Say: Every seal names the key that made it. The college revokes the key and issues with a new one. The public register shows any certificate that was issued off the books.

**Can a certificate be cancelled?**
Say: Yes. Revocation is live on the public register today.
If they push (be honest): Right now the register page shows the revocation. The X-Ray and Quick Check verdicts don't look it up yet. That's the next step.

**How do I know the register itself wasn't edited?**
Say: Each entry carries the hash of the one before it, and your browser recomputes the whole chain. Editing, removing or reordering an entry breaks it.
If they push: A hash chain can't prove nobody rebuilt the whole list. For that you save the head hash and compare it later. The page says this.

**Could someone just make their own "Pinocchio" site?**
Say: Every printed certificate says "Verify only at pinocchio-seal.vercel.app", and the verifier only trusts the keys it has pinned. A fake site would have to be visited deliberately.

**What stops someone from spamming your signing API?**
Say: Signing and revoking need the college's passcode, checked on the server. Every API route is also rate-limited per IP.

---

## 3. The AI part

**What if the AI misreads?**
Say: It says *can't tell, retake*. It never guesses "forged". We check the photo's sharpness before it reads anything.
If they push: The model's confidence was always 1.0 in our tests, even on blurred text, so we don't trust it. We measure how blurred the printed edges are ourselves, and refuse to read above a threshold.

**Does the AI decide the verdict?**
Say: No. The AI only reads the printed text. A plain comparison against the signed values decides. **AI reads, math decides.**

**Couldn't the AI be fooled into saying "genuine"?**
Say: The model is told only the field *names*, never the sealed values, so it can't be steered towards the right answer. It reports what it sees, and the maths compares.

**Which model? What does it cost?**
Say: Google Gemini reads the text on the server. If it's unavailable, or there's no network, tesseract.js reads it on the phone. Signing has no per-use cost.

**Does it work offline?**
Say: Yes, once the page has been opened online. The QR check, the text reading and the verdict all run on the phone.
If they push (be honest): We tested offline in a desktop browser. We haven't rehearsed airplane mode on a real phone.

---

## 4. Privacy

**Do you store student data?**
Say: No names on our server. The register holds only certificate numbers, times and hashes. The certificate page is drawn from the seal in the link itself.

**Where does the photo go?**
Say: Only to read the text, and we say so on the page. Without a network it never leaves the phone.

**Do you know which certificate someone checked?**
Say: No. The seal sits in the part of the link browsers never send to a server. To check the register, the page downloads the whole list, so we're never asked about one certificate.

---

## 5. Mail Seal

**How does the email check work?**
Say: Companies' mail servers already sign every email (DKIM). You drop the original .eml file, and we check that signature against the sender's public key in DNS. The verdict is unchanged, changed, wrong signer, or can't tell.

**Why not a screenshot or a forwarded email?**
Say: A screenshot has no signature, and forwarding can rewrite the message. Only the original file can be checked, and the page says so.

**What about lookalike domains, like inf0sys.com?**
Say: We flag them as lookalikes. We don't claim to rule out every fake domain.

---

## 6. The college side (new today)

**How does a college issue certificates?**
Say: The college portal: enter the class's marks, or paste them from Excel. SGPA and pass/fail are worked out on the page, and each student's certificate is signed and listed in one go. There's also an admin page with every tool and the register.
If they push: Only the fields printed on the certificate are sealed. Subject marks are only used to work out the SGPA and aren't stored.

**Would colleges actually adopt it?**
Say: It's one QR on a template they already print. No new hardware, and nothing for the checker to install.

**What about certificates printed in the past?**
Say: They have no seal, so we can't check them, and the page says "not sealed". This protects certificates from the day a college starts.

**What about other certificate types?**
Say: Today, a semester marks card. The template system is per layout, so a degree or experience letter is a new template, not new code. That's on the roadmap, not live.

---

## 7. Business and scope

**Who pays?**
Say: Checking is free, forever. Colleges and HR firms would pay for scale: bulk issuing, key custody, batch checks. It's a proposed model; we haven't sold it yet.

**Has this been done at scale anywhere?**
Say: The same idea, a signed QR on a certificate, was used for about a billion CoWIN vaccine certificates in India and over two billion EU COVID certificates. We add the photo check that points at the changed field.
(Sources: FACTS.md rows 9 and 10.)

**How big is the market?**
Say: We haven't sized it, so we won't quote a number. The problem is real: forged marksheets sell for ₹10–15k (Kanpur bust, June 2026).

---

## 8. "Is it real?"

**Is this built, or just slides?**
Say: Live on our domain. You just watched it. Scan the QR on the last slide, or open pinocchio-seal.vercel.app.

**What did you measure?**
Say: 4.8 seconds from photo to verdict on a pen forgery on real paper, and 8 of 8 fields correct on the clean print, in one test each on the live site. 206 automated tests pass, including the 16 reference seal vectors.
(Don't round these up or add new numbers. Sources: FACTS.md rows 5 and 6.)

**What doesn't work yet?**
Say it plainly; judges respect it:
- X-Ray and Quick Check don't yet look up revocations (the register page does).
- Airplane mode and tilted photos haven't been rehearsed on a real phone.
- Only one certificate template (the marks card).
- Rate limits are per server instance: a speed bump, not a wall.

**What's the stack?**
Say: Next.js 16 on Vercel, Supabase Postgres for the register, Ed25519 via @noble/curves, jsQR, tesseract.js on the device, Gemini on the server, and mailauth for DKIM.

---

## Never say

- "100% secure", "unforgeable", "authentic". Say **"matches what the college signed"**.
- A market size or revenue number.
- That anything marked NEXT or LATER on the scope slide works today.
- That airplane mode works on a phone, unless you saw it work in rehearsal.
- "The AI detects forgeries." The AI only reads. The comparison detects.
