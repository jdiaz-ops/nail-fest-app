import { readFileSync } from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { ticketNameOf } from "@/lib/imparables/tiers";
import { getOrgSettings } from "@/lib/settings";
import { formatDateInTz } from "@/lib/dateFormat";
import { formatHeroDate } from "@/lib/eventHeroDate";
import { parseScheduleDays } from "@/lib/eventSchedule";
import { confirmationCodeFor, ticketHolderName, ticketsFor, verifyQrToken } from "@/lib/ticket";
import { QR_RENDER_OPTS } from "@/lib/qr";
import { publicEventName } from "@/lib/eventDisplayName";
import { COVER_HOOK, PILLARS } from "@/lib/imparables/schedule";
import { ticketBannerFor, type TicketImparablesBanner } from "@/lib/imparables/promo";
import { drawNf27Page, loadNf27Assets, NF27_PAGE_H, NF27_PAGE_W } from "@/lib/ticketPdf27";

// One self-contained, printable ticket — attached to every confirmation
// send (sendTicketEmail.ts), to event emails that carry it (broadcasts.ts)
// and sent by WhatsApp (/api/ticket-pdf/[token]), so someone can save or
// print it, or show it at the door without the email. Since 2026-10-30 the
// team's boceto 3: the ticket as a festival one — the event's teal with its
// logo, «Nail Fest Cúcuta», the big «7 y 8» and where; past the perforation
// the white stub with its QR, her name and what kind, its code and whom it
// lets in —, then when and where, and the peach line on showing the QR. No
// cutting marks (the team). Since 2026-12-02 the ticket stands and each one
// has its own page, the shape of a phone: at Nail Fest Cúcuta's door the A4
// page's QR came out small on the phone, whose viewer wouldn't zoom, and the
// line slowed down. Opened on a phone the page fills its width and the QR
// two thirds of it, drawn as squares, sharp however close it's looked at;
// printed, the page fits a sheet whole. In the event page's faces (Fraunces
// Black, Inter); Helvetica if they can't be read, never no ticket. Since
// 2026-11-04, for the events the team turns it on for, Manicuristas
// Imparables' banner under the last ticket (the team's boceto A), all of it
// a link to the congress's page; that page a little taller to give it room.
export interface TicketPdfData {
  firstName: string;
  lastName?: string;
  eventName: string;
  venueName?: string;
  venueAddress?: string;
  /** «Cúcuta», after the place on the ticket. */
  city?: string;
  startsAt: Date;
  endsAt?: Date;
  /** Event.scheduleDays — see lib/eventSchedule.ts: each day with its hours under «Cuándo». */
  scheduleDays?: unknown;
  ticketTypeName?: string;
  ticketCount?: number;
  confirmationCode: string;
  qrToken: string;
  timezone: string;
  language: string;
  /** Manicuristas Imparables' banner, when this event's tickets carry it (lib/imparables/promo.ts ticketBannerFor). */
  imparables?: TicketImparablesBanner | null;
  /** Nail Fest 2027's ticket (lib/ticketPdf27.ts). */
  nf27?: boolean;
}

/** The file's name: «Entrada Nail Fest Bogota 2027.pdf» for Nail Fest 2027, «entrada-nailfest.pdf» for the rest. */
export function ticketPdfFileName(data: Pick<TicketPdfData, "nf27" | "eventName" | "startsAt" | "timezone" | "language">): string {
  if (!data.nf27) return "entrada-nailfest.pdf";
  const year = formatDateInTz(data.startsAt, { year: "numeric" }, data.timezone, data.language);
  const name = data.eventName.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w .-]/g, "").replace(/\s+/g, " ").trim();
  return `Entrada ${name}${name.includes(year) ? "" : ` ${year}`}.pdf`;
}

/** The QR of every sample ticket (the admin's looks at it, a test email's): a string that opens nothing, never a
 * signed ticket token, so a screenshot of one can't be scanned as a real ticket. */
export const SAMPLE_QR_TOKEN = "VISTA-PREVIA-NO-ES-UNA-ENTRADA-REAL";

