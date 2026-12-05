// Certificate templates: which fields are sealed, how they are compared, and WHERE they are printed.
// SHARED CONTRACT between the issuer (/issue, /c: Khetan) and the verifier (/xray: Ishan).
// Do not change without telling both people: X-Ray maps every box below onto the photo from the
// QR's four corners ("the seal is also the ruler"), so the printed page must match these numbers.
//
// Units: millimetres on an A4 page (210 x 297), origin = top-left corner of the PAGE.
// The QR box is the QR SYMBOL ONLY (modules, no quiet zone): exactly what jsQR reports as corners.
import type { FieldKind, SealPayload } from './seal';

export interface MmBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TemplateField {
  /** Key inside payload.f, or a top-level payload key for 'id' and 'iat'. */
  key: string;
  /** Where the sealed value lives in the payload. */
  path: ['f', string] | ['id'] | ['iat'];
  /** Label printed on the paper (left column). Also the ONLY thing the OCR model is told. */
  label: string;
  kind: FieldKind;
  /** Box around the printed VALUE (right column). X-Ray draws the verdict box here. */
  box: MmBox;
  /** Box around the printed LABEL (left column). */
  labelBox: MmBox;
  /** Issuer-side input rules. */
  input?: { maxLen: number; pattern?: RegExp; example: string; hint?: string };
}

export interface Template {
  id: string;
  typ: string;
  title: string;
  subtitle: string;
  page: { w: number; h: number };
  /** QR symbol box (modules only). Print the quiet zone OUTSIDE this box: >= 4 modules of white. */
  qr: MmBox;
  fields: TemplateField[];
}

// ---- mc-v1: semester marks card -------------------------------------------------------------
// Layout: fields block on the left (rows 14 mm tall from y=96), QR right next to it (50 mm),
// so the farthest field is ~3 QR-widths from the QR (keeps homography extrapolation small).
const ROW_TOP = 96;
const ROW_H = 14;
const LABEL_X = 22;
const LABEL_W = 40;
const VALUE_X = 64;
const VALUE_W = 72;
const row = (i: number) => ROW_TOP + i * ROW_H;
const valueBox = (i: number): MmBox => ({ x: VALUE_X, y: row(i) + 2, w: VALUE_W, h: ROW_H - 4 });
const labelBox = (i: number): MmBox => ({ x: LABEL_X, y: row(i) + 2, w: LABEL_W, h: ROW_H - 4 });

export const MC_V1: Template = {
  id: 'mc-v1',
  typ: 'marks-card',
  title: 'Statement of Grades',
  subtitle: 'Semester Grade Report',
  page: { w: 210, h: 297 },
  qr: { x: 146, y: 108, w: 48, h: 48 },
  fields: [
    {
      key: 'name', path: ['f', 'name'], label: 'Name', kind: 'text', box: valueBox(0), labelBox: labelBox(0),
      input: { maxLen: 32, pattern: /^[A-Za-z][A-Za-z .'-]{1,31}$/, example: 'Ananya Rao' },
    },
    {
      key: 'usn', path: ['f', 'usn'], label: 'USN', kind: 'exact', box: valueBox(1), labelBox: labelBox(1),
      input: { maxLen: 12, pattern: /^[0-9A-Z]{6,12}$/, example: '1BM23CS042', hint: 'Capitals and digits only' },
    },
    {
      key: 'prog', path: ['f', 'prog'], label: 'Programme', kind: 'text', box: valueBox(2), labelBox: labelBox(2),
      input: { maxLen: 32, pattern: /^[A-Za-z0-9 .,&()'-]{2,32}$/, example: 'B.E. Computer Science' },
    },
    {
      key: 'sem', path: ['f', 'sem'], label: 'Semester', kind: 'exact', box: valueBox(3), labelBox: labelBox(3),
      input: { maxLen: 1, pattern: /^[1-8]$/, example: '5' },
    },
    {
      key: 'sgpa', path: ['f', 'sgpa'], label: 'SGPA', kind: 'exact', box: valueBox(4), labelBox: labelBox(4),
      input: { maxLen: 5, pattern: /^(10\.00|\d\.\d{2})$/, example: '7.20', hint: 'Two decimals, e.g. 7.20' },
    },
    {
      key: 'result', path: ['f', 'result'], label: 'Result', kind: 'text', box: valueBox(5), labelBox: labelBox(5),
      input: { maxLen: 12, pattern: /^[A-Z ]{2,12}$/, example: 'PASS' },
    },
    { key: 'id', path: ['id'], label: 'Certificate No.', kind: 'exact', box: valueBox(6), labelBox: labelBox(6) },
    { key: 'iat', path: ['iat'], label: 'Date of issue', kind: 'exact', box: valueBox(7), labelBox: labelBox(7) },
  ],
};

export const TEMPLATES: Record<string, Template> = { [MC_V1.id]: MC_V1 };

export function getTemplate(tpl: string): Template | null {
  return Object.prototype.hasOwnProperty.call(TEMPLATES, tpl) ? TEMPLATES[tpl] : null;
}

/** The sealed value of one field, read from a verified payload. */
export function sealedValue(payload: SealPayload, field: TemplateField): string {
  if (field.path[0] === 'f') return payload.f[field.path[1]] ?? '';
  if (field.path[0] === 'id') return payload.id;
  return payload.iat;
}

/** Fields the issuer types in (the rest, id and iat, are set by the server). */
export function inputFields(t: Template): TemplateField[] {
  return t.fields.filter((f) => f.path[0] === 'f');
}
