// Generates docs/architecture.svg and docs/xray-pipeline.svg (security-print style) + an HTML wrapper for PNG export.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.argv[2];
const C = { paper: '#F3EFE6', paper2: '#E8E1D2', card: '#FFFDF8', ink: '#14213D', ink2: '#3B4A6B', ink3: '#6B7590', seal: '#B3261E', ok: '#1E6B47', warn: '#A86A12', uv: '#3D2C8D' };
const SERIF = "'Bodoni Moda','Bodoni 72',Didot,'Bodoni MT',Georgia,serif";
const SANS = "'IBM Plex Sans','Segoe UI',Helvetica,Arial,sans-serif";
const COND = "'IBM Plex Sans Condensed','IBM Plex Sans','Segoe UI',Arial Narrow,sans-serif";
const MONO = "'IBM Plex Mono',Consolas,'Courier New',monospace";
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------- guilloche helpers ----------
function waveBand(x0, x1, yc, amp, waves, phase, n = 600) {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t;
    const y = yc + amp * Math.sin(2 * Math.PI * waves * t + phase) * (0.75 + 0.25 * Math.cos(2 * Math.PI * 3 * t + phase * 2));
    d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
  }
  return d;
}
function rosette(cx, cy, R, r, dd, turns = 24, n = 2400) {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2 * turns;
    const x = cx + (R - r) * Math.cos(t) + dd * Math.cos(((R - r) / r) * t);
    const y = cy + (R - r) * Math.sin(t) - dd * Math.sin(((R - r) / r) * t);
    d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
  }
  return d;
}
function guillocheBand(x0, x1, yc, h, lines = 9) {
  let out = '';
  for (let k = 0; k < lines; k++) out += `<path d="${waveBand(x0, x1, yc, h * (0.55 + 0.45 * Math.sin(k)), 9 + (k % 3), k * 0.7)}" fill="none" stroke="${C.ink}" stroke-opacity="${0.1 + 0.03 * (k % 3)}" stroke-width="0.7"/>`;
  return out;
}
function seal(cx, cy, r, label = 'ಮುದ್ರೆ') {
  return `<g transform="rotate(-8 ${cx} ${cy})">
    <path d="${rosette(cx, cy, r * 0.62, r * 0.62 / 7.3, r * 0.3, 15, 1600)}" fill="none" stroke="${C.seal}" stroke-opacity="0.55" stroke-width="0.6"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.seal}" stroke-width="2.4"/>
    <circle cx="${cx}" cy="${cy}" r="${r - 6}" fill="none" stroke="${C.seal}" stroke-width="0.8"/>
    <text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="'Noto Serif Kannada','Tunga',serif" font-size="${r * 0.42}" font-weight="700" fill="${C.seal}">${label}</text>
  </g>`;
}

// ---------- primitives ----------
const text = (x, y, s, { size = 14, fam = SANS, weight = 400, fill = C.ink, anchor = 'start', ls = 0, italic = false, op = 1 } = {}) =>
  `<text x="${x}" y="${y}" font-family="${fam}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}"${italic ? ' font-style="italic"' : ''}${op !== 1 ? ` opacity="${op}"` : ''}>${esc(s)}</text>`;
