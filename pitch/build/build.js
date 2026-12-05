// Pinocchio judges' deck (8 slides). Rebuild: node pitch/build/build.js
// Look: "security print" (docs/DESIGN.md): warm paper, one deep ink, seal red only for forgery.
// Every number on a slide has a row in docs/FACTS.md.
const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");
const sharp = require("sharp");
const QRCode = require(path.join(__dirname, "../../node_modules/qrcode"));

const ROOT = path.join(__dirname, "../..");
const OUT = process.env.DECK_OUT || path.join(ROOT, "pitch/Pinocchio-Deck.pptx");
const ASSETS = path.join(__dirname, "assets");
fs.mkdirSync(ASSETS, { recursive: true });

// ---------- tokens ----------
const K = {
  paper: "F3EFE6",
  paper2: "E8E1D2",
  paper3: "FFFDF8",
  ink: "14213D",
  ink2: "3B4A6B",
  ink3: "6B7590",
  seal: "B3261E",
  sealTint: "F6E4E1",
  verified: "1E6B47",
  caution: "A86A12",
  uv: "3D2C8D",
};
// light accents for the dark (INK) slides
const D = {
  pink: "E9B9B3",
  mute: "AEB6C9",
  soft: "D5DAE6",
  rule: "5A6688",
  red: "F0877C",
  green: "7FD1A3",
};
const F = {
  display: "Bodoni MT",
  body: "Franklin Gothic Book",
  cond: "Franklin Gothic Medium Cond",
  mono: "Consolas",
};
const W = 13.333,
  H = 7.5,
  M = 0.6;

// ---------- generated assets ----------
function hypotrochoid(R, r, d, scale, cx, cy, rot = 0, steps = 2400) {
  const turns = r / gcd(R, r);
  let p = "";
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2 * turns;
    let x = (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t);
    let y = (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t);
    const c = Math.cos(rot),
      s = Math.sin(rot);
    [x, y] = [x * c - y * s, x * s + y * c];
    p +=
      (i ? "L" : "M") +
      (cx + x * scale).toFixed(1) +
      "," +
      (cy + y * scale).toFixed(1);
  }
  return p;
}
function gcd(a, b) {
  return b ? gcd(b, a % b) : a;
}

