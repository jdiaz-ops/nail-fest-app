import { htmlToPlainText } from "@/lib/email/templates";
import { MAIL_BG_27, ticketCube } from "./confirmationEmail27";
import { isolateTicketTag, TICKET_TAG, WHEN_TAG, ticketCards, ticketLines, type OrderTickets } from "./eventTickets";
import { BG, FONTS, GREY, INK, LINE, MINT, MINT_LINE, MINT_TEXT, PAGE, PEACH_SOFT, PINK, TEAL_DEEP, TEAL_INK, band, button, display, esc, eventHeading, sans, table, type EventHeading } from "./confirmationEmail";

// Nail Fest's design for an event's emails (Correos del evento, 2026-10-30,
// the team's boceto), chosen per event (Event.broadcastDesign "NAIL_FEST"):
// each email as it was written — its subject, body, links and images — in the
// event's frame: the logo, its name and days as its page writes them, its
// place, an optional band («Falta 1 semana», EmailBroadcast.designBand, as
// it's written), her «Asistiré» image and a colleague to invite — right after
// its message, before its doubts (the team, same day) —, and a footer with
// help and Instagram; in the faces of its page (confirmationEmail.ts).
// The email's own banner, the wide image it opens with, gives way to the
// frame's header (the team: it said the same twice). Its body is ordered on the way: a line that
// starts with an emoji becomes a row with the emoji in its own column (lines
// right under it line up with its words), a short line ending in «:» a
// subtitle, a ⚠️ line a box, an image full width with round corners, a link
// alone on its line a button — and what comes after a horizontal line, its own
// card (mint, titled by its first line when that's a subtitle, like
// «Resolvemos tus dudas:»). Lines written in one paragraph (Shift+Enter) are
// read as the lines they are. Tables, inline styles and no positioning: Gmail
// drops <style> for accounts that aren't Google's, and position and negative
// margins everywhere (the team's test, 2026-10-30). Nothing here touches the
// database: lib/nailfest/eventEmailFrame.ts brings the event's part.

export interface NailFestEventEmailFrame {
  eventName: string;
  /** «Nail Fest Cúcuta» and the big «7 y 8 de noviembre», as its page writes them. */
  heading: EventHeading;
  venue: string | null;
  /** WhatsApp with the event's invitation written, for «¿Vas con una colega?». */
  share: { url: string; free: boolean };
  /** The team's WhatsApp, when there's one. */
  helpUrl: string | null;
  instagram: { handle: string; url: string };
  logo: string;
  /** The «Asistiré» template, empty, for her card. */
  asistireImage: string;
  site: { url: string; host: string };
  /** The event's days with their hours and its place, for «{{CUANDO_Y_DONDE}}» (eventEmailFrame.ts). */
  when?: { days: [string, string][]; venue: { name: string | null; address: string | null } };
  /** Nail Fest 2027's look (approved 2026-12-12): its header picture and the fichas strip; none: the usual design. */
  nf27?: { header: { url: string; width: number; height: number } | null; strip: string };
  /** Nail Fest 2027's «Invitado especial» (the event page's guest block); none: no such module (guest.ts). */
  guest?: { name: string; photo: string } | null;
}

export interface NailFestEventEmailContent {
  subject: string;
  /** The body as the editor stores it (sanitized). */
  bodyHtml: string;
  /** The band under the header; none when empty. */
  band: string | null;
  /** Her page to make her «Asistiré» image; no card without one (or when the email leaves it out). */
  asistire: string | null;
  /** Whether it invites a colleague (EmailBroadcast.designColega). */
  colega: boolean;
  /** Whether it shows the «Invitado especial» card (EmailBroadcast.designInvitado); only with the 2027 look and a guest. */
  invitado?: boolean;
  /** Her tickets, for where it says «{{BOLETA}}» (eventTickets.ts); none, nothing there. */
  tickets?: OrderTickets | null;
  /** The email's banner to leave out (eventEmailFrame.ts's bannerOf): the src of the wide image it opens with. */
  banner: string | null;
}

// Nail Fest 2027's look is the same email with its colors and faces swapped (plum ink, Amaranth, yellow buttons, lilac cards
// with plum borders): `look27` is on only while nailFestEventEmail builds one (everything here is synchronous).
let look27 = false;
const PL = "#5c3c5c";
const A27 = "Amaranth, 'Trebuchet MS', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const ink = () => (look27 ? PL : INK);
const textc = () => (look27 ? PL : "#2b2d33");
const linkc = () => (look27 ? "#df6490" : TEAL_DEEP);
const F = (size: number, weight = 400, color = INK, extra = "") =>
  look27 ? `font-family:${A27};font-size:${size}px;font-weight:${weight >= 600 ? 700 : 400};color:${color === "#ffffff" ? "#ffffff" : PL};${extra}` : sans(size, weight, color, extra);