const label = (x, y, s, fill = C.ink2) => text(x, y, s.toUpperCase(), { size: 11.5, fam: COND, weight: 600, fill, ls: 1.6 });
function card(x, y, w, h, { title, mono, lines = [], accent = C.ink, fill = C.card, titleSize = 17 } = {}) {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${C.ink}" stroke-opacity="0.35" stroke-width="1"/>`;
  s += `<rect x="${x}" y="${y}" width="4" height="${h}" fill="${accent}"/>`;
  let yy = y + 26;
  if (mono) { s += text(x + 16, yy, mono, { size: 15, fam: MONO, weight: 600, fill: accent }); yy += 22; }
  if (title) { s += text(x + 16, yy, title, { size: titleSize, fam: SERIF, weight: 700 }); yy += 22; }
  for (const l of lines) { s += text(x + 16, yy, l, { size: 13, fill: C.ink2 }); yy += 18; }
  return s;
}
function zone(x, y, w, h, tab, sub, color = C.ink) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${color}" stroke-width="1.4" stroke-dasharray="7 5"/>
  <rect x="${x + 18}" y="${y - 13}" width="${tab.length * 8.6 + 28}" height="26" fill="${color}"/>
  ${text(x + 32, y + 5, tab.toUpperCase(), { size: 12.5, fam: COND, weight: 700, fill: C.paper, ls: 1.8 })}
  ${sub ? text(x + w - 18, y + 26, sub, { size: 13, fam: SANS, italic: true, fill: color, anchor: 'end' }) : ''}`;
}
function arrow(x1, y1, x2, y2, { color = C.ink, dash = '', lab = '', labX, labY, anchor = 'start', w = 1.6 } = {}) {
  const ang = Math.atan2(y2 - y1, x2 - x1), a = 9;
  const p1 = `${x2 - a * Math.cos(ang - 0.4)},${y2 - a * Math.sin(ang - 0.4)}`, p2 = `${x2 - a * Math.cos(ang + 0.4)},${y2 - a * Math.sin(ang + 0.4)}`;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>
  <polygon points="${x2},${y2} ${p1} ${p2}" fill="${color}"/>
  ${lab ? text(labX ?? (x1 + x2) / 2 + 8, labY ?? (y1 + y2) / 2 + 4, lab, { size: 12.5, fam: MONO, fill: color, anchor }) : ''}`;
}
function microtext(x0, x1, y, s, color = C.ink3) {
  const rep = Math.ceil((x1 - x0) / (s.length * 4.1));
  return `<text x="${x0}" y="${y}" font-family="${MONO}" font-size="6.6" fill="${color}" textLength="${x1 - x0}" lengthAdjust="spacing">${esc(Array(rep).fill(s).join(' · '))}</text>`;
}
const svgOpen = (W, H) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0.08  0 0 0 0 0.13  0 0 0 0 0.24  0 0 0 0.05 0"/></filter></defs>
<rect width="${W}" height="${H}" fill="${C.paper}"/><rect width="${W}" height="${H}" filter="url(#grain)"/>`;

// ================= 1. SYSTEM ARCHITECTURE =================
function architecture() {
  const W = 1600, H = 1180;
  let s = svgOpen(W, H);
  s += guillocheBand(0, W, 34, 16, 11);
  s += `<line x1="60" y1="64" x2="${W - 60}" y2="64" stroke="${C.ink}" stroke-width="1"/><line x1="60" y1="68" x2="${W - 60}" y2="68" stroke="${C.ink}" stroke-width="0.4"/>`;
  s += label(60, 98, 'Form P-0 · System architecture & trust boundaries · 5 Dec 2026');
  s += text(60, 146, 'Pinocchio', { size: 52, fam: SERIF, weight: 700 });
  s += text(318, 146, 'Paper can lie. Pinocchio can tell.', { size: 24, fam: SERIF, italic: true, fill: C.ink2 });
  s += seal(W - 130, 118, 52);

  // actors
  s += label(60, 196, '§1  Who touches it');
  const actors = [
    ['College office', 'Issuer · laptop', 'types marks, signs once'],
    ['Student', 'Holder · printed A4', 'carries the sealed paper'],
    ['Anyone', 'Checker · any phone', 'HR, warden, judge'],
    ['Company HR', 'Email sender', 'DKIM-signed offer letter'],
  ];
  actors.forEach(([t, m, l], i) => (s += card(60 + i * 372, 210, 352, 92, { mono: m, title: t, lines: [l], accent: i === 3 ? C.uv : C.ink, titleSize: 18 })));
  [0, 1, 2].forEach((i) => (s += arrow(60 + i * 372 + 352 + 2, 256, 60 + (i + 1) * 372 - 2, 256, { w: 1.2 })));

  // ZONE A
  const ay = 352;
  s += zone(60, ay, W - 120, 300, 'Zone A · the device in your hand', 'checks happen here · the seal never leaves the phone');
  const pages = [
    ['/issue', 'Issuer console', 'passcode · fields'],
    ['/c#seal', 'Printable A4', 'rendered from the seal'],
    ['/v#seal', 'Quick Check', 'truth card · 0 server calls'],
    ['/xray', 'X-Ray', '1 photo → field-by-field'],
    ['/mail', 'Mail Seal', 'drop an .eml'],
    ['/register', 'Public Register', 'verify the chain'],
  ];
  pages.forEach(([m, t, l], i) => (s += card(84 + i * 240, ay + 30, 222, 104, { mono: m, title: t, lines: [l], accent: m === '/xray' ? C.seal : m === '/v#seal' ? C.ok : C.ink })));
  s += label(84, ay + 168, 'On-device engines');
  const eng = ['Ed25519 verify · @noble/curves', 'jsQR · seal + 4 corner points', 'Homography · the QR is the ruler', 'tesseract.js · offline OCR', 'trust.ts · pinned public keys'];
  let ex = 84;
  eng.forEach((e) => { const w = e.length * 7.9 + 28; s += `<rect x="${ex}" y="${ay + 180}" width="${w}" height="34" fill="${C.paper2}" stroke="${C.ink}" stroke-opacity="0.3"/>` + text(ex + 14, ay + 202, e, { size: 13.5, fam: MONO }); ex += w + 14; });
  s += text(84, ay + 262, '“The seal travels in the URL #fragment, which browsers never send to a server.”', { size: 15, fam: SERIF, italic: true, fill: C.ok });
  s += text(W - 84, ay + 262, 'X-Ray downloads the WHOLE register, so no one learns which paper you checked.', { size: 13.5, fill: C.ink2, anchor: 'end' });

  // arrows A → B
  const by = 742;
  const routesX = [84, 444, 804, 1164];
  const flows = [
    ['fields + passcode', C.ink],
    ['photo + field LABELS only', C.seal],
    ['.eml bytes (in memory)', C.uv],
    ['GET whole snapshot', C.ink],
  ];
  flows.forEach(([lab, col], i) => (s += arrow(routesX[i] + 170, ay + 302, routesX[i] + 170, by - 16, { color: col, lab, labX: routesX[i] + 182, labY: ay + 350 })));

  // ZONE B
  s += zone(60, by, W - 120, 210, 'Zone B · Vercel server (Mumbai, bom1)', 'secrets live only here · zod-validated · rate-limited · CSP');
  const routes = [
    ['POST /api/sign', 'issueSeal() with the secret key', '→ append to register → {id, seal, url}'],
    ['POST /api/ocr', 'Gemini reads the printed text', 'key rotation · 429 → {fallback:true}'],
    ['POST /api/mail', 'mailparser + mailauth dkimVerify', 'real DNS · lookalike check'],
    ['GET /api/register', 'hash-chained snapshot', 'POST /revoke (passcode)'],
  ];
  routes.forEach(([m, t, l], i) => (s += card(routesX[i], by + 32, 340, 110, { mono: m, title: t, lines: [l], titleSize: 16, accent: i === 1 ? C.seal : i === 2 ? C.uv : C.ink })));
  s += `<rect x="84" y="${by + 156}" width="560" height="32" fill="${C.seal}"/>` + text(98, by + 177, 'ED25519 SECRET KEY · env only · never in the bundle, git or logs', { size: 13, fam: COND, weight: 700, fill: C.card, ls: 1 });

  // ZONE C
  const cy = 1012;
  [[84, 'Supabase Postgres', 'register · RLS on · append-only hash chain'], [444, 'Google Gemini', 'reads text only · never sees sealed values'], [804, 'Public DNS', "the sender's DKIM public keys"]].forEach(([x, t, l], i) => {
    s += arrow(x + 170, by + 212, x + 170, cy - 4, { color: C.ink2, dash: '4 4', w: 1.2 });
    s += card(x, cy, 340, 74, { title: t, lines: [l], fill: C.paper2, accent: C.ink2, titleSize: 16 });
  });
  s += label(1164, cy - 14, '§4  Outside services (free tiers)');
  // rules box
  s += `<rect x="1164" y="${cy}" width="356" height="74" fill="${C.ink}"/>`;
  s += text(1182, cy + 30, 'AI reads. Math decides.', { size: 22, fam: SERIF, weight: 700, fill: C.card });
  s += text(1182, cy + 56, 'The verdict is verdict(), never the model.', { size: 13, fill: C.paper2 });

  s += `<line x1="60" y1="${H - 62}" x2="${W - 60}" y2="${H - 62}" stroke="${C.ink}" stroke-width="0.6"/>`;
  s += microtext(60, W - 60, H - 48, 'PINOCCHIO SEAL v1 · ED25519 · KID bmsce-2026 · 19d568db');
  s += text(60, H - 22, 'github.com/IshanRaj-wins/pinocchio · ACM BMSCE Hackathon · Track 2 · PS04', { size: 12, fam: MONO, fill: C.ink3 });
  s += text(W - 60, H - 22, 'Forge the pixels all you want. You can’t forge the math.', { size: 14, fam: SERIF, italic: true, fill: C.ink2, anchor: 'end' });
  return s + '</svg>';
}

// ================= 2. X-RAY PIPELINE =================
function xray() {
  const W = 1600, H = 1000;
  let s = svgOpen(W, H);
  s += guillocheBand(0, W, 34, 16, 11);
  s += `<line x1="60" y1="64" x2="${W - 60}" y2="64" stroke="${C.ink}" stroke-width="1"/><line x1="60" y1="68" x2="${W - 60}" y2="68" stroke="${C.ink}" stroke-width="0.4"/>`;
  s += label(60, 98, 'Form P-0 · Exhibit 2 · The X-Ray pipeline');
  s += text(60, 146, 'One photo. Every field checked.', { size: 46, fam: SERIF, weight: 700 });
  s += text(60, 180, 'The seal is the truth, the QR is the ruler, and the model only reads.', { size: 20, fam: SERIF, italic: true, fill: C.ink2 });

  const step = (n, x, y, w, h, title, lines, accent = C.ink) => {
    let o = card(x, y, w, h, { title, lines, accent, titleSize: 17 });
    o += `<circle cx="${x + w - 22}" cy="${y + 22}" r="13" fill="none" stroke="${accent}" stroke-width="1.4"/>` + text(x + w - 22, y + 27, n, { size: 13, fam: MONO, weight: 700, fill: accent, anchor: 'middle' });
    return o;
  };
  const r1 = 230;
  s += step('1', 60, r1, 250, 120, 'Photo', ['camera input, EXIF rotation', 'resize to 1600 px']);
  s += step('2', 360, r1, 250, 120, 'Find the seal', ['jsQR at 1600/1200/2000 px', '→ seal text + 4 corners']);
  s += step('3', 660, r1, 250, 120, 'Verify on device', ['verifySeal() vs trust.ts', 'Ed25519 · pinned keys'], C.ok);
  s += arrow(312, r1 + 60, 358, r1 + 60);
  s += arrow(612, r1 + 60, 658, r1 + 60);
  // exits
  s += arrow(485, r1 + 122, 485, r1 + 170, { color: C.ink3, dash: '4 4', w: 1.2 });
  s += text(485, r1 + 190, 'no QR → NOT SEALED', { size: 13, fam: MONO, fill: C.ink3, anchor: 'middle' });
  s += arrow(785, r1 + 122, 785, r1 + 170, { color: C.seal, dash: '4 4', w: 1.2 });
  s += text(785, r1 + 190, 'bad signature → FORGED', { size: 13, fam: MONO, fill: C.seal, anchor: 'middle' });
  s += text(785, r1 + 208, 'unknown key → NOT SEALED', { size: 13, fam: MONO, fill: C.ink3, anchor: 'middle' });

  // split
  const r2 = 470;
  s += arrow(912, r1 + 60, 990, r1 + 60);
  s += `<line x1="990" y1="${r1 + 60}" x2="990" y2="${r2 + 200}" stroke="${C.ink}" stroke-width="1.6"/>`;
  s += step('4a', 60, r2, 420, 150, 'READ the paper', ['POST /api/ocr → Gemini: photo + LABELS only', 'quota/offline → tesseract.js on the phone', '→ { value, confidence } per field'], C.seal);
  s += step('4b', 520, r2, 420, 150, 'LOCATE every field', ['homography: QR corners ↔ page millimetres', '× templates.ts layout (mm box per field)', '→ a box per field on the photo'], C.uv);
  s += arrow(990, r2 + 75, 942, r2 + 75);
  s += `<line x1="482" y1="${r2 + 75}" x2="518" y2="${r2 + 75}" stroke="${C.ink}" stroke-width="1.6" stroke-dasharray="3 3"/>`;
  s += text(60, r2 - 14, 'The model never sees the sealed values, so it can’t “agree” with them.', { size: 14, fam: SERIF, italic: true, fill: C.seal });

  const r3 = 700;
  s += arrow(270, r2 + 152, 270, r3 - 2);
  s += arrow(730, r2 + 152, 730, r3 - 2);
  s += step('5', 60, r3, 420, 118, 'compareField()', ['per field: match · mismatch · unreadable', 'confidence < 0.6 or O↔0 → unreadable'], C.ink);
  s += step('6', 520, r3, 420, 118, 'verdict()', ['GENUINE · FORGED · CAN’T TELL · NOT SEALED', 'register snapshot: listed / revoked / offline'], C.ink);
  s += arrow(482, r3 + 59, 518, r3 + 59);
  s += step('7', 60, r3 + 150, 880, 84, 'Result screen', ['UV sweep reveals the boxes → the stamp lands → a red “nose” line runs from the forged field to its sealed value'], C.seal);
  s += arrow(730, r3 + 120, 730, r3 + 148);

  // mock result (right side)
  const mx = 1030, my = 230, mw = 510, mh = 690;
  s += `<rect x="${mx}" y="${my}" width="${mw}" height="${mh}" fill="${C.card}" stroke="${C.ink}" stroke-opacity="0.4"/>`;
  s += `<rect x="${mx + 10}" y="${my + 10}" width="${mw - 20}" height="${mh - 20}" fill="none" stroke="${C.ink}" stroke-opacity="0.25"/>`;
  s += `<path d="${rosette(mx + mw / 2, my + 72, 54, 54 / 6.1, 26, 13, 1500)}" fill="none" stroke="${C.ink}" stroke-opacity="0.18" stroke-width="0.7"/>`;
  s += text(mx + mw / 2, my + 150, 'Statement of Grades', { size: 22, fam: SERIF, weight: 700, anchor: 'middle' });
  s += text(mx + mw / 2, my + 172, 'BMS College of Engineering · SPECIMEN', { size: 11.5, fam: COND, fill: C.ink3, anchor: 'middle', ls: 1.2 });
  const rows = [['Name', 'Ananya Rao', 'ok'], ['USN', '1BM23CS042', 'ok'], ['Programme', 'B.E. Computer Science', 'ok'], ['Semester', '5', 'ok'], ['SGPA', '9.20', 'bad'], ['Result', 'PASS', 'ok']];
  rows.forEach(([l, v, st], i) => {
    const y = my + 220 + i * 52;
    s += text(mx + 36, y, l, { size: 13, fam: COND, fill: C.ink2, ls: 0.8 });
    s += text(mx + 150, y, v, { size: 17, weight: 600 });
    const bw = v.length * 10 + 24;
    const col = st === 'bad' ? C.seal : C.ok;
    s += `<rect x="${mx + 140}" y="${y - 22}" width="${bw}" height="32" fill="${col}" fill-opacity="${st === 'bad' ? 0.1 : 0.06}" stroke="${col}" stroke-width="${st === 'bad' ? 2.4 : 1.4}"/>`;
    if (st === 'bad') {
      s += `<line x1="${mx + 146}" y1="${y - 6}" x2="${mx + 140 + bw - 6}" y2="${y - 6}" stroke="${C.seal}" stroke-width="2"/>`;
      s += `<path d="M${mx + 140 + bw} ${y - 6} C ${mx + 320} ${y - 6}, ${mx + 330} ${y - 60}, ${mx + 380} ${y - 62}" fill="none" stroke="${C.seal}" stroke-width="2.2"/>`;
      s += `<rect x="${mx + 380}" y="${y - 82}" width="106" height="36" fill="${C.seal}"/>` + text(mx + 433, y - 58, 'sealed 7.20', { size: 15, fam: MONO, weight: 700, fill: C.card, anchor: 'middle' });
    }
  });
  // QR placeholder + stamp
  const qx = mx + 360, qy = my + 520;
  s += `<rect x="${qx}" y="${qy}" width="110" height="110" fill="${C.ink}"/>`;
  for (let i = 0; i < 49; i++) { const a = (i * 37) % 7, b = Math.floor(i / 7); if ((i * 13) % 3) s += `<rect x="${qx + 8 + a * 13.5}" y="${qy + 8 + b * 13.5}" width="11" height="11" fill="${C.card}"/>`; }
  [[qx, qy], [qx + 110, qy], [qx, qy + 110], [qx + 110, qy + 110]].forEach(([x, y]) => (s += `<circle cx="${x}" cy="${y}" r="6" fill="none" stroke="${C.uv}" stroke-width="2.4"/>`));
  s += text(qx + 55, qy + 132, '4 corners = the ruler', { size: 12, fam: MONO, fill: C.uv, anchor: 'middle' });
  s += `<g transform="rotate(-9 ${mx + 170} ${my + 600})"><rect x="${mx + 60}" y="${my + 562}" width="230" height="74" fill="none" stroke="${C.seal}" stroke-width="4"/><rect x="${mx + 67}" y="${my + 569}" width="216" height="60" fill="none" stroke="${C.seal}" stroke-width="1.2"/>`;
  s += text(mx + 175, my + 614, 'FORGED', { size: 40, fam: SERIF, weight: 800, fill: C.seal, anchor: 'middle', ls: 4 }) + '</g>';
  s += `<rect x="${mx}" y="${my + 300}" width="${mw}" height="6" fill="${C.uv}" opacity="0.45"/>`;

  s += `<line x1="60" y1="${H - 62}" x2="${W - 60}" y2="${H - 62}" stroke="${C.ink}" stroke-width="0.6"/>`;
  s += microtext(60, W - 60, H - 48, 'PRINTED 9.20 · SEALED 7.20 · AI READS · MATH DECIDES');
  s += text(60, H - 22, 'Never a forced binary verdict: low confidence is amber “Can’t tell, retake”, never red.', { size: 13, fam: SANS, fill: C.ink2 });
  s += text(W - 60, H - 22, 'Paper can lie. Pinocchio can tell.', { size: 14, fam: SERIF, italic: true, fill: C.ink2, anchor: 'end' });
  return s + '</svg>';
}

const a = architecture(), x = xray();
writeFileSync(join(OUT, 'architecture.svg'), a);
writeFileSync(join(OUT, 'xray-pipeline.svg'), x);
const html = (svg) => `<!doctype html><html><head><meta charset="utf-8"><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,wght@0,700;0,800;1,400&family=IBM+Plex+Mono:wght@400;600;700&family=IBM+Plex+Sans+Condensed:wght@600;700&family=IBM+Plex+Sans:ital,wght@0,400;0,600;1,400&family=Noto+Serif+Kannada:wght@700&display=block" rel="stylesheet"><style>html,body{margin:0;background:#F3EFE6}svg{display:block}</style></head><body>${svg}</body></html>`;
writeFileSync(join(process.argv[3], 'architecture.html'), html(a));
writeFileSync(join(process.argv[3], 'xray-pipeline.html'), html(x));
console.log('written', a.length, x.length);