// One page per ticket of the order: `qrToken` is ticket 1 (the one stored
// on the registration), and for a multi-ticket order the rest are derived
// from it — every caller gets the full set of QRs without passing them in.
// A token that doesn't verify just renders its one ticket — but the
// sample's, an order of several's tickets (2026-11-04: the admin's look at
// two tickets with Manicuristas Imparables' banner), each with the
// sample's QR.
function pagesFor(data: TicketPdfData): { qrToken: string; confirmationCode: string; ticketNumber: number }[] {
  const count = data.ticketCount ?? 1;
  const { valid, registrationId } = verifyQrToken(data.qrToken);
  if (count > 1 && data.qrToken === SAMPLE_QR_TOKEN) {
    return Array.from({ length: count }, (_, i) => ({ qrToken: SAMPLE_QR_TOKEN, confirmationCode: i ? `${data.confirmationCode}-${i + 1}` : data.confirmationCode, ticketNumber: i + 1 }));
  }
  if (count <= 1 || !valid || !registrationId) {
    return [{ qrToken: data.qrToken, confirmationCode: data.confirmationCode, ticketNumber: 1 }];
  }
  return ticketsFor(registrationId, count).map((t) =>
    t.ticketNumber === 1 ? { ...t, qrToken: data.qrToken, confirmationCode: data.confirmationCode } : t
  );
}

const PAGE_BG = "#faf9f7";
const TEAL_DEEP = "#0f7d75";
const MINT_TEXT = "#cdebe8";
const PEACH = "#ffc5a8";
const PEACH_SOFT = "#fff1ea";
const PINK = "#f6a5b8";
const CREAM = "#fff8e0";
const INK = "#17181c";
const GREY = "#5b5f6b";
const LINE = "#e3e1dc";

// A phone's page, in points (2026-12-02; A4 before): a ticket's whole page, as wide as the QR's two thirds allow.
const PAGE_W = 450;
/** The least a page is tall: the ticket, «Cuándo» and «Dónde», the notice and the footer, with the QR as big as it
 * goes; taller only when they need it, and under Manicuristas Imparables' banner. */
const PAGE_H = 860;
const MX = 24;
const CW = PAGE_W - 2 * MX;
/** The QR's side: as big as the page's room allows between these. */
const QR_MAX = 300;
const QR_MIN = 220;

/** The QR as squares (2026-12-02; a PNG before), so it stays sharp however close it's looked at: its dark modules,
 * row by row in runs, one path filled at once — no seam between them —, two modules of white around them, inside
 * `size`. The same code as the email's image (QR_RENDER_OPTS's correction level). */
function drawQr(doc: PDFKit.PDFDocument, token: string, x: number, y: number, size: number) {
  const { modules } = QRCode.create(token, { errorCorrectionLevel: QR_RENDER_OPTS.errorCorrectionLevel });
  const n = modules.size;
  const quiet = 2;
  const m = size / (n + 2 * quiet);
  doc.save();
  doc.rect(x, y, size, size).fill("#ffffff");
  for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      if (!modules.get(r, c)) {
        c++;
        continue;
      }
      const start = c;
      while (c < n && modules.get(r, c)) c++;
      doc.rect(x + (quiet + start) * m, y + (quiet + r) * m, (c - start) * m, m);
    }
  }
  doc.fill("#000000");
  doc.restore();
}

// Its faces and its logo, read once (they ship with every function: next.config.js' outputFileTracingIncludes).
type Assets = { display: Buffer; regular: Buffer; bold: Buffer; heavy: Buffer; logo: Buffer };
let assets: Assets | null | undefined;
function loadAssets(): Assets | null {
  if (assets !== undefined) return assets;
  try {
    const dir = path.join(process.cwd(), "src/lib/ticketPdfAssets");
    assets = {
      display: readFileSync(path.join(process.cwd(), "src/lib/nailfest/fonts/Fraunces-Black.ttf")),
      regular: readFileSync(path.join(dir, "Inter-Regular.ttf")),
      bold: readFileSync(path.join(dir, "Inter-Bold.ttf")),
      heavy: readFileSync(path.join(dir, "Inter-ExtraBold.ttf")),
      logo: readFileSync(path.join(dir, "logo.png")),
    };
  } catch (err) {
    console.error("ticketPdf: its faces couldn't be read — Helvetica instead", err);
    assets = null;
  }
  return assets;
}

