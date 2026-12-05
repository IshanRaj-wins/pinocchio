// Spike for Ishan (not shipped): finds the QR in a photo jsQR misses whole. Run from the repo root: node docs/agent/handoff/khetan-qr-spike.cjs <photo>
const { createRequire } = require("module");
const req = createRequire(require("path").resolve("package.json"));
const sharp = req("sharp"); const jsQR = req("jsqr");
const F = process.argv[2];
// 3x3 box blur on grey values in RGBA, plain JS so the same code runs on a browser ImageData
function blur(d, w, h) {
  const out = new Uint8ClampedArray(d.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, n = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const k = (Y * w + X) * 4; s += 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2]; n++;
    }
    const k = (y * w + x) * 4; out[k] = out[k + 1] = out[k + 2] = s / n; out[k + 3] = 255;
  }
  return out;
}
// windows ranked by local edge energy: a QR has far more strong edges than text or paper
async function windows(img, W, H, frac) {
  const sw = 300, sc = sw / W, sh = Math.round(H * sc);
  const g = await sharp(img).resize(sw, sh).grayscale().raw().toBuffer();
  const side = Math.round(frac * Math.min(W, H) * sc), step = Math.max(1, Math.round(side / 5));
  const list = [];
  for (let y = 0; y + side <= sh; y += step) for (let x = 0; x + side <= sw; x += step) {
    let e = 0;
    for (let j = y; j < y + side - 1; j++) for (let i = x; i < x + side - 1; i++) {
      const k = j * sw + i; const dx = Math.abs(g[k] - g[k + 1]), dy = Math.abs(g[k] - g[k + sw]);
      if (dx > 40) e++; if (dy > 40) e++;
    }
    list.push({ e, left: Math.round(x / sc), top: Math.round(y / sc), size: Math.min(Math.round(side / sc), W, H) });
  }
  list.sort((a, b) => b.e - a.e);
  const picked = [];
  for (const c of list) if (picked.every(p => Math.abs(p.left - c.left) > c.size / 4 || Math.abs(p.top - c.top) > c.size / 4)) { picked.push(c); if (picked.length === 3) break; }
  return picked;
}
(async () => {
  const img = await sharp(F).rotate().png().toBuffer();
  const { width: W, height: H } = await sharp(img).metadata();
  const t0 = Date.now(); let tries = 0, hits = [];
  for (const frac of [0.3, 0.38, 0.48]) {
    for (const [n, w] of (await windows(img, W, H, frac)).entries()) {
      const c = { left: Math.min(w.left, W - w.size), top: Math.min(w.top, H - w.size), width: w.size, height: w.size };
      for (const out of [400, 500, 600, 750]) {
        const { data, info } = await sharp(img).extract(c).resize(out, out).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        const raw = new Uint8ClampedArray(data), b1 = blur(raw, info.width, info.height);
        for (const [name, px] of [["raw", raw], ["blur1", b1], ["blur2", blur(b1, info.width, info.height)]]) {
          tries++;
          const r = jsQR(px, info.width, info.height, { inversionAttempts: "dontInvert" });
          if (r && r.data) hits.push({ try: tries, ms: Date.now() - t0, frac, rank: n, out, name, corner: [Math.round(r.location.topLeftCorner.x * w.size / out + c.left), Math.round(r.location.topLeftCorner.y * w.size / out + c.top)] });
        }
      }
    }
  }
  console.log("total tries", tries, "ms", Date.now() - t0, "hits", hits.length);
  for (const h of hits) console.log(JSON.stringify(h));
})();