const DIS = (size: number, weight = 900, color = INK, extra = "") =>
  look27 ? `font-family:${A27};font-size:${size + 2}px;font-weight:700;color:${color === "#ffffff" ? "#ffffff" : PL};line-height:1.15;${extra}` : display(size, weight, color, extra);
const BTN = (href: string, label: string, colors?: string) =>
  look27
    ? `<a href="${esc(href)}" style="display:inline-block;padding:12px 26px;border-radius:999px;background:${colors?.includes("#ffffff") ? "#ffffff" : "#f3d946"};color:${PL};border:3px solid ${PL};box-shadow:0 4px 0 ${PL};text-decoration:none;${F(16, 700, PL)}">${label}</a>`
    : colors
      ? button(href, label, colors)
      : button(href, label);

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const BLOCKS = new Set(["p", "h1", "h2", "h3", "ul", "ol", "hr", "figure", "img", "blockquote", "iframe"]);

interface Block {
  tag: string;
  attrs: string;
  inner: string;
  outer: string;
}

/** The body's top-level elements, in order — the editor stores well-formed HTML; loose text becomes a paragraph. */
export function topBlocks(html: string): Block[] {
  const blocks: Block[] = [];
  const tags = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
  const loose = (text: string) => {
    if (text.trim()) blocks.push({ tag: "p", attrs: "", inner: text.trim(), outer: `<p>${text.trim()}</p>` });
  };
  let depth = 0;
  let open = { tag: "", attrs: "", start: 0, innerStart: 0 };
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = tags.exec(html))) {
    const [whole, close, raw, attrs] = m;
    const tag = raw!.toLowerCase();
    const single = VOID.has(tag) || /\/\s*$/.test(attrs!);
    if (depth === 0) {
      if (close) continue;
      loose(html.slice(last, m.index));
      last = m.index + whole.length;
      if (single) blocks.push({ tag, attrs: attrs!, inner: "", outer: whole });
      else {
        depth = 1;
        open = { tag, attrs: attrs!, start: m.index, innerStart: m.index + whole.length };
      }
    } else if (!single) {
      depth += close ? -1 : 1;
      if (depth === 0) {
        blocks.push({ tag: open.tag, attrs: open.attrs, inner: html.slice(open.innerStart, m.index), outer: html.slice(open.start, m.index + whole.length) });
        last = m.index + whole.length;
      }
    }
  }
  if (depth > 0) blocks.push({ tag: open.tag, attrs: open.attrs, inner: html.slice(open.innerStart), outer: html.slice(open.start) });
  else loose(html.slice(last));
  return blocks;
}

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
/** A piece of HTML's words. */
const textOf = (html: string) => decode(html.replace(/<[^>]+>/g, "")).replace(/ /g, " ").trim();

// One emoji — a pictograph with its modifiers and joins, a flag, a keycap — and the spaces after it.
const EMOJI = new RegExp(
  "^((?:\\p{Extended_Pictographic}|\\p{Regional_Indicator}{2}|[#*0-9]\\uFE0F?\\u20E3)(?:\\uFE0F|\\u200D\\p{Extended_Pictographic}|[\\u{1F3FB}-\\u{1F3FF}])*)[\\s\\u00A0]*",
  "u"
);
const WARNING = /^(?:⚠|🚨|❗|‼|⛔)/u;
const DASH = /^[—–-]{1,3}$/;

/** The emoji a paragraph starts with (tags before it aside), and the paragraph without it. */
export function leadingEmoji(inner: string): { emoji: string; rest: string } | null {
  let i = 0;
  while (i < inner.length) {
    if (inner[i] === "<") {
      const end = inner.indexOf(">", i);
      if (end < 0) return null;
      i = end + 1;
    } else if (inner.startsWith("&nbsp;", i)) i += 6;
    else if (/\s/.test(inner[i]!)) i++;
    else break;
  }
  const m = EMOJI.exec(inner.slice(i));
  if (!m) return null;
  return { emoji: m[1]!, rest: inner.slice(0, i) + inner.slice(i + m[0].length) };
}