// The banner's faces (the congress's: Cinzel and Manrope) and its group photo — on bone, fading into it on the left
// and at the bottom. Without them, no banner: the ticket as always.
type BannerArt = { name: Buffer; big: Buffer; sans: Buffer; group: Buffer };
let bannerArt: BannerArt | null | undefined;
function loadBannerArt(): BannerArt | null {
  if (bannerArt !== undefined) return bannerArt;
  try {
    const fonts = path.join(process.cwd(), "src/lib/imparables/diplomaAssets");
    bannerArt = {
      name: readFileSync(path.join(fonts, "Cinzel-Bold.ttf")),
      big: readFileSync(path.join(fonts, "Cinzel-Black.ttf")),
      sans: readFileSync(path.join(fonts, "Manrope-ExtraBold.ttf")),
      group: readFileSync(path.join(process.cwd(), "src/lib/ticketPdfAssets/imparables-grupo.jpg")),
    };
  } catch (err) {
    console.error("ticketPdf: Manicuristas Imparables' banner couldn't be read — the ticket without it", err);
    bannerArt = null;
  }
  return bannerArt;
}

// The congress's colors, as its landing has them.
const IMP_BONE = "#ede8e1";
const IMP_CARD = "#f7f3ec";
const IMP_LINE = "#dcd2c3";
const IMP_GOLD = "#c9a46a";
const IMP_BRONZE = "#8c6a3e";
const IMP_INK = "#141414";
/** The banner's height: the last page that much taller (and its gap). */
const BANNER_H = 206;
/** The group photo's shape (src/lib/ticketPdfAssets/imparables-grupo.jpg, 640 × 350). */
const GROUP_RATIO = 350 / 640;
/** The tiara's star, in its 190-wide drawing. */
const STAR: [number, number][] = [[95, 8], [99.4, 19], [111, 19.6], [101.9, 26.8], [105, 38], [95, 31.6], [85, 38], [88.1, 26.8], [79, 19.6], [90.6, 19]];

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

/** «Cuándo»: each day with its hours — «Sábado 7 de noviembre», «10:00 a. m. a 6:00 p. m.». */
function whenLines(data: TicketPdfData): [string, string][] {
  const tz = data.timezone;
  const day = (d: Date) => cap(formatDateInTz(d, { weekday: "long", day: "numeric", month: "long" }, tz, data.language).replace(",", ""));
  const clock = (d: Date) => formatDateInTz(d, { hour: "numeric", minute: "2-digit" }, tz, data.language);
  const days = parseScheduleDays(data.scheduleDays).sort((a, b) => new Date(a.opensAt).getTime() - new Date(b.opensAt).getTime());
  if (days.length) return days.map((d) => [day(new Date(d.opensAt)), `${clock(new Date(d.opensAt))} a ${clock(new Date(d.closesAt))}`]);
  const end = data.endsAt ?? null;
  if (!end || day(end) === day(data.startsAt)) return [[day(data.startsAt), end ? `${clock(data.startsAt)} a ${clock(end)}` : `Desde las ${clock(data.startsAt)}`]];
  return [
    [day(data.startsAt), `Desde las ${clock(data.startsAt)}`],
    [day(end), `Hasta las ${clock(end)}`],
  ];
}