async function rosette(file, color, opacity, size = 1400) {
  const c = size / 2;
  const layers = [
    [96, 35, 52, 5.6, 0],
    [96, 35, 44, 5.6, 0.05],
    [80, 31, 60, 6.0, 0.1],
    [72, 27, 40, 6.4, 0.2],
    [60, 23, 30, 6.2, 0.3],
    [50, 17, 26, 5.0, 0.4],
  ];
  const paths = layers
    .map(
      ([R, r, d, s, rot]) =>
        `<path d="${hypotrochoid(R, r, d, s, c, c, rot)}" fill="none" stroke="#${color}" stroke-width="1.4"/>`,
    )
    .join("");
  const rings = [0.47, 0.475, 0.49]
    .map(
      (f) =>
        `<circle cx="${c}" cy="${c}" r="${size * f}" fill="none" stroke="#${color}" stroke-width="1.2"/>`,
    )
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><g opacity="${opacity}">${paths}${rings}</g></svg>`;
  await sharp(Buffer.from(svg)).png().toFile(file);
}

async function waveBand(file, color, opacity, w = 2400, h = 260) {
  let paths = "";
  for (let k = 0; k < 14; k++) {
    let p = "";
    for (let x = 0; x <= w; x += 4) {
      const y =
        h / 2 +
        Math.sin(x / 38 + k * 0.45) * (h * 0.32) * Math.cos(x / 410 + k * 0.12);
      p += (x ? "L" : "M") + x + "," + y.toFixed(1);
    }
    paths += `<path d="${p}" fill="none" stroke="#${color}" stroke-width="1.1"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><g opacity="${opacity}">${paths}</g></svg>`;
  await sharp(Buffer.from(svg)).png().toFile(file);
}

async function grain(file, hex, amp, w = 1600, h = 900) {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const buf = Buffer.alloc(w * h * 3);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < w * h; i++) {
    const n = (rnd() - 0.5) * amp + (rnd() < 0.004 ? -amp : 0);
    buf[i * 3] = clamp(r + n);
    buf[i * 3 + 1] = clamp(g + n);
    buf[i * 3 + 2] = clamp(b + n * 1.1);
  }
  await sharp(buf, { raw: { width: w, height: h, channels: 3 } })
    .png()
    .toFile(file);
}
const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));

async function buildAssets() {
  const a = (n) => path.join(ASSETS, n);
  await grain(a("paper.png"), K.paper, 10);
  await grain(a("ink.png"), K.ink, 8);
  await rosette(a("rosette-ink.png"), K.ink, 0.16);
  await rosette(a("rosette-paper.png"), K.paper, 0.13);
  await waveBand(a("band-ink.png"), K.ink, 0.14);
  await waveBand(a("band-paper.png"), K.paper, 0.12);
  // Real prod screenshot (5 Dec 2026, live Gemini read): FORGED on SGPA 9.99 vs sealed 9.90.
  const shot = path.join(ROOT, ".playwright-mcp/prod-cert-forged-p4.png");
  await sharp(shot)
    .extract({ left: 0, top: 112, width: 2040, height: 1330 })
    .png()
    .toFile(a("xray-forged.png"));
  await QRCode.toFile(a("qr-live.png"), "https://pinocchio-seal.vercel.app", {
    margin: 0,
    width: 600,
    color: { dark: "#" + K.ink, light: "#" + K.paper3 },
    errorCorrectionLevel: "M",
  });
  return a;
}

// ---------- helpers ----------
const tx = (s, text, o) =>
  s.addText(text, {
    isTextBox: true,
    margin: 0,
    fontFace: F.body,
    color: K.ink,
    valign: "top",
    ...o,
  });
const mono = (s, text, o) => tx(s, text, { fontFace: F.mono, ...o });
const label = (s, text, o) =>
  tx(s, text, {
    fontFace: F.cond,
    charSpacing: 2,
    fontSize: 11,
    color: K.ink2,
    ...o,
  });
const shadow = () => ({
  type: "outer",
  color: "14213D",
  opacity: 0.18,
  blur: 14,
  offset: 4,
  angle: 90,
});

function exhibit(s, n, title, dark = false) {
  mono(s, `EXHIBIT ${String(n).padStart(2, "0")} / 08  ·  ${title}`, {
    x: M,
    y: 0.32,
    w: 8,
    h: 0.25,
    fontSize: 10,
    charSpacing: 2,
    color: dark ? "AEB6C9" : K.ink3,
  });
  mono(s, "FORM P-1  ·  SPECIMEN", {
    x: W - M - 4,
    y: 0.32,
    w: 4,
    h: 0.25,
    fontSize: 10,
    charSpacing: 2,
    align: "right",
    color: dark ? "AEB6C9" : K.ink3,
  });
}

// perforation: dashed rule with half-circle notches at both ends
function perforation(s, x, y, w, dark = false) {
  const col = dark ? "5A6688" : K.ink3;
  s.addShape("line", {
    x,
    y,
    w,
    h: 0,
    line: { color: col, width: 0.75, dashType: "dash" },
  });
  for (const cx of [x - 0.09, x + w - 0.09])
    s.addShape("ellipse", {
      x: cx,
      y: y - 0.09,
      w: 0.18,
      h: 0.18,
      fill: { color: dark ? K.ink : K.paper },
      line: { color: col, width: 0.75 },
    });
}

function microtext(s, dark = false) {
  const unit =
    "PINOCCHIO SEAL V1 · ED25519 · KEY BMSCE-2026 19D5 68DB · VERIFY ONLY AT PINOCCHIO-SEAL.VERCEL.APP · ";
  mono(s, unit.repeat(3).slice(0, 172), {
    x: M,
    y: H - 0.36,
    w: W - 2 * M - 0.9,
    h: 0.16,
    fontSize: 6.5,
    charSpacing: 1,
    color: dark ? "4A5679" : "A9AFBF",
    fit: "none",
    wrap: false,
  });
}

// rubber stamp (native, rotated)
function stamp(s, { x, y, w, h, word, sub, color, rotate = -7, size = 40 }) {
  s.addShape("rect", {
    x,
    y,
    w,
    h,
    rotate,
    fill: { type: "none" },
    line: { color, width: 3.5 },
  });
  s.addShape("rect", {
    x: x + 0.08,
    y: y + 0.08,
    w: w - 0.16,
    h: h - 0.16,
    rotate,
    fill: { type: "none" },
    line: { color, width: 1.25 },
  });
  tx(
    s,
    [
      {
        text: word,
        options: {
          fontFace: F.display,
          fontSize: size,
          bold: true,
          color,
          charSpacing: 4,
          breakLine: true,
        },
      },
      {
        text: sub,
        options: {
          fontFace: F.cond,
          fontSize: Math.round(size * 0.3),
          color,
          charSpacing: 3,
        },
      },
    ],
    {
      x,
      y: y + 0.02,
      w,
      h,
      rotate,
      align: "center",
      valign: "middle",
      transparency: 8,
    },
  );
}

// ---------- deck ----------
(async () => {
  const a = await buildAssets();
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.title = "Pinocchio: Paper can lie. Pinocchio can tell.";
  pres.author = "Team Pinocchio";
  pres.theme = { headFontFace: F.display, bodyFontFace: F.body };

  pres.defineSlideMaster({
    title: "PAPER",
    background: { path: a("paper.png") },
    slideNumber: {
      x: W - M - 0.6,
      y: H - 0.42,
      w: 0.6,
      h: 0.2,
      fontFace: F.mono,
      fontSize: 8,
      color: K.ink3,
      align: "right",
    },
  });
  pres.defineSlideMaster({ title: "INK", background: { path: a("ink.png") } });

  const NOTES = [];

  // ===== 1 · TITLE =====
  {
    const s = pres.addSlide({ masterName: "PAPER" });
    s.addImage({
      path: a("rosette-ink.png"),
      x: 7.35,
      y: -1.2,
      w: 7.6,
      h: 7.6,
    });
    s.addImage({ path: a("band-ink.png"), x: 0, y: 6.45, w: W, h: 0.8 });
    exhibit(s, 1, "THE CLAIM");

    label(s, "ACM BMSCE HACKATHON  ·  TRACK 2 · PS04 DOCUMENT AUTHENTICITY", {
      x: M,
      y: 1.15,
      w: 7.5,
      h: 0.3,
      fontSize: 12,
      color: K.ink2,
    });
    tx(
      s,
      [
        { text: "Paper can lie.", options: { breakLine: true } },
        { text: "Pinocchio", options: { italic: true, breakLine: true } },
        { text: "can tell." },
      ],
      {
        x: M - 0.04,
        y: 1.5,
        w: 7.2,
        h: 3.25,
        fontFace: F.display,
        fontSize: 72,
        lineSpacingMultiple: 0.9,
        color: K.ink,
      },
    );
    tx(
      s,
      "A signed QR seal on every certificate. One phone photo shows exactly which printed line was forged.",
      {
        x: M,
        y: 4.85,
        w: 6.6,
        h: 0.8,
        fontSize: 17,
        color: K.ink2,
        lineSpacingMultiple: 1.1,
      },
    );
    perforation(s, M, 5.85, 6.4);
    mono(s, "ISHAN  ·  HARSHIT KHETAN  ·  MANYA          05 DEC 2026", {
      x: M,
      y: 6.02,
      w: 6.6,
      h: 0.3,
      fontSize: 12,
      charSpacing: 1,
      color: K.ink,
    });

    // specimen field card with the "nose" (the only Pinocchio reference allowed)
    const cx = 7.85,
      cy = 2.0;
    s.addShape("rect", {
      x: cx,
      y: cy,
      w: 3.45,
      h: 2.85,
      fill: { color: K.paper3 },
      line: { color: K.ink, width: 0.75, transparency: 70 },
      shadow: shadow(),
    });
    mono(s, "STATEMENT OF GRADES  ·  BMSCE-2026-000002", {
      x: cx + 0.25,
      y: cy + 0.22,
      w: 3.1,
      h: 0.2,
      fontSize: 8,
      charSpacing: 1,
      color: K.ink3,
    });
    const rows = [
      ["Name", "Ishan"],
      ["USN", "1BM25CS144"],
      ["SGPA", "9.99"],
      ["Result", "PASS"],
    ];
    rows.forEach(([k, v], i) => {
      const ry = cy + 0.62 + i * 0.5;
      label(s, k.toUpperCase(), {
        x: cx + 0.25,
        y: ry + 0.1,
        w: 1.0,
        h: 0.25,
        fontSize: 10,
      });
      const forged = k === "SGPA";
      s.addShape("rect", {
        x: cx + 1.15,
        y: ry,
        w: 1.85,
        h: 0.42,
        fill: { color: forged ? K.sealTint : K.paper3 },
        line: { color: forged ? K.seal : K.verified, width: forged ? 2 : 1 },
      });
      tx(s, v, {
        x: cx + 1.27,
        y: ry + 0.06,
        w: 1.65,
        h: 0.3,
        fontSize: 15,
        bold: true,
        color: forged ? K.seal : K.ink,
        strike: forged ? "sngStrike" : undefined,
      });
    });
    // nose line grows out of the forged field to the sealed value
    const sy = cy + 0.62 + 2 * 0.5 + 0.21;
    s.addShape("line", {
      x: cx + 3.0,
      y: sy,
      w: 0.55,
      h: 0,
      line: { color: K.seal, width: 2.25, endArrowType: "oval" },
    });
    s.addShape("rect", {
      x: cx + 3.55,
      y: sy - 0.27,
      w: 1.33,
      h: 0.54,
      fill: { color: K.paper3 },
      line: { color: K.seal, width: 2 },
    });
    mono(s, "sealed 9.90", {
      x: cx + 3.55,
      y: sy - 0.27,
      w: 1.33,
      h: 0.54,
      fontSize: 13,
      bold: true,
      color: K.seal,
      align: "center",
      valign: "middle",
    });
    stamp(s, {
      x: 8.0,
      y: 5.05,
      w: 3.3,
      h: 1.0,
      word: "FORGED",
      sub: "DOES NOT MATCH THE SEAL",
      color: K.seal,
      rotate: -6,
      size: 34,
    });
    microtext(s);
    NOTES.push(
      "0:00-0:15 (15 s). Hand the judges the two identical-looking certificates before speaking. 'One of these is fake.' Pause three seconds. Paper can lie; Pinocchio can tell.",
    );
    s.addNotes(NOTES[NOTES.length - 1]);
  }

  // ===== 2 · PROBLEM =====
  {
    const s = pres.addSlide({ masterName: "PAPER" });
    exhibit(s, 2, "THE PROBLEM");
    tx(s, "The paper that decides your job is the easiest to fake", {
      x: M,
      y: 0.7,
      w: 11.5,
      h: 0.9,
      fontFace: F.display,
      fontSize: 36,
      color: K.ink,
    });

    const stats = [
      [
        "1,00,000",
        "fake certificates from about 22 universities, seized in one bust",
        "Kerala, Dec 2025 · Arab Times",
      ],
      [
        "9 in 10",
        "job seekers say they have met fake job offers",
        "Jul 2026 · Business Today",
      ],
      [
        "₹10–15k",
        "the street price of one forged marksheet",
        "Kanpur racket, Jun 2026 · ThePrint / PTI",
      ],
    ];
    stats.forEach(([big, what, src], i) => {
      const y = 1.95 + i * 1.55;
      tx(s, big, {
        x: M,
        y,
        w: 3.4,
        h: 1.0,
        fontFace: F.display,
        fontSize: 54,
        color: i === 0 ? K.seal : K.ink,
        valign: "middle",
      });
      tx(s, what, {
        x: 4.1,
        y: y + 0.12,
        w: 3.6,
        h: 0.65,
        fontSize: 16,
        color: K.ink,
      });
      mono(s, src, {
        x: 4.1,
        y: y + 0.8,
        w: 3.6,
        h: 0.22,
        fontSize: 10,
        color: K.ink3,
      });
      if (i < 2) perforation(s, M, y + 1.33, 7.1);
    });

    // how checking works today
    const px = 8.25,
      py = 1.95,
      pw = 4.48;
    s.addShape("rect", {
      x: px,
      y: py,
      w: pw,
      h: 3.55,
      fill: { color: K.paper3 },
      line: { color: K.ink, width: 0.75, transparency: 75 },
      shadow: shadow(),
    });
    label(s, "HOW A MARKSHEET GETS CHECKED TODAY", {
      x: px + 0.3,
      y: py + 0.25,
      w: pw - 0.6,
      h: 0.25,
      fontSize: 11,
    });
    const steps = [
      ["01", "Look at it", K.ink],
      ["02", "Email the college", K.ink],
      ["03", "Wait days for a reply", K.ink],
      ["04", "Most people just trust the paper", K.seal],
    ];
    steps.forEach(([n, t, c], i) => {
      const y = py + 0.7 + i * 0.68;
      mono(s, n, {
        x: px + 0.3,
        y: y + 0.04,
        w: 0.45,
        h: 0.3,
        fontSize: 13,
        color: K.ink3,
      });
      tx(s, t, {
        x: px + 0.85,
        y,
        w: pw - 1.1,
        h: 0.4,
        fontSize: 18,
        color: c,
        bold: i === 3,
      });
      if (i < 3)
        s.addShape("line", {
          x: px + 0.45,
          y: y + 0.38,
          w: 0,
          h: 0.28,
          line: { color: K.ink3, width: 0.75, dashType: "sysDot" },
        });
    });
    tx(
      s,
      [
        {
          text: "Nov 2025, Bengaluru: ",
          options: { bold: true, color: K.ink },
        },
        {
          text: "an engineer made realistic fake PAN and Aadhaar cards with an AI image model. Checking paper by eye is over.",
          options: { color: K.ink2 },
        },
      ],
      { x: px, y: 5.75, w: pw, h: 0.8, fontSize: 14 },
    );
    mono(s, "Deccan Herald, Nov 2025", {
      x: px,
      y: 6.6,
      w: pw,
      h: 0.2,
      fontSize: 10,
      color: K.ink3,
    });
    microtext(s);
    NOTES.push(
      "0:15-0:40 (25 s). Three sourced numbers (docs/FACTS.md): a lakh fake certificates in one bust, 9 in 10 job seekers meet fake offers, a forged marksheet costs 10-15 thousand rupees. Today checking means emailing the college and waiting, so most people never check. AI image models now beat the human eye.",
    );
    s.addNotes(NOTES[NOTES.length - 1]);
  }

  // ===== 3 · INNOVATION + SOLUTION =====
  {
    const s = pres.addSlide({ masterName: "PAPER" });
    exhibit(s, 3, "THE INVENTION");
    tx(s, "One photo. The forged line turns red.", {
      x: M,
      y: 0.7,
      w: 11.5,
      h: 0.9,
      fontFace: F.display,
      fontSize: 36,
      color: K.ink,
    });

    // real product screenshot
    const ix = M,
      iy = 1.8,
      iw = 6.55,
      ih = iw * (1330 / 2040);
    s.addShape("rect", {
      x: ix - 0.08,
      y: iy - 0.08,
      w: iw + 0.16,
      h: ih + 0.16,
      fill: { color: K.paper3 },
      line: { color: K.ink, width: 0.75, transparency: 70 },
      shadow: shadow(),
    });
    s.addImage({
      path: a("xray-forged.png"),
      x: ix,
      y: iy,
      w: iw,
      h: ih,
      altText:
        "Pinocchio X-Ray on the live site: FORGED, SGPA printed 9.99, sealed 9.90, red box on the changed field",
    });
    mono(s, "LIVE SITE · REAL AI READ · 5 DEC 2026 · NOT A MOCK", {
      x: ix,
      y: iy + ih + 0.18,
      w: iw,
      h: 0.22,
      fontSize: 10,
      charSpacing: 1,
      color: K.ink3,
    });

    const rx = 7.65,
      rw = W - M - rx;
    const steps = [
      [
        "SIGN",
        "The college signs every printed field into a QR seal (Ed25519). The QR is the certificate.",
      ],
      ["SNAP", "Anyone photographs the paper. Any phone, no app to install."],
      [
        "SEE",
        "Math compares print against seal, field by field. The changed one gets a red box.",
      ],
    ];
    steps.forEach(([k, t], i) => {
      const y = 1.8 + i * 1.05;
      tx(s, String(i + 1).padStart(2, "0"), {
        x: rx,
        y: y - 0.05,
        w: 0.75,
        h: 0.6,
        fontFace: F.display,
        fontSize: 32,
        color: K.seal,
      });
      label(s, k, {
        x: rx + 0.8,
        y,
        w: rw - 0.8,
        h: 0.25,
        fontSize: 12,
        color: K.ink,
      });
      tx(s, t, {
        x: rx + 0.8,
        y: y + 0.27,
        w: rw - 0.8,
        h: 0.7,
        fontSize: 14,
        color: K.ink2,
      });
    });
    perforation(s, rx, 5.05, rw);
    label(s, "WHAT NOBODY ELSE DOES", {
      x: rx,
      y: 5.25,
      w: rw,
      h: 0.25,
      fontSize: 11,
    });
    const inv = [
      ["QR as a ruler", "it maps each field on a tilted photo"],
      ["AI reads, math decides", "the AI never sees the answer"],
      ["Works in airplane mode", "an OCR engine runs on the phone"],
      ["Mail Seal", "proves an emailed offer letter was not edited"],
    ];
    inv.forEach(([h, d], i) => {
      const col = i % 2,
        row = Math.floor(i / 2);
      const x = rx + col * (rw / 2 + 0.05),
        y = 5.6 + row * 0.62;
      tx(
        s,
        [
          { text: h, options: { bold: true, color: K.ink, breakLine: true } },
          { text: d, options: { color: K.ink2 } },
        ],
        { x, y, w: rw / 2 - 0.1, h: 0.58, fontSize: 11.5 },
      );
    });
    microtext(s);
    NOTES.push(
      "0:40-1:00 (20 s). The idea in one breath: the college signs every printed field into the QR; anyone takes one photo; math compares print with seal and the changed line turns red. AI only reads the text; it never sees the answer. Then: 'Let us show you.' Go to the demo slide.",
    );
    s.addNotes(NOTES[NOTES.length - 1]);
  }

// ===== 4 · LIVE DEMO (stays on screen while the phone runs) =====
{
  const s = pres.addSlide({ masterName: "INK" });
  s.addImage({
    path: a("rosette-paper.png"),
    x: 8.4,
    y: -2.3,
    w: 6.6,
    h: 6.6,
  });
  exhibit(s, 4, "THE DEMO", true);
  label(s, "LIVE  ·  ON PAPER YOU CAN HOLD  ·  ON A NORMAL PHONE", {
    x: M,
    y: 1.25,
    w: 8,
    h: 0.25,
    fontSize: 12,
    color: D.pink,
  });
  tx(
    s,
    [
      { text: "Don't trust the slides.", options: { breakLine: true } },
      { text: "Watch the phone.", options: { italic: true } },
    ],
    {
      x: M - 0.04,
      y: 1.6,
      w: 9,
      h: 1.95,
      fontFace: F.display,
      fontSize: 60,
      lineSpacingMultiple: 0.92,
      color: K.paper3,
    },
  );

  const beats = [
    [
      "Change one mark with a pen",
      "FORGED",
      "a red box on that line, the sealed value beside it",
      D.red,
    ],
    [
      "Photograph the untouched copy",
      "GENUINE",
      "every field matches what the college signed",
      D.green,
    ],
    [
      "Scan the QR with the normal camera",
      "QUICK CHECK",
      "no app; the seal never reaches a server",
      D.pink,
    ],
    [
      "Airplane mode, same forged page",
      "STILL FORGED",
      "the photo never leaves the phone",
      D.red,
    ],
    [
      "Drop in an edited offer email",
      "EDITED",
      "Mail Seal reads the email's own signature",
      D.red,
    ],
  ];
  const cw = (W - 2 * M) / beats.length;
  beats.forEach(([act, word, see, c], i) => {
    const x = M + i * cw;
    mono(s, String(i + 1).padStart(2, "0"), {
      x,
      y: 3.95,
      w: 0.6,
      h: 0.3,
      fontSize: 13,
      color: D.mute,
    });
    s.addShape("line", {
      x,
      y: 4.32,
      w: cw - 0.3,
      h: 0,
      line: { color: i === 0 ? D.pink : D.rule, width: i === 0 ? 2 : 1 },
    });
    tx(s, act, {
      x,
      y: 4.48,
      w: cw - 0.3,
      h: 0.75,
      fontSize: 15.5,
      color: K.paper3,
    });
    tx(s, word, {
      x,
      y: 5.28,
      w: cw - 0.2,
      h: 0.35,
      fontFace: F.cond,
      fontSize: 16,
      bold: true,
      charSpacing: 2,
      color: c,
    });
    tx(s, see, {
      x,
      y: 5.66,
      w: cw - 0.35,
      h: 0.7,
      fontSize: 12,
      color: D.soft,
    });
  });
  perforation(s, M, 6.55, W - 2 * M, true);
  mono(s, "pinocchio-seal.vercel.app/xray", {
    x: M,
    y: 6.72,
    w: 6,
    h: 0.28,
    fontSize: 13,
    color: D.pink,
  });
  NOTES.push(
    "1:00-3:20 (2 min 20 s). THE DEMO. Leave this slide up; everyone watches the phone (mirrored if a projector cable is there). Beats 1-2 are the must-do; 3-5 only if time allows. Full words and backups in docs/PITCH-SCRIPT.md.",
  );
  s.addNotes(NOTES[NOTES.length - 1]);
}

  // ===== 5 · ARCHITECTURE =====
  {
    const s = pres.addSlide({ masterName: "PAPER" });
    exhibit(s, 5, "HOW IT WORKS");
    tx(s, "The verdict is computed on the checker's phone", {
      x: M,
      y: 0.7,
      w: 11.5,
      h: 0.9,
      fontFace: F.display,
      fontSize: 36,
      color: K.ink,
    });

    const node = (x, y, w, h, head, body, o = {}) => {
      s.addShape("rect", {
        x,
        y,
        w,
        h,
        fill: { color: o.fill || K.paper3 },
        line: { color: o.line || K.ink, width: o.lw || 1 },
      });
      label(s, head, {
        x: x + 0.15,
        y: y + 0.13,
        w: w - 0.3,
        h: 0.25,
        fontSize: 11.5,
        color: o.head || K.ink,
      });
      tx(s, body, {
        x: x + 0.15,
        y: y + 0.42,
        w: w - 0.3,
        h: h - 0.5,
        fontSize: 12.5,
        color: o.text || K.ink2,
      });
    };
    const arrow = (x, y, w, h, col = K.ink) =>
      // negative sizes corrupt the file for PowerPoint: normalise and flip instead
      s.addShape("line", {
        x: w < 0 ? x + w : x,
        y: h < 0 ? y + h : y,
        w: Math.abs(w),
        h: Math.abs(h),
        flipH: w < 0,
        flipV: h < 0,
        line: { color: col, width: 1.5, endArrowType: "triangle" },
      });

    // issuer column
    label(s, "COLLEGE (ISSUER)", {
      x: M,
      y: 1.65,
      w: 2.7,
      h: 0.25,
      fontSize: 11,
      color: K.ink3,
    });
    node(M, 1.95, 2.6, 0.95, "ISSUE CONSOLE", "types the marks once");
    arrow(M + 1.3, 2.9, 0, 0.3);
    node(
      M,
      3.2,
      2.6,
      1.15,
      "SIGN SERVER",
      "Ed25519 secret key lives only in the server env",
      { fill: K.ink, line: K.ink, head: K.paper3, text: "D5DAE6" },
    );
    arrow(M + 1.3, 4.35, 0, 0.3);
    node(M, 4.65, 2.6, 1.0, "PUBLIC REGISTER", "hash chain of every seal");

    // paper
    const px = 3.75,
      py = 2.1;
    s.addShape("rect", {
      x: px,
      y: py,
      w: 1.55,
      h: 2.05,
      fill: { color: K.paper3 },
      line: { color: K.ink, width: 1 },
      shadow: shadow(),
    });
    for (let i = 0; i < 5; i++)
      s.addShape("line", {
        x: px + 0.18,
        y: py + 0.3 + i * 0.22,
        w: 0.75,
        h: 0,
        line: { color: K.ink3, width: 1 },
      });
    s.addShape("rect", {
      x: px + 0.95,
      y: py + 1.4,
      w: 0.45,
      h: 0.45,
      fill: { color: K.ink },
      line: { color: K.ink, width: 0 },
    });
    s.addShape("rect", {
      x: px + 1.03,
      y: py + 1.48,
      w: 0.29,
      h: 0.29,
      fill: { color: K.paper3 },
      line: { color: K.paper3, width: 0 },
    });
    s.addShape("rect", {
      x: px + 1.1,
      y: py + 1.55,
      w: 0.15,
      h: 0.15,
      fill: { color: K.ink },
      line: { color: K.ink, width: 0 },
    });
    label(s, "PRINTED A4", {
      x: px - 0.1,
      y: py + 2.15,
      w: 1.75,
      h: 0.25,
      fontSize: 11,
      color: K.ink,
      align: "center",
    });
    tx(s, "seal QR carries every field", {
      x: px - 0.15,
      y: py + 2.42,
      w: 1.85,
      h: 0.5,
      fontSize: 11.5,
      color: K.ink2,
      align: "center",
    });
    arrow(M + 2.6, 3.75, px - M - 2.6 - 0.05, -0.6);
    arrow(px + 1.55, 3.1, 0.55, 0);

    // phone region
    const rx = 5.95,
      ry = 1.55,
      rw = W - M - rx,
      rh = 4.25;
    s.addShape("rect", {
      x: rx,
      y: ry,
      w: rw,
      h: rh,
      fill: { color: K.paper2, transparency: 35 },
      line: { color: K.uv, width: 1.5, dashType: "dash" },
    });
    label(s, "ON THE CHECKER'S PHONE  ·  NOTHING TO INSTALL", {
      x: rx + 0.2,
      y: ry + 0.15,
      w: rw - 0.4,
      h: 0.25,
      fontSize: 11,
      color: K.uv,
    });
    const bw = 1.95,
      gap = (rw - 0.4 - 3 * bw) / 2,
      bx = (i) => rx + 0.2 + i * (bw + gap);
    const r1 = ry + 0.55,
      r2 = ry + 2.3,
      bh = 1.35;
    node(
      bx(0),
      r1,
      bw,
      bh,
      "1 · FIND THE SEAL",
      "decode the QR from the photo",
    );
    node(
      bx(1),
      r1,
      bw,
      bh,
      "2 · VERIFY SEAL",
      "signature checked against the college's pinned key",
    );
    node(
      bx(2),
      r1,
      bw,
      bh,
      "3 · QR AS A RULER",
      "homography maps every field box on the photo",
    );
    node(
      bx(2),
      r2,
      bw,
      bh,
      "4 · READ THE TEXT",
      "AI gets the photo and field labels only; offline OCR on the phone",
    );
    node(
      bx(1),
      r2,
      bw,
      bh,
      "5 · VERDICT()",
      "pure math compares printed vs sealed, field by field",
      { fill: K.ink, line: K.ink, head: K.paper3, text: "D5DAE6" },
    );
    // verdict states
    const vx = bx(0),
      vy = r2;
    s.addShape("rect", {
      x: vx,
      y: vy,
      w: bw,
      h: bh,
      fill: { color: K.paper3 },
      line: { color: K.seal, width: 1.75 },
    });
    tx(
      s,
      [
        { text: "GENUINE", options: { color: K.verified, breakLine: true } },
        {
          text: "FORGED + red box",
          options: { color: K.seal, breakLine: true },
        },
        {
          text: "CAN'T TELL, RETAKE",
          options: { color: K.caution, breakLine: true },
        },
        { text: "NOT SEALED", options: { color: "6B6B6B" } },
      ],
      {
        x: vx + 0.15,
        y: vy + 0.15,
        w: bw - 0.3,
        h: bh - 0.3,
        fontFace: F.cond,
        fontSize: 12.5,
        charSpacing: 1,
        valign: "middle",
        paraSpaceAfter: 3,
      },
    );
    arrow(bx(0) + bw, r1 + bh / 2, gap, 0);
    arrow(bx(1) + bw, r1 + bh / 2, gap, 0);
    arrow(bx(2) + bw / 2, r1 + bh, 0, r2 - r1 - bh);
    arrow(bx(2), r2 + bh / 2, -gap, 0);
    arrow(bx(1), r2 + bh / 2, -gap, 0, K.seal);
    // register to phone
    arrow(M + 2.6, 5.15, rx - M - 2.6, 0, K.ink3);
    mono(s, "downloaded whole", {
      x: M + 2.75,
      y: 4.88,
      w: 2.4,
      h: 0.22,
      fontSize: 10,
      color: K.ink3,
    });

    // wire facts
    perforation(s, M, 6.05, W - 2 * M);
    const wires = [
      [
        "The seal rides in the URL #fragment",
        "browsers never send it to a server",
      ],
      [
        "The register is downloaded whole",
        "so nobody learns whose paper was checked",
      ],
      [
        "Mail Seal: .eml → DKIM → public DNS",
        "unchanged / edited / lookalike domain",
      ],
    ];
    wires.forEach(([h, d], i) => {
      const cw = (W - 2 * M) / 3;
      tx(
        s,
        [
          { text: h, options: { bold: true, color: K.ink, breakLine: true } },
          { text: d, options: { color: K.ink2 } },
        ],
        { x: M + i * cw, y: 6.2, w: cw - 0.2, h: 0.75, fontSize: 12.5 },
      );
    });
    microtext(s);
    NOTES.push(
      "3:20-3:45 (25 s). Point at the diagram while you talk: left, the college signs once and the key never leaves the server; right, everything happens on the checker's phone: find the QR, verify the signature, use the QR as a ruler, read the text, then verdict() decides. Privacy: the seal stays in the URL fragment and the register is downloaded whole.",
    );
    s.addNotes(NOTES[NOTES.length - 1]);
  }

  // ===== 6 · EVIDENCE =====
  {
    const s = pres.addSlide({ masterName: "PAPER" });
    exhibit(s, 6, "THE EVIDENCE");
    tx(s, "We tried to break it ourselves", {
      x: M,
      y: 0.7,
      w: 11.5,
      h: 0.9,
      fontFace: F.display,
      fontSize: 36,
      color: K.ink,
    });

    // hero: the pen test on real paper
    const hw = 6.75;
    label(s, "THE PEN TEST  ·  REAL PRINTED PAPER  ·  LIVE SITE", {
      x: M,
      y: 1.85,
      w: hw,
      h: 0.25,
      fontSize: 11,
      color: K.ink3,
    });
    tx(s, "4.8 s", {
      x: M - 0.04,
      y: 2.1,
      w: 3.4,
      h: 1.35,
      fontFace: F.display,
      fontSize: 96,
      color: K.seal,
      valign: "middle",
    });
    tx(
      s,
      [
        {
          text: "One phone photo to a FORGED verdict.",
          options: { bold: true, color: K.ink, breakLine: true },
        },
        {
          text: "We changed one mark with a pen; it found that line and no other.",
          options: { color: K.ink2 },
        },
      ],
      { x: 3.75, y: 2.3, w: 3.6, h: 1.05, fontSize: 15, valign: "middle" },
    );

    // the forged field, as the reader showed it
    const fy = 3.7;
    label(s, "SGPA", {
      x: M,
      y: fy + 0.12,
      w: 0.8,
      h: 0.25,
      fontSize: 12,
      color: K.ink,
    });
    s.addShape("rect", {
      x: M + 0.8,
      y: fy,
      w: 1.5,
      h: 0.5,
      fill: { color: K.sealTint },
      line: { color: K.seal, width: 2 },
    });
    tx(s, "9.20", {
      x: M + 0.8,
      y: fy,
      w: 1.5,
      h: 0.5,
      fontSize: 18,
      bold: true,
      color: K.seal,
      align: "center",
      valign: "middle",
      strike: "sngStrike",
    });
    s.addShape("line", {
      x: M + 2.3,
      y: fy + 0.25,
      w: 0.55,
      h: 0,
      line: { color: K.seal, width: 2.25, endArrowType: "oval" },
    });
    s.addShape("rect", {
      x: M + 2.85,
      y: fy,
      w: 1.55,
      h: 0.5,
      fill: { color: K.paper3 },
      line: { color: K.seal, width: 2 },
    });
    mono(s, "sealed 7.20", {
      x: M + 2.85,
      y: fy,
      w: 1.55,
      h: 0.5,
      fontSize: 13,
      bold: true,
      color: K.seal,
      align: "center",
      valign: "middle",
    });
    mono(s, "✓ other 7 fields match", {
      x: M + 4.6,
      y: fy + 0.13,
      w: 2.2,
      h: 0.25,
      fontSize: 11,
      color: K.verified,
    });

    // three supporting proofs
    perforation(s, M, 4.65, hw);
    const proofs = [
      ["8 / 8", "fields matched on the clean print: GENUINE", K.verified],
      ["206", "automated tests pass, incl. 16 reference seal vectors", K.ink],
      ["0", "bytes of the seal reach our server during a check", K.ink],
    ];
    const pw = hw / 3;
    proofs.forEach(([big, what, c], i) => {
      const x = M + i * pw;
      tx(s, big, {
        x,
        y: 4.85,
        w: pw - 0.2,
        h: 0.8,
        fontFace: F.display,
        fontSize: 44,
        color: c,
        valign: "bottom",
      });
      tx(s, what, {
        x,
        y: 5.72,
        w: pw - 0.3,
        h: 0.8,
        fontSize: 13,
        color: K.ink2,
      });
    });
    // threat ledger
    const lx = 7.75,
      lw = W - M - lx,
      ly = 1.8;
    s.addShape("rect", {
      x: lx,
      y: ly,
      w: lw,
      h: 4.75,
      fill: { color: K.paper3 },
      line: { color: K.ink, width: 0.75, transparency: 75 },
      shadow: shadow(),
    });
    label(s, "TRY TO BEAT IT", {
      x: lx + 0.3,
      y: ly + 0.22,
      w: lw - 0.6,
      h: 0.25,
      fontSize: 11,
    });
    const rows = [
      ["Change a mark with a pen", "FORGED", K.seal],
      ["Copy a real QR onto a fake", "FORGED", K.seal],
      ["Make your own QR", "NOT SEALED", "6B6B6B"],
      ["Edit an emailed offer PDF", "EDITED", K.seal],
      ["Blurry or unclear photo", "CAN'T TELL", K.caution],
    ];
    rows.forEach(([atk, res, c], i) => {
      const y = ly + 0.62 + i * 0.66;
      tx(s, atk, {
        x: lx + 0.3,
        y,
        w: 2.75,
        h: 0.5,
        fontSize: 14.5,
        color: K.ink,
        valign: "middle",
      });
      tx(s, res, {
        x: lx + 3.05,
        y,
        w: lw - 3.35,
        h: 0.5,
        fontFace: F.cond,
        fontSize: 14,
        charSpacing: 2,
        color: c,
        align: "right",
        valign: "middle",
        bold: true,
      });
      s.addShape("line", {
        x: lx + 0.3,
        y: y + 0.58,
        w: lw - 0.6,
        h: 0,
        line: { color: K.ink, width: 0.5, transparency: 80 },
      });
    });
    tx(
      s,
      [
        {
          text: "What we don't prove: ",
          options: { bold: true, color: K.ink },
        },
        {
          text: "that the person holding the paper is the person named on it. Check ID for that.",
          options: { color: K.ink2 },
        },
      ],
      { x: lx + 0.3, y: ly + 4.0, w: lw - 0.6, h: 0.6, fontSize: 12.5 },
    );
    microtext(s);
    NOTES.push(
      "3:45-4:05 (20 s). Every number here we produced today: 4.8 s on a pen forgery on real paper (SGPA printed 9.20, sealed 7.20), 8 of 8 on the clean print, 206 tests, the seal never reaches our server. Right card: the attacks people try first and what happens. Say what we don't prove before a judge does.",
    );
    s.addNotes(NOTES[NOTES.length - 1]);
  }

// ===== 7 · USE CASES + BUSINESS =====
{
  const s = pres.addSlide({ masterName: "PAPER" });
  exhibit(s, 7, "THE SCOPE");
  tx(s, "One seal for any paper that decides something", {
    x: M,
    y: 0.7,
    w: 12,
    h: 0.9,
    fontFace: F.display,
    fontSize: 36,
    color: K.ink,
  });

  // use cases: 2 x 3 tiles
  label(s, "USE CASES  ·  SAME ENGINE, A NEW TEMPLATE", {
    x: M,
    y: 1.8,
    w: 7,
    h: 0.25,
    fontSize: 11,
    color: K.ink3,
  });
  const uses = [
    ["Marks cards and degrees", "colleges seal every printed field", "LIVE"],
    [
      "Offer letters by email",
      "Mail Seal: companies already sign their mail",
      "LIVE",
    ],
    [
      "Internship letters",
      "companies seal the letters they print",
      "NEXT",
    ],
    [
      "Event certificates",
      "hackathons and fests issue a batch at once",
      "NEXT",
    ],
    [
      "Fee, hostel and rent receipts",
      "wardens and landlords check in seconds",
      "LATER",
    ],
    [
      "Admissions and scholarships",
      "colleges check each other's marks cards",
      "LATER",
    ],
  ];
  const tw = 3.3,
    th = 1.32,
    gx = 0.15,
    gy = 0.14;
  uses.forEach(([h, d, st], i) => {
    const x = M + (i % 2) * (tw + gx),
      y = 2.15 + Math.floor(i / 2) * (th + gy);
    const live = st === "LIVE";
    s.addShape("rect", {
      x,
      y,
      w: tw,
      h: th,
      fill: { color: K.paper3 },
      line: {
        color: live ? K.verified : K.ink,
        width: live ? 1.25 : 0.75,
        transparency: live ? 0 : 75,
      },
    });
    mono(s, st, {
      x: x + 0.2,
      y: y + 0.16,
      w: 1.2,
      h: 0.22,
      fontSize: 9.5,
      bold: true,
      charSpacing: 2,
      color: live ? K.verified : K.ink3,
    });
    tx(s, h, {
      x: x + 0.2,
      y: y + 0.42,
      w: tw - 0.4,
      h: 0.35,
      fontSize: 15,
      bold: true,
      color: K.ink,
    });
    tx(s, d, {
      x: x + 0.2,
      y: y + 0.8,
      w: tw - 0.4,
      h: 0.42,
      fontSize: 12.5,
      color: K.ink2,
    });
  });

  // business model card
  const bx = 7.75,
    bw = W - M - bx,
    by = 1.8,
    bh = 4.75;
  s.addShape("rect", {
    x: bx,
    y: by,
    w: bw,
    h: bh,
    fill: { color: K.paper3 },
    line: { color: K.ink, width: 0.75, transparency: 75 },
    shadow: shadow(),
  });
  label(s, "HOW IT PAYS  ·  PROPOSED MODEL", {
    x: bx + 0.3,
    y: by + 0.22,
    w: bw - 0.6,
    h: 0.25,
    fontSize: 11,
  });
  const pay = [
    [
      "FREE",
      "Checking, for anyone, on any phone. The seal format is open.",
      K.verified,
    ],
    [
      "COLLEGES",
      "Issuing is free. Paid: bulk issue from the exam system, key custody, a revocation dashboard.",
      K.ink,
    ],
    [
      "HR AND VERIFICATION FIRMS",
      "Pay per batch: a folder of PDFs checked at once, with an audit trail.",
      K.ink,
    ],
  ];
  pay.forEach(([h, d, c], i) => {
    const y = by + 0.62 + i * 0.98;
    label(s, h, {
      x: bx + 0.3,
      y,
      w: bw - 0.6,
      h: 0.25,
      fontSize: 12,
      color: c,
    });
    tx(s, d, {
      x: bx + 0.3,
      y: y + 0.28,
      w: bw - 0.6,
      h: 0.62,
      fontSize: 13,
      color: K.ink2,
    });
    s.addShape("line", {
      x: bx + 0.3,
      y: y + 0.9,
      w: bw - 0.6,
      h: 0,
      line: { color: K.ink, width: 0.5, transparency: 80 },
    });
  });
  tx(
    s,
    [
      {
        text: "Signed QR already works at national scale: ",
        options: { bold: true, color: K.ink },
      },
      {
        text: "about 1 billion CoWIN vaccine certificates in India, over 2 billion EU COVID certificates.",
        options: { color: K.ink2 },
      },
    ],
    { x: bx + 0.3, y: by + 3.65, w: bw - 0.6, h: 0.75, fontSize: 12.5 },
  );
  mono(s, "Business Standard, Oct 2021  ·  EU Council, 2022", {
    x: bx + 0.3,
    y: by + 4.42,
    w: bw - 0.6,
    h: 0.2,
    fontSize: 9,
    color: K.ink3,
  });
  microtext(s);
  NOTES.push(
    "4:05-4:30 (25 s). Left: the same engine works for any paper that decides something; marks cards and emailed offer letters are live today, the rest need only a new template. Right: checking is always free; colleges issue for free and pay for bulk issuing, key custody and revocation; HR and verification firms pay per batch. This is a proposed model, say so if asked. Signed QR is proven at national scale: CoWIN and the EU certificates.",
  );
  s.addNotes(NOTES[NOTES.length - 1]);
}

// ===== 8 · ROADMAP + CLOSE =====
{
  const s = pres.addSlide({ masterName: "INK" });
  s.addImage({
    path: a("rosette-paper.png"),
    x: 10.7,
    y: 4.7,
    w: 5.4,
    h: 5.4,
  });
  exhibit(s, 8, "WHAT COMES NEXT", true);
  tx(s, "Colleges add one QR. Checkers need only a phone.", {
    x: M,
    y: 0.7,
    w: 12,
    h: 0.9,
    fontFace: F.display,
    fontSize: 36,
    color: K.paper3,
  });

  const road = [
    [
      "LIVE TODAY",
      [
        "Sealed certificates and X-Ray",
        "Mail Seal for offer letters",
        "Offline reader, revocable register",
      ],
    ],
    [
      "NEXT  ·  PILOT",
      [
        "Pilot with one autonomous college",
        "Bulk issue from the exam system",
        "Verdicts in more Indian languages",
      ],
    ],
    [
      "LATER  ·  INVENTION",
      [
        "A shared trust list of college keys",
        "The seal hidden in the font itself, no QR",
        "A bridge to DigiLocker records",
      ],
    ],
  ];
  const rw = (W - 2 * M) / 3,
    ly = 1.95;
  s.addShape("line", {
    x: M + 0.11,
    y: ly + 0.11,
    w: rw,
    h: 0,
    line: { color: D.pink, width: 2 },
  });
  s.addShape("line", {
    x: M + 0.11 + rw,
    y: ly + 0.11,
    w: rw * 1.6,
    h: 0,
    line: { color: D.rule, width: 1, dashType: "dash" },
  });
  road.forEach(([h, items], i) => {
    const x = M + i * rw;
    s.addShape("ellipse", {
      x,
      y: ly,
      w: 0.22,
      h: 0.22,
      fill: { color: i === 0 ? D.pink : K.ink },
      line: { color: D.pink, width: 1.5 },
    });
    label(s, h, {
      x,
      y: ly + 0.4,
      w: rw - 0.4,
      h: 0.25,
      fontSize: 12,
      color: i === 0 ? D.pink : K.paper3,
    });
    tx(
      s,
      items.map((t, j) => ({
        text: t,
        options: { bullet: { indent: 14 }, breakLine: j < items.length - 1 },
      })),
      {
        x,
        y: ly + 0.75,
        w: rw - 0.45,
        h: 1.55,
        fontSize: 14,
        color: D.soft,
        paraSpaceAfter: 6,
      },
    );
  });

  // adoption cost line
  const costs = [
    ["ONE QR", "on a template the college already prints"],
    ["ONE PHONE", "is all a checker needs; no app"],
    ["₹0", "per certificate: a signature costs nothing"],
  ];
  costs.forEach(([big, d], i) => {
    const x = M + i * rw;
    tx(s, big, {
      x,
      y: 4.05,
      w: rw - 0.3,
      h: 0.45,
      fontFace: F.display,
      fontSize: 24,
      color: D.pink,
    });
    tx(s, d, {
      x,
      y: 4.5,
      w: rw - 0.4,
      h: 0.35,
      fontSize: 12.5,
      color: D.mute,
    });
  });

  perforation(s, M, 5.45, W - 2 * M, true);
  tx(
    s,
    [
      { text: "Paper can lie. " },
      { text: "Pinocchio", options: { italic: true } },
      { text: " can tell." },
    ],
    {
      x: M,
      y: 5.6,
      w: 9.2,
      h: 0.9,
      fontFace: F.display,
      fontSize: 46,
      color: K.paper3,
      valign: "middle",
    },
  );
  mono(s, "pinocchio-seal.vercel.app", {
    x: M,
    y: 6.55,
    w: 6,
    h: 0.3,
    fontSize: 15,
    color: D.pink,
  });
  s.addShape("rect", {
    x: W - M - 1.3,
    y: 5.65,
    w: 1.3,
    h: 1.3,
    fill: { color: K.paper3 },
    line: { color: K.paper3, width: 0 },
  });
  s.addImage({
    path: a("qr-live.png"),
    x: W - M - 1.2,
    y: 5.75,
    w: 1.1,
    h: 1.1,
    altText: "QR code to pinocchio-seal.vercel.app",
  });
  mono(s, "SCAN TO TRY IT", {
    x: W - M - 3.0,
    y: 6.15,
    w: 1.55,
    h: 0.3,
    fontSize: 10,
    charSpacing: 1,
    color: D.mute,
    align: "right",
  });
  microtext(s, true);
  NOTES.push(
    "4:30-4:50 (20 s). Live today, then a pilot with one autonomous college, then the inventions: a shared trust list of college keys and the seal hidden in the font. Adoption is one QR, one phone, zero rupees. Pick up the forged certificate: 'You couldn't find the lie. Our phone found it in seconds.' Paper can lie. Pinocchio can tell. Stop.",
  );
  s.addNotes(NOTES[NOTES.length - 1]);
}
  await pres.writeFile({ fileName: OUT });
  console.log("wrote", OUT);
})();