/** Pieces of one paragraph, each closing the tags it leaves open and opening again the ones it starts inside. */
function balanced(pieces: string[]): string[] {
  let carry: { name: string; tag: string }[] = [];
  return pieces.map((piece) => {
    const html = carry.map((t) => t.tag).join("") + piece;
    const stack: { name: string; tag: string }[] = [];
    for (const m of html.matchAll(/<(\/?)(strong|em|b|i|u|s|span|a)\b[^>]*>/gi)) {
      const name = m[2]!.toLowerCase();
      if (!m[1]) stack.push({ name, tag: m[0] });
      else {
        const at = stack.map((t) => t.name).lastIndexOf(name);
        if (at >= 0) stack.splice(at, 1);
      }
    }
    carry = stack;
    return html + [...stack].reverse().map((t) => `</${t.name}>`).join("");
  });
}

/** A paragraph's lines (Shift+Enter) as the paragraphs they are: one starts at a blank line, at a line that starts with
 * an emoji, and after a line that's only a dash. */
export function paragraphLines(inner: string): string[] {
  const groups: string[][] = [[]];
  for (const line of inner.split(/<br\s*\/?>/i)) {
    const current = groups[groups.length - 1]!;
    if (!textOf(line)) {
      if (current.length) groups.push([]);
      continue;
    }
    const after = current.length > 0 && (leadingEmoji(line) !== null || DASH.test(textOf(current[current.length - 1]!)));
    if (after) groups.push([line]);
    else current.push(line);
  }
  return balanced(groups.filter((g) => g.length).map((g) => g.join("<br>")));
}

const attr = (attrs: string, name: string) => new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, "i").exec(attrs)?.[1] ?? null;
const align = (attrs: string) => /text-align:\s*(center|right|justify)/i.exec(attr(attrs, "style") ?? "")?.[1] ?? null;

/** Its words' tags in the design's colors: bold in ink, links in teal, images full width with round corners. */
function inline(html: string): string {
  return html
    .replace(/<strong\b[^>]*>/g, `<strong style="font-weight:700;color:${ink()};">`)
    .replace(/<b>/g, `<b style="font-weight:700;color:${ink()};">`)
    .replace(/<a\b([^>]*)>/g, (_, attrs: string) => `<a${attrs.replace(/\sstyle="[^"]*"/i, "")} style="color:${linkc()};font-weight:700;text-decoration:underline;">`)
    .replace(/<img\b([^>]*?)\/?>/g, (_, attrs: string) => `<img${attrs.replace(/\sstyle="[^"]*"/i, "")} style="display:block;width:100%;max-width:100%;height:auto;border:0;border-radius:14px;">`);
}

const TEXT = "#2b2d33";

/** Two columns: the emoji (or nothing, for the lines under it) and its words. */
function row(emoji: string, words: string, size: number, extra = ""): string {
  // Nail Fest 2027: no box per line (an email full of emoji lines turned into a stack of boxes) — the emoji a little bigger in its own
  // column, the words in plum; only the ⚠️ box (below) and the section cards frame anything.
  const emojiW = look27 ? 34 : 28;
  const emojiSize = look27 ? size + 5 : size + 1;
  return table(
    `<tr><td width="${emojiW}" valign="top" style="width:${emojiW}px;padding:0;font-size:${emojiSize}px;line-height:1.35;">${emoji || "&nbsp;"}</td><td valign="top" style="padding:0;${F(size, 400, textc(), "line-height:1.55;")}">${inline(words)}</td></tr>`,
    `margin:0 0 10px;${extra}`
  );
}

type Kind = "row" | "warn" | "other";

interface Section {
  title: string | null;
  parts: string[];
}

/** Whether a block is the image the body opens with, the one to leave out. */
function isBanner(b: Block, banner: string | null): boolean {
  if (!banner) return false;
  const html = b.tag === "img" ? b.outer : b.inner;
  if (!/^(figure|img|p)$/.test(b.tag) || textOf(html.replace(/<figcaption[\s\S]*?<\/figcaption>/i, ""))) return false;
  return attr(/<img\b([^>]*)>/i.exec(html)?.[1] ?? "", "src") === banner;
}