export async function renderTicketPdfBuffer(data: TicketPdfData): Promise<Buffer> {
  const pages = pagesFor(data);
  const attendeeName = [data.firstName, data.lastName].filter(Boolean).join(" ").trim() || "—";
  const hero = formatHeroDate(data.startsAt, data.endsAt ?? null, data.timezone, data.language);
  const year = formatDateInTz(data.startsAt, { year: "numeric" }, data.timezone, data.language);
  const when = whenLines(data);
  const place = data.venueName || data.venueAddress || "";
  const placeLine = [place, data.city].filter(Boolean).join(" · ");
  const several = pages.length > 1;
  const allDays = when.length === 2 ? "los dos días" : when.length > 2 ? "todos los días" : "";
  const show = several
    ? [
        "Cada persona presenta su propio código QR en la entrada",
        `, impreso o en el celular.${allDays ? ` Sirven ${allDays}: pueden entrar y salir.` : ""}`,
      ]
    : ["Presenta el código QR en la entrada", `, impreso o en tu celular.${allDays ? ` Sirve ${allDays}: puedes entrar y salir.` : ""}`];
  const found = loadAssets();
  const art = data.imparables ? loadBannerArt() : null;
  const banner = data.imparables && art ? data.imparables : null;

  const a27 = data.nf27 ? loadNf27Assets() : null;
  if (a27) {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: [NF27_PAGE_W, NF27_PAGE_H], margin: 0, autoFirstPage: false });
      const chunks: Buffer[] = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);
      const admits = several ? 1 : Math.max(1, data.ticketCount ?? 1);
      const input = {
        eventName: data.eventName,
        heroDays: hero.days,
        heroMonth: hero.month,
        heroDetail: hero.detail,
        when,
        placeName: place || data.city || "Por anunciar",
        placeSub: place ? [data.venueName ? data.venueAddress : null, data.city].filter(Boolean).join(", ") : "",
        show: [show[0]!, show[1]!] as [string, string],
        qrFor: (i: number, x: number, y: number, size: number) => drawQr(doc, pages[i]!.qrToken, x, y, size),
        pages: pages.map((p) => ({
          holder: ticketHolderName(attendeeName, p.ticketNumber),
          typeName: data.ticketTypeName ?? "Entrada",
          code: p.confirmationCode,
          admits,
        })),
      };
      try {
        pages.forEach((_, index) => {
          doc.addPage({ size: [NF27_PAGE_W, NF27_PAGE_H], margin: 0 });
          doc.rect(0, 0, NF27_PAGE_W, NF27_PAGE_H).fill(PAGE_BG);
          drawNf27Page(doc, a27, input, index);
        });
        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: [PAGE_W, PAGE_H], margin: 0, autoFirstPage: false });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const F = found
      ? { display: "display", regular: "regular", bold: "bold", heavy: "heavy" }
      : { display: "Helvetica-Bold", regular: "Helvetica", bold: "Helvetica-Bold", heavy: "Helvetica-Bold" };
    if (found) {
      doc.registerFont("display", found.display);
      doc.registerFont("regular", found.regular);
      doc.registerFont("bold", found.bold);
      doc.registerFont("heavy", found.heavy);
    }
    if (banner && art) {
      doc.registerFont("impName", art.name);
      doc.registerFont("impBig", art.big);
      doc.registerFont("impSans", art.sans);
    }
    // Where a line's baseline falls under its top, for setting two faces on one baseline.
    const ascent = (font: string, size: number) => {
      doc.font(font).fontSize(size);
      return ((doc as unknown as { _font: { ascender: number } })._font.ascender / 1000) * size;
    };
    // A line cut to a width, with «…».
    const fitLine = (text: string, font: string, size: number, width: number) => {
      doc.font(font).fontSize(size);
      if (doc.widthOfString(text) <= width) return text;
      let cut = text;
      while (cut.length > 1 && doc.widthOfString(`${cut}…`) > width) cut = cut.slice(0, -1);
      // At a word's end when one is near.
      const space = cut.lastIndexOf(" ");
      if (space > cut.length * 0.6) cut = cut.slice(0, space);
      return `${cut.replace(/[·,\s]+$/, "")}…`;
    };
    // A line set by its baseline.
    const onBaseline = (text: string, font: string, size: number, color: string, x: number, baseline: number, o: PDFKit.Mixins.TextOptions = {}) => {
      const top = baseline - ascent(font, size);
      doc.font(font).fontSize(size).fillColor(color).text(text, x, top, { lineBreak: false, ...o });
    };

    // The ticket, standing (2026-12-02): the teal part on top — the logo, the event, its days, where —, then, past the
    // perforation, the white stub: the QR as big as the page allows, whose ticket it is, what kind, its code and whom
    // it lets in.
    const padX = 22;
    const padY = 18;
    const iw = CW - 2 * padX;
    const logoW = 66;
    const logoH = found ? (logoW - 15) * (209 / 260) + 9 : 0;
    const daysSize = 34.5;
    const monthSize = 12.75;
    doc.font(F.display).fontSize(28.5);
    const nameSize = Math.min(28.5, (28.5 * iw) / Math.max(1, doc.widthOfString(data.eventName)));
    const placeH = placeLine ? 10.5 * 1.25 : 0;
    const headerH = padY + (found ? logoH : 10) + 12 + nameSize * 1.06 + daysSize + 3 + placeH + padY;
    // The stub under the QR: perforation to QR, QR to her name, her name, its line, the pill, the bottom.
    const qrTop = 24;
    const holderSize0 = 18;
    const stubExtra = qrTop + 12 + holderSize0 * 1.2 + 6 + 9.4 * 1.2 + 9 + 16.5 + 20;

    function ticket(y: number, index: number, qr: number): number {
      const page = pages[index]!;
      const x = MX;
      const seamY = y + headerH;
      const h = headerH + qr + stubExtra;
      doc.save();
      doc.roundedRect(x, y, CW, h, 15).clip();
      doc.rect(x, y, CW, headerH).fill(TEAL_DEEP);
      doc.rect(x, seamY, CW, h - headerH).fill("#ffffff");
      doc.restore();
      doc.save();
      doc.moveTo(x + 14, seamY + 1).lineTo(x + CW - 14, seamY + 1).lineWidth(2).dash(5, { space: 4 }).strokeColor(LINE).stroke();
      doc.restore();
      doc.circle(x, seamY, 11.25).fill(PAGE_BG);
      doc.circle(x + CW, seamY, 11.25).fill(PAGE_BG);

      // The teal part.
      const ix = x + padX;
      let cy = y + padY;
      if (found) {
        doc.roundedRect(ix, cy, logoW, logoH, 10.5).fill(CREAM);
        doc.image(found.logo, ix + 7.5, cy + 4.5, { width: logoW - 15 });
      }
      const label = several ? `ENTRADA ${page.ticketNumber} DE ${pages.length}` : "TU ENTRADA";
      doc.font(F.heavy).fontSize(9);
      const labelW = doc.widthOfString(label, { characterSpacing: 1.6 });
      onBaseline(label, F.heavy, 9, PEACH, ix + iw - labelW, cy + (found ? logoH / 2 : 0) + 3.2, { characterSpacing: 1.6 });
      cy += (found ? logoH : 10) + 12;
      onBaseline(data.eventName, F.display, nameSize, "#ffffff", ix, cy + nameSize * 0.82);
      cy += nameSize * 1.06;
      const baseline = cy + daysSize * 0.8;
      onBaseline(hero.days, F.display, daysSize, PEACH, ix, baseline);
      doc.font(F.display).fontSize(daysSize);
      const daysW = doc.widthOfString(hero.days);
      onBaseline(`${hero.month} · ${year}`, F.bold, monthSize, "#ffffff", ix + daysW + 7.5, baseline, { width: iw - daysW - 7.5, ellipsis: true });
      cy = baseline + daysSize * 0.2 + 3;
      // The place, on one line («…» when it's longer: «Dónde» has it whole).
      if (placeLine) doc.font(F.regular).fontSize(10.5).fillColor(MINT_TEXT).text(fitLine(placeLine, F.regular, 10.5, iw), ix, cy, { lineBreak: false });

      // The stub: the QR; under it whose ticket it is, what kind and its code, and whom it lets in.
      const qy = seamY + qrTop;
      drawQr(doc, page.qrToken, x + (CW - qr) / 2, qy, qr);
      let sy = qy + qr + 12;
      const holder = ticketHolderName(attendeeName, page.ticketNumber);
      doc.font(F.bold).fontSize(holderSize0);
      const holderW = doc.widthOfString(holder);
      const holderSize = holderW > iw ? Math.max(13, (holderSize0 * iw) / holderW) : holderSize0;
      doc.font(F.bold).fontSize(holderSize).fillColor(INK);
      doc.text(fitLine(holder, F.bold, holderSize, iw), x, sy + (holderSize0 - holderSize) * 0.6, { width: CW, align: "center", lineBreak: false });
      sy += holderSize0 * 1.2 + 6;
      const code = `CÓDIGO ${page.confirmationCode}`;
      let line = `${(data.ticketTypeName ?? "Entrada").toUpperCase()} · ${code}`;
      doc.font(F.bold).fontSize(9.4);
      if (doc.widthOfString(line, { characterSpacing: 1.3 }) > iw) line = code;
      doc.font(F.bold).fontSize(9.4).fillColor(GREY).text(line, x, sy, { width: CW, align: "center", characterSpacing: 1.3, lineBreak: false });
      sy += 9.4 * 1.2 + 9;
      const admits = several ? 1 : Math.max(1, data.ticketCount ?? 1);
      const pill = admits === 1 ? "ADMITE 1 PERSONA" : `ADMITE ${admits} PERSONAS`;
      doc.font(F.heavy).fontSize(9.4);
      const pillW = doc.widthOfString(pill, { characterSpacing: 0.6 }) + 18;
      const pillH = 16.5;
      const pillX = x + (CW - pillW) / 2;
      doc.roundedRect(pillX, sy, pillW, pillH, pillH / 2).fill(PINK);
      onBaseline(pill, F.heavy, 9.4, "#ffffff", pillX + 9, sy + pillH / 2 + 9.4 * 0.36, { characterSpacing: 0.6 });
      return y + h;
    }

    // «Cuándo» and «Dónde», side by side, as tall as the taller.
    const boxGap = 13.5;
    const boxW = (CW - boxGap) / 2;
    const boxPad = 15;
    const boxPadX = 16.5;
    const boxTw = boxW - 2 * boxPadX;
    const whereRows: [string, string | null][] = place
      ? [[place, [data.venueName ? data.venueAddress : null, data.city].filter(Boolean).join(", ") || null]]
      : [[data.city || "Por anunciar", null]];
    const measureRows = (rows: [string, string | null][]) =>
      rows.reduce((sum, [title, sub]) => {
        doc.font(F.bold).fontSize(12);
        const t = doc.heightOfString(title, { width: boxTw }) + 6;
        doc.font(F.regular).fontSize(10.5);
        return sum + t + (sub ? doc.heightOfString(sub, { width: boxTw }) + 1.5 : 0);
      }, 0);
    const boxesH = 2 * boxPad + 9 * 1.3 + Math.max(measureRows(when), measureRows(whereRows));
    function boxes(y: number): number {
      const box = (x: number, title: string, rows: [string, string | null][]) => {
        doc.roundedRect(x, y, boxW, boxesH, 13.5).fillAndStroke("#ffffff", LINE);
        doc.lineWidth(0.75);
        doc.font(F.heavy).fontSize(9).fillColor(TEAL_DEEP).text(title, x + boxPadX, y + boxPad, { characterSpacing: 1.45, lineBreak: false });
        let cy = y + boxPad + 9 * 1.3;
        for (const [t, sub] of rows) {
          cy += 6;
          doc.font(F.bold).fontSize(12).fillColor(INK).text(t, x + boxPadX, cy, { width: boxTw });
          cy += doc.heightOfString(t, { width: boxTw });
          if (sub) {
            cy += 1.5;
            doc.font(F.regular).fontSize(10.5).fillColor(GREY).text(sub, x + boxPadX, cy, { width: boxTw });
            cy += doc.heightOfString(sub, { width: boxTw });
          }
        }
      };
      doc.lineWidth(0.75);
      box(MX, "CUÁNDO", when);
      box(MX + boxW + boxGap, "DÓNDE", whereRows);
      return y + boxesH;
    }

    // The peach line on showing the QR.
    const showPadX = 16.5;
    const showPad = 13.5;
    const showTw = CW - 2 * showPadX;
    doc.font(F.bold).fontSize(11.25);
    const showH = doc.heightOfString(show.join(""), { width: showTw, lineGap: 2 }) + 2 * showPad;
    function showLine(y: number): number {
      doc.roundedRect(MX, y, CW, showH, 13.5).fill(PEACH_SOFT);
      doc.font(F.bold).fontSize(11.25).fillColor(INK).text(show[0]!, MX + showPadX, y + showPad, { width: showTw, lineGap: 2, continued: true });
      doc.font(F.regular).fillColor(INK).text(show[1]!, { width: showTw, lineGap: 2 });
      return y + showH;
    }

    // At the page's foot.
    function footer(pageH: number) {
      const parts: [string, string, string][] = [
        ["Donde se reúne el mundo de las uñas · ", F.regular, GREY],
        ["@nailfest_co", F.bold, TEAL_DEEP],
        [" · nailfest.lat", F.regular, GREY],
      ];
      const widths = parts.map(([t, f]) => {
        doc.font(f).fontSize(9.75);
        return doc.widthOfString(t);
      });
      let x = (PAGE_W - widths.reduce((a, b) => a + b, 0)) / 2;
      parts.forEach(([t, f, c], i) => {
        doc.font(f).fontSize(9.75).fillColor(c).text(t, x, pageH - 30, { lineBreak: false });
        x += widths[i]!;
      });
    }

    // Manicuristas Imparables' banner (the team's boceto A, 2026-11-04): the landing's cover — bone and its rays,
    // the mark with its pillars, the promise and a button on the left; the group photo on the right, the day over
    // it. All of it opens the congress's page.
    function imparablesBanner(y: number, h: number) {
      const promo = banner!;
      const x = MX;
      const w = CW;
      const leftW = w * 0.52;
      const cx = x + leftW / 2;
      const pw = w * 0.535;
      const px = x + w - pw + 4;
      const ph = pw * GROUP_RATIO;
      const widthOf = (text: string, font: string, size: number, spacing = 0) => {
        doc.font(font).fontSize(size);
        return doc.widthOfString(text, { characterSpacing: spacing }) - spacing;
      };
      // One line, centered on `mx`, never wrapped.
      const mid = (text: string, font: string, size: number, color: string, mx: number, top: number, spacing = 0) => {
        const tw = widthOf(text, font, size, spacing);
        doc.font(font).fontSize(size).fillColor(color).text(text, mx - tw / 2, top, { lineBreak: false, characterSpacing: spacing });
      };

      // The ground: bone, its rays from above the mark — fading out downward and before the photo —, the photo.
      doc.save();
      doc.roundedRect(x, y, w, h, 14).clip();
      doc.rect(x, y, w, h).fill(IMP_BONE);
      doc.save();
      doc.fillColor("#ffffff").fillOpacity(0.6);
      const ry = y - 14;
      for (let deg = 3; deg < 180; deg += 6) {
        const a = (deg * Math.PI) / 180;
        const d = (1.2 * Math.PI) / 180;
        doc.polygon([cx, ry], [cx + Math.cos(a - d) * 900, ry + Math.sin(a - d) * 900], [cx + Math.cos(a + d) * 900, ry + Math.sin(a + d) * 900]).fill();
      }
      doc.restore();
      const down = doc.linearGradient(0, y + h * 0.4, 0, y + h);
      down.stop(0, IMP_BONE, 0).stop(1, IMP_BONE, 1);
      doc.rect(x, y + h * 0.4, w, h * 0.6).fill(down);
      const across = doc.linearGradient(px - 30, 0, px, 0);
      across.stop(0, IMP_BONE, 0).stop(1, IMP_BONE, 1);
      doc.rect(px - 30, y, 30, h).fill(across);
      doc.rect(px, y, x + w - px, h).fill(IMP_BONE);
      doc.image(art!.group, px, y + h - ph + 1, { width: pw });
      doc.restore();
      doc.save();
      doc.roundedRect(x + 0.5, y + 0.5, w - 1, h - 1, 14).lineWidth(1).strokeColor(IMP_LINE).stroke();
      doc.restore();

      // The mark: the tiara, MANICURISTAS, IMPARABLES and its pillars.
      const big = Math.min(33, (33 * (leftW - 44)) / widthOf("IMPARABLES", "impBig", 33));
      const top = y + 16;
      const tw = big * 1.62;
      doc.save();
      doc.translate(cx - tw / 2, top).scale(tw / 190);
      doc.path("M6 48 Q95 -4 184 48").lineWidth(2.6).strokeColor(IMP_GOLD).stroke();
      doc.path("M30 46 Q95 12 160 46").lineWidth(1.2).strokeOpacity(0.7).strokeColor(IMP_GOLD).stroke();
      doc.polygon(...STAR).fillOpacity(1).fill(IMP_GOLD);
      doc.restore();
      mid("MANICURISTAS", "impName", big * 0.318, IMP_INK, cx, top + big * 0.45, big * 0.097);
      mid("IMPARABLES", "impBig", big, IMP_BRONZE, cx, top + big * 0.75);
      const pillars = Math.max(7, big * 0.224);
      mid(PILLARS.toUpperCase(), "impName", pillars, IMP_INK, cx, top + big * 1.93, big * 0.055);

      // The promise and the button.
      let cy = top + big * 1.93 + pillars * 1.3 + 11;
      doc.font("impSans").fontSize(12.5).fillColor(IMP_INK).text(COVER_HOOK.join(" "), x + 20, cy, { width: leftW - 40, align: "center", lineGap: 1.2 });
      cy = doc.y + 11;
      const label = "Aprende cómo lo hicieron";
      const lw = widthOf(label, "impSans", 11);
      const bw = lw + 44;
      const bx = cx - bw / 2;
      doc.roundedRect(bx, cy, bw, 28, 9).fill(IMP_GOLD);
      doc.font("impSans").fontSize(11).fillColor(IMP_INK).text(label, bx + 14, cy + (28 - 11 * 1.25) / 2 + 1, { lineBreak: false });
      const ax = bx + 14 + lw + 7.5;
      const ay = cy + 14;
      doc.save();
      doc.moveTo(ax, ay).lineTo(ax + 9.5, ay).moveTo(ax + 5.8, ay - 3.7).lineTo(ax + 9.5, ay).lineTo(ax + 5.8, ay + 3.7);
      doc.lineWidth(1.7).lineCap("round").lineJoin("round").strokeColor(IMP_INK).stroke();
      doc.restore();

      // The day and what it is, over the photo.
      const pill = `${promo.date} · ${promo.note}`;
      const pillW = widthOf(pill, "impSans", 8.6) + 22;
      const pillX = x + w - 14 - pillW;
      doc.roundedRect(pillX, y + 13, pillW, 20, 10).lineWidth(0.8).fillAndStroke(IMP_CARD, IMP_LINE);
      mid(pill, "impSans", 8.6, IMP_INK, pillX + pillW / 2, y + 13 + (20 - 8.6 * 1.25) / 2 + 0.6);

      doc.link(x, y, w, h, promo.url);
    }

    // One ticket a page (2026-12-02; two shared one before, each QR half this size): the QR as big as the room left
    // allows, between QR_MIN and QR_MAX, the same on every page; a page taller than PAGE_H only when its content needs
    // it. Manicuristas Imparables' banner, when it goes, under the last ticket's notice, its page that much taller.
    const top = 24;
    const below = 16 + boxesH + 12 + showH;
    const qr = Math.round(Math.max(QR_MIN, Math.min(QR_MAX, PAGE_H - 40 - top - headerH - stubExtra - below)));
    const pageH = Math.max(PAGE_H, Math.ceil(top + headerH + qr + stubExtra + below + 40));
    pages.forEach((_, index) => {
      const withBanner = banner !== null && index === pages.length - 1;
      const h = pageH + (withBanner ? BANNER_H + 14 : 0);
      doc.addPage({ size: [PAGE_W, h], margin: 0 });
      doc.rect(0, 0, PAGE_W, h).fill(PAGE_BG);
      let y = ticket(top, index, qr);
      y = boxes(y + 16);
      y = showLine(y + 12);
      if (withBanner) imparablesBanner(y + 14, BANNER_H);
      footer(h);
    });
    doc.end();
  });
}

