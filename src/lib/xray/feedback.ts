// Browser only: the stamp's "thunk" (Web Audio, no sound file) and a short vibration (Android;
// iOS Safari has no navigator.vibrate). Both are best-effort and never throw.
import type { Verdict } from "@/lib/seal";

let ctx: AudioContext | null = null;

/**
 * Call from the user's tap (choosing the photo): iOS only lets audio start inside a user gesture,
 * and the stamp lands seconds later, after the network read.
 */
export function primeAudio(): void {
  try {
    if (!ctx) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    ctx = null;
  }
}

/** A rubber stamp hitting paper: a low thump plus a short filtered noise burst. */
export function thunk(v: Verdict): void {
  try {
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime + 0.01;
    const loud = v === "FORGED" ? 0.9 : 0.6;

    const out = ctx.createGain();
    out.gain.value = loud;
    out.connect(ctx.destination);

    // body: a sine dropping 140 -> 55 Hz
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.12);
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(0.8, t + 0.005);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(og).connect(out);
    osc.start(t);
    osc.stop(t + 0.2);

    // slap: 60 ms of noise through a low-pass
    const len = Math.floor(ctx.sampleRate * 0.06);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++)
      d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 900;
    const ng = ctx.createGain();
    ng.gain.value = 0.35;
    noise.connect(lp).connect(ng).connect(out);
    noise.start(t);
  } catch {
    /* sound is decoration only */
  }
}

/** FORGED: a hard double buzz. GENUINE: one short tick. Others: nothing. */
export function buzz(v: Verdict): void {
  try {
    if (typeof navigator === "undefined" || !("vibrate" in navigator)) return;
    if (v === "FORGED") navigator.vibrate([60, 40, 120]);
    else if (v === "GENUINE") navigator.vibrate(25);
  } catch {
    /* haptics are decoration only */
  }
}