/** Its body, ordered, in cards: what comes after each horizontal line is a card of its own. */
export function designedSections(bodyHtml: string, banner: string | null = null, tickets: string | null = null, whenModule: string | null = null): Section[] {
  const sections: Section[] = [{ title: null, parts: [] }];
  // What the last line was (a row lets the next plain lines line up with it), and how many rows its card has.
  const last = { kind: "other" as Kind, rows: 0, from: -1 };
  // A paragraph's lines become blocks of their own.
  const blocks = topBlocks(bodyHtml).flatMap((b, n) =>
    b.tag === "p" ? paragraphLines(b.inner).map((inner) => ({ ...b, inner, outer: `<p${b.attrs}>${inner}</p>`, from: n })) : [{ ...b, from: -2 - n }]
  );
  const first = blocks.findIndex((b) => b.tag !== "p" || textOf(b.inner) || /<img\b/i.test(b.inner));
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]!;
    if (i === first && isBanner(b, banner)) continue;
    const section = sections[sections.length - 1]!;
    const faq = Boolean(section.title);
    const size = faq ? 14.5 : 15;
    const push = (html: string, kind: Kind = "other") => {
      section.parts.push(html);
      last.kind = kind;
    };
    if (b.tag === "hr") {
      sections.push({ title: null, parts: [] });
      last.kind = "other";
      last.rows = 0;
      continue;
    }
    if (b.tag === "iframe") continue;
    if (b.tag === "figure" || b.tag === "img") {
      const caption = /<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i.exec(b.inner)?.[1];
      const media = b.tag === "img" ? b.outer : b.inner.replace(/<figcaption[\s\S]*?<\/figcaption>/i, "");
      push(`<div style="margin:4px 0 16px;">${inline(media)}${caption ? `<div style="margin-top:6px;${F(12.5, 400, GREY)}">${caption}</div>` : ""}</div>`);
      continue;
    }
    if (/^h[123]$/.test(b.tag)) {
      const heading = b.tag === "h1" ? 25 : b.tag === "h2" ? 21 : 18;
      push(`<div style="margin:16px 0 10px;${DIS(heading, 900, INK, align(b.attrs) ? `text-align:${align(b.attrs)};` : "")}">${inline(b.inner)}</div>`);
      continue;
    }
    if (b.tag === "ul" || b.tag === "ol") {
      const items = b.inner.replace(/<li\b[^>]*>/g, `<li style="margin:0 0 6px;">`);
      push(`<${b.tag} style="margin:0 0 12px;padding-left:22px;${F(size, 400, textc(), "line-height:1.6;")}">${inline(items)}</${b.tag}>`);
      continue;
    }
    if (b.tag === "blockquote") {
      push(`<div style="margin:0 0 14px;padding:4px 0 4px 14px;border-left:3px solid ${PINK};${F(size, 400, GREY, "line-height:1.6;font-style:italic;")}">${inline(b.inner)}</div>`);
      continue;
    }
    // A paragraph — or anything else at the top, read as one.
    const inner = b.tag === "p" ? b.inner : BLOCKS.has(b.tag) ? b.inner : b.outer;
    const words = textOf(inner);
    if (!words) {
      if (/<img\b/i.test(inner)) push(`<div style="margin:4px 0 16px;">${inline(inner)}</div>`);
      continue;
    }
    // «{{BOLETA}}» on its line (eventTickets.ts' isolateTicketTag): her tickets' cards.
    if (words === TICKET_TAG) {
      if (tickets) push(tickets);
      continue;
    }
    // «{{CUANDO_Y_DONDE}}» on its line: the event's days, hours and place as a module.
    if (words === WHEN_TAG) {
      if (whenModule) push(whenModule);
      continue;
    }
    // A section's first line, short and ending in «:», titles its card.
    if (sections.length > 1 && section.parts.length === 0 && !section.title && words.length <= 70 && words.endsWith(":") && !leadingEmoji(inner)) {
      section.title = words.replace(/:$/, "");
      continue;
    }
    if (DASH.test(words)) {
      push(`<div style="height:1px;line-height:1px;font-size:0;background:${LINE};margin:16px 0;">&nbsp;</div>`);
      continue;
    }
    const lead = leadingEmoji(inner);
    if (lead) {
      if (WARNING.test(lead.emoji)) {
        // «⚠️ IMPORTANTE:» alone on its line takes the next one in its box.
        const next = blocks[i + 1];
        const nextWords = next?.tag === "p" ? textOf(next.inner) : "";
        const takesNext = textOf(lead.rest).length <= 40 && textOf(lead.rest).endsWith(":") && nextWords && !leadingEmoji(next!.inner) && !nextWords.endsWith(":");
        const more = takesNext ? row("", next!.inner, size) : "";
        if (takesNext) i++;
        push(table(`<tr><td style="padding:12px 14px 2px;">${row(lead.emoji, lead.rest, size)}${more}</td></tr>`, look27 ? `margin:6px 0 14px;background:#fbf1fa;border:3px solid ${PL};border-radius:16px;` : `margin:6px 0 14px;background:${PEACH_SOFT};border:1px solid #ffd9c6;border-radius:14px;`), "warn");
      } else {
        // In a titled card, its rows apart by a thin line — questions and their answers.
        const apart = faq && last.rows > 0 ? `border-top:1px solid ${MINT_LINE};padding-top:12px;` : "";
        push(row(lead.emoji, lead.rest, size, apart), "row");
        last.rows++;
        last.from = b.from;
      }
      continue;
    }
    // As it's written (2026-10-30, the team: no capitals it didn't type).
    if (words.length <= 70 && words.endsWith(":")) {
      push(`<div style="margin:18px 0 8px;${F(15.5, 700, TEAL_DEEP, "line-height:1.4;")}">${esc(words)}</div>`);
      continue;
    }
    // A link alone on its line: a button.
    const link = /^\s*<a\b([^>]*)>([\s\S]*?)<\/a>\s*$/i.exec(inner);
    if (link && !/<img\b/i.test(link[2]!)) {
      const href = attr(link[1]!, "href");
      if (href) {
        push(`<div style="margin:10px 0 16px;text-align:${align(b.attrs) ?? "center"};">${BTN(decode(href), esc(words))}</div>`);
        continue;
      }
    }
    // Right under a row, its words line up with the row's.
    // (Nail Fest 2027: only the lines of the same paragraph — a paragraph of its own after an emoji line is its own.)
    if (last.kind === "row" && (!look27 || last.from === b.from)) {
      push(row("", inner, faq ? 14 : size), "row");
      continue;
    }
    const a = align(b.attrs);
    push(`<p style="margin:0 0 12px;${F(size, 400, textc(), `line-height:1.6;${a ? `text-align:${a};` : ""}`)}">${inline(inner)}</p>`);
  }
  return sections.filter((s) => s.parts.length || s.title);
}

