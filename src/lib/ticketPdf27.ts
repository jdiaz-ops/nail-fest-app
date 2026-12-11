import { readFileSync } from "fs";
import path from "path";

// Nail Fest 2027's ticket, one page per ticket (2026-12-12, the approved mockup 3: the mosaic with the event's card, the
// QR in a lilac card, the notice, then «Cuándo y dónde» with each day's hours). Drawn with the same PDFKit document
// as ticketPdf.ts; Amaranth for the titles, Inter for the small print. The fichas are the same six images as the page's.

const PL = "#5c3c5c";
const PINK = "#df6490";
const YELLOW = "#f3d946";
const TURQ = "#7adde2";
const LILAC = "#fbf1fa";
const SKY = "#dff6f7";
const CREAM = "#fff4c9";
const FICHAS = ["rayos", "ondas", "corazones", "aros", "estrellas", "flores"] as const;

export interface Nf27Assets {
  amaranthBold: Buffer;
  amaranth: Buffer;
  fichas: Record<(typeof FICHAS)[number], Buffer>;
}
let assets: Nf27Assets | null | undefined;
export function loadNf27Assets(): Nf27Assets | null {
  if (assets !== undefined) return assets;
  try {
    const fonts = path.join(process.cwd(), "src/lib/nailfest/fonts");
    const dir = path.join(process.cwd(), "src/lib/ticketPdfAssets");
    assets = {
      amaranthBold: readFileSync(path.join(fonts, "Amaranth-Bold.ttf")),
      amaranth: readFileSync(path.join(fonts, "Amaranth-Regular.ttf")),
      fichas: Object.fromEntries(FICHAS.map((n) => [n, readFileSync(path.join(dir, `ficha-${n}.jpg`))])) as Nf27Assets["fichas"],
    };
  } catch (err) {
    console.error("ticketPdf27: its faces or fichas couldn't be read — the usual ticket instead", err);
    assets = null;
  }
  return assets;
}

export interface Nf27Page {
  holder: string;
  /** «Entrada Gratis · CÓDIGO ABCD1234» pieces. */
  typeName: string;
  code: string;
  admits: number;
}

export interface Nf27Input {
  eventName: string;
  heroDays: string;
  heroMonth: string;
  heroDetail: string;
  when: [string, string][];
  placeName: string;
  placeSub: string;
  show: [string, string];
  qrFor: (page: number, x: number, y: number, size: number) => void;
  pages: Nf27Page[];
}

export const NF27_PAGE_W = 450;
export const NF27_PAGE_H = 860;

type Doc = PDFKit.PDFDocument;