/** Loads everything renderTicketPdfBuffer needs straight from a
 * registration id — shared by /api/ticket-pdf/[token] (the public URL
 * WhatsApp document sends point at) and anywhere else that needs "just
 * render this person's ticket" without duplicating the field mapping
 * sendTicketEmail.ts already does inline for the email attachment. Same
 * confirmationCode derivation as that file (last 8 chars of the
 * registration id, uppercased) — kept identical so the code shown to
 * someone never disagrees between the email and a WhatsApp resend.
 * Returns null for anything that isn't a real, confirmed, QR-issued
 * registration — never partially renders a ticket for a draft/cancelled
 * one. */
export async function buildTicketPdfDataForRegistration(registrationId: string): Promise<TicketPdfData | null> {
  const registration = await db.registration.findUnique({
    where: { id: registrationId },
    include: { person: true, event: true, ticketType: true },
  });
  if (!registration || !registration.qrToken || registration.status !== "CONFIRMED") return null;

  const orgSettings = await getOrgSettings();
  return {
    firstName: registration.person.firstName ?? "",
    lastName: registration.person.lastName ?? undefined,
    eventName: publicEventName(registration.event),
    venueName: registration.event.venueName ?? undefined,
    venueAddress: registration.event.venueAddress ?? undefined,
    city: registration.event.city || undefined,
    startsAt: registration.event.startsAt,
    endsAt: registration.event.endsAt ?? undefined,
    scheduleDays: registration.event.scheduleDays,
    // Her ticket level's name, when she has one (lib/imparables/tiers.ts).
    ticketTypeName: ticketNameOf(registration),
    ticketCount: registration.ticketCount ?? undefined,
    confirmationCode: confirmationCodeFor(registration.id),
    qrToken: registration.qrToken,
    timezone: orgSettings.timezone,
    language: orgSettings.language,
    imparables: await ticketBannerFor(registration.event),
    nf27: registration.event.theme === "NAIL_FEST_2027",
  };
}