/** A card on the page, 12px from its sides. */
const card = (inner: string, look: string, padding = "22px 20px 12px") => {
  if (look27) {
    // Plum-bordered cards: white, lilac (the mint and peach ones) or cream (the teal one).
    const fill = look.includes(TEAL_DEEP) ? "#fff4c9" : look.includes(MINT) || look.includes(PEACH_SOFT) ? "#fbf1fa" : "#ffffff";
    return `<tr><td style="padding:14px 18px 0;">${table(`<tr><td style="padding:${padding};">${inner}</td></tr>`, `background:${fill};border:3px solid ${PL};border-radius:22px;`)}</td></tr>`;
  }
  return `<tr><td style="padding:14px 12px 0;">${table(`<tr><td style="padding:${padding};">${inner}</td></tr>`, `${look}border-radius:18px;`)}</td></tr>`;
};

export function nailFestEventEmail(frame: NailFestEventEmailFrame, mail: NailFestEventEmailContent): { subject: string; text: string; html: string } {
  look27 = Boolean(frame.nf27);
  try {
    return buildEventEmail(frame, mail);
  } finally {
    look27 = false;
  }
}

/** Nail Fest 2027's header: the fichas strip and the name and days as its page writes them, in one picture. */
function header27Html(frame: NailFestEventEmailFrame): string {
  const n = frame.nf27!;
  const h = frame.heading;
  return `<tr><td style="line-height:0;font-size:0;border-bottom:3px solid ${PL};"><img src="${esc(n.strip)}" width="594" alt="" style="display:block;width:100%;max-width:594px;height:auto;border:0;"></td></tr>
<tr><td style="padding:24px 34px 20px;background:#ffffff;">${
    n.header
      ? `<img src="${esc(n.header.url)}" width="${n.header.width}" height="${n.header.height}" alt="${esc(h.name)} · ${esc(h.days)} ${esc(h.month)} · ${esc(h.detail)}" style="display:block;width:${n.header.width}px;max-width:100%;height:auto;border:0;">`
      : `<div style="${F(40, 700, PL)}">${esc(h.name)}</div><div style="${F(54, 700, "#df6490", "line-height:1;")}">${esc(h.days)} <span style="${F(26, 700, PL)}">${esc(h.month)}</span></div><div style="${F(17, 400, PL)}">${esc(h.detail)}</div>`
  }</td></tr>`;
}

/** The band under the header, in Nail Fest 2027's turquoise. */
const band27 = (html: string) => `<tr><td align="center" style="padding:12px 18px;background:#7adde2;border-top:3px solid ${PL};border-bottom:3px solid ${PL};${F(21, 700, PL)}">${html}</td></tr>`;

/** The same in words, for the email's text. */
function whenLines(frame: NailFestEventEmailFrame): string {
  const w = frame.when;
  if (!w) return "";
  return ["CUÁNDO Y DÓNDE", ...w.days.map(([d, h]) => `${d}: ${h}`), ...(w.venue.name || w.venue.address ? [`Lugar: ${[w.venue.name, w.venue.address].filter(Boolean).join(", ")}`] : [])].join("\n");
}

/** «Cuándo y dónde» (approved proposal 3, 2026-12-12): a card like «Asistiré»'s — the days with their hours side by side, the place under. */
function whenModule(frame: NailFestEventEmailFrame): string {
  const w = frame.when;
  if (!w || (!w.days.length && !w.venue.name && !w.venue.address)) return "";
  const place = w.venue.name || w.venue.address;
  if (!look27) {
    // The other designs: a mint card in words.
    const lines = [...w.days.map(([d, h]) => `<b>${esc(d)}:</b> ${esc(h)}`), ...(place ? [`<b>Lugar:</b> ${esc([w.venue.name, w.venue.address].filter(Boolean).join(" · "))}`] : [])];
    return `<div style="margin:8px 0 16px;padding:14px 16px;background:${MINT};border:1px solid ${MINT_LINE};border-radius:14px;${F(15, 400, textc(), "line-height:1.6;")}">${lines.join("<br>")}</div>`;
  }
  const dayBox = ([label, hours]: [string, string]) => {
    const m = /^(\S+)\s+(\d{1,2})/.exec(label.trim());
    const dow = (m?.[1] ?? label).slice(0, 3).toUpperCase();
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;background:#ffffff;border:3px solid ${PL};border-radius:18px;"><tr><td align="center" style="padding:14px 8px 12px;">
<table role="presentation" width="54" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;width:54px;margin:0 auto;background:#f3d946;border:3px solid ${PL};border-radius:15px;box-shadow:3px 3px 0 ${PL};"><tr><td align="center" style="padding:6px 0 5px;${F(22, 700, PL, "line-height:1;")}">${esc(m?.[2] ?? "")}<div style="${F(10, 700, PL, "letter-spacing:0.06em;line-height:1.3;")}">${esc(dow)}</div></td></tr></table>
<div style="margin-top:8px;${F(18, 700, PL, "line-height:1.2;")}">${esc((m ? `${m[1]!.charAt(0).toUpperCase()}${m[1]!.slice(1)} ${m[2]}` : label))}</div>
<div style="margin-top:2px;${F(14.5, 400, PL, "line-height:1.3;")}">${esc(hours)}</div>
</td></tr></table>`;
  };
  const cells = w.days.length === 2
    ? `<tr><td width="50%" valign="top" style="padding:0 5px 0 0;">${dayBox(w.days[0]!)}</td><td width="50%" valign="top" style="padding:0 0 0 5px;">${dayBox(w.days[1]!)}</td></tr>`
    : w.days.map((d, i) => `<tr><td style="padding:${i ? 10 : 0}px 0 0;">${dayBox(d)}</td></tr>`).join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;margin:10px 0 16px;background:#dff6f7;border:3px solid ${PL};border-radius:22px;"><tr><td align="center" style="padding:22px 18px;">