export function drawNf27Page(doc: Doc, a: Nf27Assets, input: Nf27Input, index: number): void {
  const W = NF27_PAGE_W;
  const H = NF27_PAGE_H;
  const mx = 24;
  const cw = W - 2 * mx;
  const page = input.pages[index]!;
  doc.registerFont("a27b", a.amaranthBold);
  doc.registerFont("a27", a.amaranth);

  const fit = (text: string, font: string, size: number, width: number) => {
    doc.font(font).fontSize(size);
    let s = text;
    if (doc.widthOfString(s) <= width) return s;
    while (s.length > 1 && doc.widthOfString(`${s}…`) > width) s = s.slice(0, -1);
    return `${s.trim()}…`;
  };
  const card = (x: number, y: number, w: number, h: number, r: number, fill: string, bw = 2.2, shadow = 3) => {
    if (shadow) doc.roundedRect(x + shadow, y + shadow, w, h, r).fill(PL);
    doc.roundedRect(x, y, w, h, r).lineWidth(bw).fillAndStroke(fill, PL);
  };

  // The mosaic with the event's card: 4 × 2 fichas, the white card over them.
  const mosH = 168;
  doc.save();
  doc.rect(0, 0, W, mosH).clip();
  const order = ["rayos", "ondas", "corazones", "aros", "estrellas", "flores", "aros", "estrellas"] as const;
  order.forEach((n, i) => {
    const cx = (i % 4) * (W / 4);
    const cy = Math.floor(i / 4) * (mosH / 2);
    doc.save();
    doc.rect(cx, cy, W / 4, mosH / 2).clip();
    doc.image(a.fichas[n], cx, cy, { cover: [W / 4, mosH / 2], align: "center", valign: "center" });
    doc.restore();
  });
  doc.restore();
  doc.moveTo(0, mosH).lineTo(W, mosH).lineWidth(2.2).strokeColor(PL).stroke();
  const hx = mx - 4;
  const hy = 22;
  const hw = W - 2 * hx;
  const hh = 124;
  card(hx, hy, hw, hh, 18, "#ffffff", 2.2, 3.5);
  const px = hx + 18;
  doc.font("a27b").fontSize(26).fillColor(PL).text(fit(input.eventName, "a27b", 26, hw - 36), px, hy + 12, { lineBreak: false });
  doc.font("a27b").fontSize(66);
  const daysW = doc.widthOfString(input.heroDays);
  doc.fillColor(PINK).text(input.heroDays, px, hy + 36, { lineBreak: false });
  const tx = px + daysW + 9;
  doc.font("a27b").fontSize(19).fillColor(PL).text(fit(input.heroMonth, "a27b", 19, hx + hw - 14 - tx), tx, hy + 62, { lineBreak: false });
  doc.font("a27").fontSize(11.5).fillColor(PL).text(fit(input.heroDetail, "a27", 11.5, hx + hw - 14 - tx), tx, hy + 85, { lineBreak: false });

  // The QR in its lilac card.
  const cardY = mosH + 18;
  const qr = 212;
  const qBox = qr + 20;
  const cardH = 18 + qBox + 12 + 11 + 3 + 21 + 4 + 12 + 8 + 20 + 16;
  card(mx, cardY, cw, cardH, 17, LILAC, 2.2, 3.5);
  const bx = mx + (cw - qBox) / 2;
  const by = cardY + 18;
  doc.roundedRect(bx, by, qBox, qBox, 12).lineWidth(2.2).fillAndStroke("#ffffff", PL);
  input.qrFor(index, bx + 10, by + 10, qr);
  let y = by + qBox + 12;
  doc.font("a27b").fontSize(8.8).fillColor(PINK).text("TU ENTRADA", mx, y, { width: cw, align: "center", characterSpacing: 1.6, lineBreak: false });
  y += 11 + 3;
  doc.font("a27b").fontSize(19);
  const holder = `${page.holder} · ${page.typeName}`;
  doc.fillColor(PL).text(fit(holder, "a27b", 19, cw - 30), mx, y, { width: cw, align: "center", lineBreak: false });
  y += 21 + 4;
  doc.font("a27").fontSize(10.5).fillColor(PL).text(`CÓDIGO ${page.code}`, mx, y, { width: cw, align: "center", characterSpacing: 0.7, lineBreak: false });
  y += 12 + 8;
  const pill = page.admits === 1 ? "ADMITE 1 PERSONA" : `ADMITE ${page.admits} PERSONAS`;
  doc.font("a27b").fontSize(9.4);
  const pw = doc.widthOfString(pill, { characterSpacing: 0.6 }) + 30;
  doc.roundedRect(mx + (cw - pw) / 2, y, pw, 19, 9.5).lineWidth(1.6).fillAndStroke(YELLOW, PL);
  doc.fillColor(PL).text(pill, mx + (cw - pw) / 2 + 15, y + 5.2, { characterSpacing: 0.6, lineBreak: false });
  y = cardY + cardH;

  // The notice: bold first part, the rest regular.
  y += 14;
  const nPad = 12;
  doc.font("a27b").fontSize(11.2);
  const nh = doc.heightOfString(input.show.join(""), { width: cw - 2 * nPad - 6, lineGap: 1.5 }) + 2 * nPad - 2;
  card(mx, y, cw, nh, 13, CREAM, 2, 0);
  doc.font("a27b").fontSize(11.2).fillColor(PL).text(input.show[0], mx + nPad + 3, y + nPad - 1, { width: cw - 2 * nPad - 6, lineGap: 1.5, continued: true });
  doc.font("a27").fillColor(PL).text(input.show[1], { width: cw - 2 * nPad - 6, lineGap: 1.5 });
  y += nh + 20;

  // «Cuándo y dónde» with its wave and tiles.
  doc.font("a27b").fontSize(24).fillColor(PL).text("Cuándo y dónde", mx, y, { lineBreak: false });
  const wy = y + 31;
  doc.save();
  doc.moveTo(mx + 2, wy);
  for (let i = 0; i < 6; i++) {
    const x0 = mx + 2 + i * 18;
    doc.quadraticCurveTo(x0 + 4.5, wy - 6, x0 + 9, wy).quadraticCurveTo(x0 + 13.5, wy + 6, x0 + 18, wy);
  }
  doc.lineWidth(3.1).lineCap("round").strokeColor(TURQ).stroke();
  doc.restore();
  (["estrellas", "flores", "aros"] as const).forEach((n, i) => {
    const s = 27;
    const tx2 = mx + cw - (3 - i) * (s + 7) + 3;
    const ty2 = y - 1;
    doc.save();
    doc.translate(tx2 + s / 2, ty2 + s / 2).rotate([-6, 5, -4][i]!);
    doc.roundedRect(-s / 2 + 2, -s / 2 + 2, s, s, 7).fill(PL);
    doc.save();
    doc.roundedRect(-s / 2, -s / 2, s, s, 7).clip();
    doc.image(a.fichas[n], -s / 2, -s / 2, { cover: [s, s], align: "center", valign: "center" });
    doc.restore();
    doc.roundedRect(-s / 2, -s / 2, s, s, 7).lineWidth(2).strokeColor(PL).stroke();
    doc.restore();
  });
  y += 46;

  // The days: two side by side, one row each past two.
  const dayCard = (x: number, yy: number, w: number, label: string, hours: string, tint: string) => {
    const m = /^(\S+)\s+(\d{1,2})/.exec(label.trim());
    const dow = (m?.[1] ?? label).slice(0, 3).toUpperCase();
    const num = m?.[2] ?? "";
    const long = m ? `${m[1]!.charAt(0).toUpperCase()}${m[1]!.slice(1)} ${m[2]}` : label;
    const h = 54;
    card(x, yy, w, h, 13, tint, 2, 0);
    doc.save();
    doc.translate(x + 12 + 18, yy + h / 2).rotate(-4);
    doc.roundedRect(-18 + 1.5, -18 + 1.5, 36, 36, 10).fill(PL);
    doc.roundedRect(-18, -18, 36, 36, 10).lineWidth(1.8).fillAndStroke(YELLOW, PL);
    doc.font("a27b").fontSize(15).fillColor(PL).text(num, -18, -14, { width: 36, align: "center", lineBreak: false });
    doc.font("a27b").fontSize(7).fillColor(PL).text(dow, -18, 5, { width: 36, align: "center", characterSpacing: 0.5, lineBreak: false });
    doc.restore();
    const tx3 = x + 12 + 36 + 9;
    doc.font("a27b").fontSize(13.5).fillColor(PL).text(fit(long, "a27b", 13.5, w - (tx3 - x) - 8), tx3, yy + 11, { lineBreak: false });
    doc.font("a27").fontSize(10).fillColor(PL).text(fit(hours, "a27", 10, w - (tx3 - x) - 8), tx3, yy + 29, { lineBreak: false });
    return h;
  };
  const days = input.when;
  const tints = [SKY, LILAC, CREAM];
  if (days.length === 2) {
    const gw = (cw - 10) / 2;
    dayCard(mx, y, gw, days[0]![0], days[0]![1], tints[0]!);
    dayCard(mx + gw + 10, y, gw, days[1]![0], days[1]![1], tints[1]!);
    y += 54 + 10;
  } else {
    for (const [i, [label, hours]] of days.entries()) {
      dayCard(mx, y, cw, label, hours, tints[i % 3]!);
      y += 54 + 8;
    }
    y += 2;
  }
  // The place.
  const ph = input.placeSub ? 56 : 46;
  card(mx, y, cw, ph, 13, "#ffffff", 2, 0);
  doc.circle(mx + 12 + 14, y + ph / 2, 14).lineWidth(1.8).fillAndStroke(TURQ, PL);
  doc.save();
  doc.translate(mx + 12 + 14, y + ph / 2);
  doc.path("M0 8 C-6 2 -6 -7 0 -7 C6 -7 6 2 0 8 Z").lineWidth(1.5).strokeColor(PL).stroke();
  doc.circle(0, -2, 2).stroke();
  doc.restore();
  const ptx = mx + 12 + 28 + 10;
  doc.font("a27b").fontSize(12.5).fillColor(PL).text(fit(input.placeName, "a27b", 12.5, cw - (ptx - mx) - 12), ptx, y + (input.placeSub ? 11 : 15), { lineBreak: false });
  if (input.placeSub) doc.font("a27").fontSize(10.5).fillColor(PL).text(fit(input.placeSub, "a27", 10.5, cw - (ptx - mx) - 12), ptx, y + 30, { lineBreak: false });
  y += ph;

  // The foot.
  doc.font("a27").fontSize(10).fillColor(PL).text("Donde se reúne el mundo de las uñas · nailfest.lat", 0, H - 30, { width: W, align: "center", lineBreak: false });
  void y;
}