<div style="${DIS(24)}">Cuándo y dónde</div>
${w.days.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;margin:14px 0 14px;">${cells}</table>` : ""}
${place ? `<div style="${F(17, 700, PL, "line-height:1.3;")}">&#128205; ${esc(w.venue.name ?? w.venue.address ?? "")}</div>${w.venue.name && w.venue.address ? `<div style="margin-top:2px;${F(14.5, 400, PL, "line-height:1.3;")}">${esc(w.venue.address)}</div>` : ""}` : ""}
</td></tr></table>`;
}

/** Her tickets as Nail Fest 2027's big-QR cards, each with its PDF link. */
function cubes27(tickets: OrderTickets): string {
  return tickets.list
    .map((t, i) => `<div style="margin:${i ? 14 : 4}px 0 ${i === tickets.list.length - 1 ? 16 : 0}px;">${ticketCube(t, null)}</div>`)
    .join("");
}

/** Each ticket's PDF link (the QR's own signed token under /api/ticket-pdf), or none for the preview's sample. */
const pdfLinks27 = (tickets: OrderTickets) => tickets.list.map((t) => (t.qrImageUrl.includes("/api/ticket-qr/") ? t.qrImageUrl.replace("/api/ticket-qr/", "/api/ticket-pdf/") : null));

function buildEventEmail(frame: NailFestEventEmailFrame, mail: NailFestEventEmailContent): { subject: string; text: string; html: string } {
  const tickets = mail.tickets?.list.length ? mail.tickets : null;
  const sections = designedSections(isolateTicketTag(mail.bodyHtml), mail.banner, tickets ? (look27 ? cubes27(tickets) : ticketCards(tickets, frame.eventName)) : null, whenModule(frame) || null);
  const preheader = textOf(mail.bodyHtml.split(TICKET_TAG).join("").split(WHEN_TAG).join("")).slice(0, 110);
  const cards = (list: Section[]) =>
    list
      .map((s) =>
        s.title
          ? card(`<div style="margin:0 0 12px;${DIS(20)}">${esc(s.title)}</div>${s.parts.join("")}`, `background:${MINT};border:1px solid ${MINT_LINE};`, "20px 18px 10px")
          : card(s.parts.join(""), "background:#ffffff;")
      )
      .join("");
  // Its message, then her «Asistiré» and the colleague; its doubts (its first titled card) and what follows, after them.
  // No note on her PDF, which goes all the same when the email attaches it (the team, 2026-10-30).
  const doubts = sections.findIndex((s) => s.title);
  const message = doubts < 0 ? sections : sections.slice(0, doubts);
  const rest = doubts < 0 ? [] : sections.slice(doubts);
  // Nail Fest 2027: a card of its own for her tickets' PDF, like «Asistiré» and the colleague's.
  const download = (() => {
    if (!look27 || !tickets) return "";
    const links = pdfLinks27(tickets);
    const several = tickets.list.length > 1;
    const buttons = tickets.list
      .map((_, i) => {
        const href = links[i] ?? frame.site.url;
        return `<div style="margin:${i ? 10 : 0}px 0 0;">${BTN(href, several ? `Descargar entrada ${i + 1} de ${tickets.list.length} (PDF)` : "Descargar mi entrada (PDF)")}</div>`;
      })
      .join("");
    return card(
      `<div style="text-align:center;">
<div style="${DIS(21)}">${several ? "Descarga tus entradas" : "Descarga tu entrada"}</div>
<div style="margin:8px auto 14px;max-width:400px;${F(14.5, 400, PL, "line-height:1.55;")}">${several ? "Guárdalas en el celular o imprímelas, y llévalas el día del evento." : "Guárdala en el celular o imprímela, y llévala el día del evento."}</div>
${buttons}
</div>`,
      `background:${MINT};`,
      "22px 18px 22px"
    );
  })();
  // Nail Fest 2027: the «Invitado especial» card (approved mockup «corto B»): photo on the left, tag, name and one line.
  const guest = (() => {
    if (!look27 || !mail.invitado || !frame.guest) return "";
    const g = frame.guest;
    return card(
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
<td width="42%" valign="middle" style="width:42%;padding:0 14px 0 0;"><img src="${esc(g.photo)}" width="200" alt="${esc(g.name || "Invitado especial")}" style="display:block;width:100%;max-width:200px;height:auto;border:3px solid ${PL};border-radius:18px;"></td>
<td valign="middle" style="padding:0;">
<div style="margin:0 0 10px;"><span style="display:inline-block;padding:3px 12px;background:#f3d946;border:3px solid ${PL};border-radius:12px;${F(14, 700, PL, "letter-spacing:.02em;")}">INVITADO ESPECIAL</span></div>
${g.name ? `<div style="${DIS(26)}">${esc(g.name)}</div>` : ""}
<div style="margin:8px 0 0;${F(17, 700, "#df6490", "line-height:1.3;")}color:#df6490;">Presente en ${esc(frame.eventName)} con sus conferencias</div>
</td></tr></table>`,
      `background:${MINT};`,
      "18px 18px 18px"
    );
  })();
  const asistire = mail.asistire
    ? card(
        `<div style="text-align:center;">
<div style="${DIS(21)}">¡Cuéntale a todos que vas!</div>
<div style="margin:8px auto 14px;max-width:400px;${F(14.5, 400, GREY, "line-height:1.55;")}">Sube una foto tuya y te armamos tu imagen «Asistiré» para historias y publicaciones.</div>
<a href="${esc(mail.asistire)}" style="display:block;text-decoration:none;"><img src="${esc(frame.asistireImage)}" width="120" alt="Tu imagen «¡Asistiré!»" style="display:block;margin:0 auto 14px;width:120px;height:auto;border:0;border-radius:12px;"></a>
${BTN(mail.asistire, "Crear mi imagen")}
</div>`,
        `background:${PEACH_SOFT};`,
        "22px 18px 22px"
      )
    : "";
  const colega = card(
    `<div style="text-align:center;">
<div style="${DIS(21, 900, look27 ? PL : "#ffffff")}">¿Vas con una colega?</div>
<div style="margin:8px auto 14px;max-width:400px;${F(14.5, 400, look27 ? PL : MINT_TEXT, "line-height:1.55;")}">${frame.share.free ? "La entrada es gratis: compártele el enlace para que se inscriba y tenga la suya." : "Compártele el enlace para que se inscriba y tenga la suya."}</div>
${BTN(frame.share.url, "Compartir por WhatsApp", `background:#ffffff;color:${TEAL_INK};`)}
</div>`,
    `background:${TEAL_DEEP};`,
    "22px 18px 22px"
  );

  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${esc(mail.subject)}</title>
${FONTS}
${look27 ? `<link href="https://fonts.googleapis.com/css2?family=Amaranth:wght@400;700&amp;display=swap" rel="stylesheet">` : ""}
<style>
body{margin:0;padding:0;background:${look27 ? MAIL_BG_27 : PAGE};-webkit-text-size-adjust:100%;}
a{color:inherit;}
</style>
</head>
<body style="margin:0;padding:0;background:${look27 ? MAIL_BG_27 : PAGE};">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${look27 ? MAIL_BG_27 : PAGE};">${esc(preheader)}</div>
${table(
  `<tr><td align="center" style="padding:16px 6px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;${look27 ? `background:#ffffff;border:3px solid ${PL};border-radius:26px;` : `background:${BG};border-radius:20px;`}overflow:hidden;border-collapse:separate;">
${look27 ? header27Html(frame) : `<tr><td align="center" style="padding:24px 18px 20px;background:${BG};">
<img src="${esc(frame.logo)}" width="110" alt="Nail Fest" style="display:block;margin:0 auto;width:110px;height:auto;border:0;">
${eventHeading(frame.heading)}
${frame.venue ? `<div style="margin-top:10px;${F(14, 400, GREY, "line-height:1.45;")}">${esc(frame.venue)}</div>` : ""}
</td></tr>`}
${mail.band?.trim() ? (look27 ? band27(esc(mail.band.trim())) : band(esc(mail.band.trim()))) : ""}
${cards(message)}
${download}
${guest}
${asistire}
${mail.colega ? colega : ""}
${cards(rest)}
${look27 ? `<tr><td align="center" style="padding:28px 20px 28px;${F(14, 400, PL, "line-height:1.7;")}">Donde se reúne el mundo de las uñas<br><span style="font-size:12px;">Recibes este correo porque te inscribiste a ${esc(frame.eventName)} · <a href="${esc(frame.site.url)}" style="color:${PL};">${esc(frame.site.host)}</a></span></td></tr>` : `<tr><td align="center" style="padding:24px 20px 26px;${F(13, 400, GREY, "line-height:1.7;")}">
${frame.helpUrl ? `¿Dudas? <a href="${esc(frame.helpUrl)}" style="font-weight:700;color:${linkc()};text-decoration:none;">Escríbenos por WhatsApp</a> · ` : ""}Síguenos en <a href="${esc(frame.instagram.url)}" style="font-weight:700;color:${linkc()};text-decoration:none;">${esc(frame.instagram.handle)}</a>
<img src="${esc(frame.logo)}" width="64" alt="Nail Fest" style="display:block;margin:10px auto 2px;width:64px;height:auto;border:0;">
Donde se reúne el mundo de las uñas<br>
<span style="font-size:12px;">Recibes este correo porque te inscribiste a ${esc(frame.eventName)} · <a href="${esc(frame.site.url)}" style="color:${GREY};">${esc(frame.site.host)}</a></span>
</td></tr>`}
</table>
</td></tr>`,
  `background:${look27 ? MAIL_BG_27 : PAGE};`
)}
</body>
</html>`.split(TICKET_TAG).join("").split(WHEN_TAG).join("");

  const text = [
    htmlToPlainText(mail.bodyHtml)
      .split(TICKET_TAG)
      .join(tickets ? ticketLines(tickets) : "")
      .split(WHEN_TAG)
      .join(whenLines(frame)),
    ...(look27 && mail.invitado && frame.guest ? [`INVITADO ESPECIAL${frame.guest.name ? `: ${frame.guest.name}` : ""}\nPresente en ${frame.eventName} con sus conferencias`] : []),
    ...(mail.asistire ? [`¡CUÉNTALE A TODOS QUE VAS!\nSube una foto tuya y te armamos tu imagen «Asistiré»: ${mail.asistire}`] : []),
    ...(mail.colega ? [`¿VAS CON UNA COLEGA?\nCompártele el enlace para que se inscriba: ${frame.share.url}`] : []),
    ...(frame.helpUrl ? [`¿Dudas? Escríbenos por WhatsApp: ${frame.helpUrl}`] : []),
    `Síguenos en ${frame.instagram.handle} · ${frame.site.host}\nRecibes este correo porque te inscribiste a ${frame.eventName}.`,
  ].join("\n\n");

  return { subject: mail.subject, text, html };
}
