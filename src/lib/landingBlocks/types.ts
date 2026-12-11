// Shape of Event.landingBlocks — see that column's own schema comment for
// why this exists as a third, self-service rendering path alongside
// `description` and `salesPageContent`. Built and reordered by
// LandingBlocksEditor.tsx (src/app/admin/events/), rendered by
// components/landingBlocks/LandingBlocksContent.tsx.
export interface TextLandingBlock {
  type: "text";
  // Same TipTap-produced, server-sanitized HTML as `description` (see
  // sanitizeEventDescription) — reuses RichTextEditor.tsx as-is.
  html: string;
}

export interface ImageLandingBlock {
  type: "image";
  url: string;
  caption: string;
  // A second picture for wide screens (≥900px): the one in `url` stays for phones. Both are shown through <picture>.
  desktopUrl?: string;
}

// A video: either a file uploaded to Blob storage (mp4/webm) or a YouTube
// link, embedded. `autoplay` (uploaded files only) plays it muted and on a
// loop as soon as it's on screen, like a GIF; otherwise it waits for play.
export interface VideoLandingBlock {
  type: "video";
  url: string;
  caption: string;
  autoplay: boolean;
}

/** The YouTube video a pasted link points to — watch?v=, youtu.be/,
 * /shorts/ and /embed/ links — or null for anything else. Shorts are
 * vertical, so the embed keeps a 9:16 frame for them. */
export function youtubeVideo(url: string): { id: string; vertical: boolean } | null {
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^(www\.|m\.)/, "");
  let id: string | null = null;
  let vertical = false;
  if (host === "youtu.be") {
    id = parsed.pathname.slice(1).split("/")[0] ?? null;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const [, kind, rest] = parsed.pathname.split("/");
    if (parsed.pathname === "/watch") id = parsed.searchParams.get("v");
    else if (kind === "shorts" || kind === "embed" || kind === "live") {
      id = rest ?? null;
      vertical = kind === "shorts";
    }
  }
  return id && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? { id, vertical } : null;
}

// A grid of photos (2 columns on a phone, 3–4 on a computer). Each photo
// can carry an Instagram account, offered as a "Ver su Instagram" button
// when the photo is opened in large (`zoom`). `showFirst` > 0 shows only
// that many at first, with a "Ver todas" button (`moreLabel`, or a
// default) for the rest. Galleries saved before these fields existed
// stored a plain `images: string[]` — read back as items with no handle.
export interface GalleryItem {
  url: string;
  handle: string;
}
export interface GalleryLandingBlock {
  type: "gallery";
  // "grid": every photo (or the first `showFirst`) in columns. "carousel":
  // one swipeable row, a big photo at a time with the next one peeking.
  layout: "grid" | "carousel";
  items: GalleryItem[];
  showFirst: number;
  zoom: boolean;
  moreLabel: string;
}

export interface FaqLandingBlock {
  type: "faq";
  // Optional heading above the accordion — blank means no heading, same
  // "empty = nothing extra rendered" convention as the other optional
  // text fields across the admin.
  title: string;
  items: { question: string; answer: string }[];
}

// A section heading ("Invitado especial") with an optional one-paragraph
// intro under it — what separates one part of the page from the next.
// `eyebrow` is an optional small label above the title ("SPEAKERS");
// headings saved before it existed read back with none.
export interface HeadingLandingBlock {
  type: "heading";
  eyebrow: string;
  title: string;
  intro: string;
}

// The accent tints shared by the card and agenda blocks — a small fixed
// set (not a free color) so every event's page stays on-brand.
export type LandingTone = "teal" | "pink" | "peach";
export const LANDING_TONES: LandingTone[] = ["teal", "pink", "peach"];

export type LandingCardIcon = "none" | "gift" | "ticket" | "star" | "clock" | "shield";
export const LANDING_CARD_ICONS: LandingCardIcon[] = ["none", "gift", "ticket", "star", "clock", "shield"];

// A highlighted card: small uppercase eyebrow ("LLEGA TEMPRANO"), a
// title, rich-text body, optional icon. Used for perks, raffles, a
// day-by-day program, anything that deserves its own box.
export interface CardLandingBlock {
  type: "card";
  eyebrow: string;
  title: string;
  // Same sanitized rich text as `text` blocks.
  html: string;
  icon: LandingCardIcon;
  tone: LandingTone;
  // Optional photo shown at the top of the card (the gift bag itself,
  // the raffle prize). Blank = no photo.
  imageUrl: string;
}

// One line of the program. A "day" row is a divider ("Domingo 2 de
// agosto") — `chip` and `tone`, plus an optional title for the day in
// `topic` ("Ahora te toca a ti") and its hours in `text`. A "session" row is one
// demo/talk, laid out like the Instagram cronograma: the time, the topic
// ("Tema"), who teaches it, and the brand behind it. `sponsored` marks a
// brand that bought the slot — that row gets its own tinted box and a
// "Presentado por" line with the brand's name. (`brandLogoUrl` is only a
// fallback for a sponsored row with no brand name — uploaded logos never
// looked consistent next to each other.) `text` is a free extra
// note, and also where rows saved before these fields existed keep
// their whole description.
export interface AgendaRow {
  kind: "session" | "day";
  chip: string;
  topic: string;
  instructor: string;
  photoUrl: string;
  brand: string;
  brandLogoUrl: string;
  // Instagram accounts, as typed: "@amglowspa @cannicolombia".
  handles: string;
  sponsored: boolean;
  text: string;
  tone: LandingTone;
  // Manicuristas Imparables' page only: a day's subtitle, under its title
  // (`takeaway`, on day rows — it read «Te llevas: …» until 2026-10-26), a
  // talk's small tag before its title (`label`: «Paso 1 · Tus números»,
  // «Charla estrella») and the day's star talk in a box of its own (`star`).
  takeaway: string;
  label: string;
  star: boolean;
}

export interface AgendaLandingBlock {
  type: "agenda";
  rows: AgendaRow[];
}

export function emptyAgendaRow(kind: AgendaRow["kind"] = "session"): AgendaRow {
  return {
    kind,
    chip: "",
    topic: "",
    instructor: "",
    photoUrl: "",
    brand: "",
    brandLogoUrl: "",
    handles: "",
    sponsored: false,
    text: "",
    tone: kind === "day" ? "pink" : "teal",
    takeaway: "",
    label: "",
    star: false,
  };
}

/** "@amglowspa, cannicolombia" -> ["amglowspa", "cannicolombia"]. */
export function instagramHandles(handles: string): string[] {
  return handles
    .split(/[\s,]+/)
    .map((h) => h.replace(/^@+/, "").replace(/[^A-Za-z0-9._]/g, ""))
    .filter(Boolean);
}

// "Dónde es": the venue as a card (name, address, hours all come from the
// event itself at render time — nothing retyped here) plus an optional
// photo and a Google Maps link.
export interface VenueLandingBlock {
  type: "venue";
  imageUrl: string;
  mapsUrl: string;
}

// A swipeable row of people cards ("Embajadoras de Cúcuta"): name,
// Instagram handle, a short tag ("Panel · Sáb 3:15"), optional photo —
// without one the card shows the person's initials in the chosen tone.
export interface PeopleLandingBlock {
  type: "people";
  items: { name: string; handle: string; tag: string; photoUrl: string; tone: LandingTone }[];
}

// "En Nail Fest vas a:" — a short stack of titled points (DESCUBRIR,
// APRENDER, …), each a word or two in the accent color over a line or
// two of text. Lighter than one "card" per point.
export interface PointsLandingBlock {
  type: "points";
  items: { title: string; text: string }[];
  tone: LandingTone;
}

// "Tu boleta" on Manicuristas Imparables' page (EventTheme IMPARABLES):
// today's price, the next one and when it changes, from the event's own
// ticket types — each price stage is one ticket type with its dates
// (lib/imparables/stages.ts). Nothing here repeats a price; `note` is the
// small line under today's price ("IVA del 19% incluido").
export interface PricesLandingBlock {
  type: "prices";
  note: string;
}

// A row of cards that slides with a finger, on Manicuristas Imparables'
// page. «Resultados»: what she'll solve — a label (`tag`), the promise
// (`title`), what she learns (`text`), what she leaves knowing (`noteLabel`
// + `note`: "Sales sabiendo" + "qué publicar primero.") and who teaches it
// (`who`). «Dudas»: the doubt in her own voice (`title`), the answer
// (`text`) and a proof (`noteLabel` + `note`) next to a speaker's photo
// (`who`) or an icon. `who` is names as typed ("Fabi, Alejandro Salinas y
// Oskar"): the page finds each one's photo in the speakers.
export interface SlideItem {
  tag: string;
  title: string;
  text: string;
  noteLabel: string;
  note: string;
  who: string;
  icon: LandingCardIcon;
}

export interface SlidesLandingBlock {
  type: "slides";
  style: "results" | "doubts";
  items: SlideItem[];
}

export function emptySlide(): SlideItem {
  return { tag: "", title: "", text: "", noteLabel: "", note: "", who: "", icon: "none" };
}

// Reseñas de asistentes (lib/reviews.ts): this event's, the previous
// edition's in the same city, or every edition's. Renders nothing below
// three approved reviews — see components/reviews/ReviewsSection.tsx.
export interface ReviewsLandingBlock {
  type: "reviews";
  scope: "event" | "previous" | "global";
  title: string; // blank = the block's own default heading
  limit: number; // how many cards, 1..12
}

// The compact rating pill (components/reviews/ReviewsBadge.tsx): average,
// stars and the count, linking to /resenas. Same scopes and same
// three-reviews minimum as the full block.
export interface ReviewsBadgeLandingBlock {
  type: "reviewsBadge";
  scope: "event" | "previous" | "global";
}

export type LandingBlock = (
  | ReviewsLandingBlock
  | ReviewsBadgeLandingBlock
  | TextLandingBlock
  | ImageLandingBlock
  | VideoLandingBlock
  | GalleryLandingBlock
  | FaqLandingBlock
  | HeadingLandingBlock
  | CardLandingBlock
  | AgendaLandingBlock
  | VenueLandingBlock
  | PeopleLandingBlock
  | PointsLandingBlock
  | PricesLandingBlock
  | SlidesLandingBlock) & {
  // Kept in the editor but left off the public page — for a section that's
  // still being filled in. Absent = visible, so every block saved before
  // this existed stays exactly as it was.
  hidden?: boolean;
};

function isFaqItem(v: unknown): v is { question: string; answer: string } {
  return typeof v === "object" && v !== null && typeof (v as Record<string, unknown>).question === "string" && typeof (v as Record<string, unknown>).answer === "string";
}

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function tone(v: unknown): LandingTone {
  return LANDING_TONES.includes(v as LandingTone) ? (v as LandingTone) : "teal";
}

function cardIcon(v: unknown): LandingCardIcon {
  return LANDING_CARD_ICONS.includes(v as LandingCardIcon) ? (v as LandingCardIcon) : "none";
}

// Event.landingBlocks comes back from Prisma as `Prisma.JsonValue` — this
// is the one place that trusts it back into the real, ordered shape.
// Malformed/legacy entries are dropped, never thrown on — same "never let
// a bad DB value break a page render" posture as parseSalesPageContent
// and parseBrandLogos.
export function parseLandingBlocks(value: unknown): LandingBlock[] {
  if (!Array.isArray(value)) return [];
  const result: LandingBlock[] = [];
  for (const v of value) {
    if (typeof v !== "object" || v === null) continue;
    const rec = v as Record<string, unknown>;
    const before = result.length;
    parseOne(rec, result);
    if (rec.hidden === true && result.length > before) result[before] = { ...result[before]!, hidden: true };
  }
  return result;
}

function parseOne(rec: Record<string, unknown>, result: LandingBlock[]): void {
  if (rec.type === "text" && typeof rec.html === "string") {
    result.push({ type: "text", html: rec.html });
  } else if (rec.type === "image" && typeof rec.url === "string") {
    result.push({ type: "image", url: rec.url, caption: str(rec.caption), ...(str(rec.desktopUrl) ? { desktopUrl: str(rec.desktopUrl) } : {}) });
  } else if (rec.type === "video" && typeof rec.url === "string") {
    result.push({ type: "video", url: rec.url, caption: str(rec.caption), autoplay: rec.autoplay === true });
  } else if (rec.type === "gallery" && (Array.isArray(rec.items) || Array.isArray(rec.images))) {
    const items: GalleryItem[] = Array.isArray(rec.items)
      ? rec.items
          .filter((it): it is Record<string, unknown> => typeof it === "object" && it !== null && typeof (it as Record<string, unknown>).url === "string")
          .map((it) => ({ url: it.url as string, handle: str(it.handle) }))
      : (rec.images as unknown[]).filter((u): u is string => typeof u === "string").map((url) => ({ url, handle: "" }));
    const showFirst = typeof rec.showFirst === "number" && rec.showFirst > 0 ? Math.floor(rec.showFirst) : 0;
    result.push({
      type: "gallery",
      layout: rec.layout === "carousel" ? "carousel" : "grid",
      items,
      showFirst,
      zoom: rec.zoom !== false,
      moreLabel: str(rec.moreLabel),
    });
  } else if (rec.type === "faq" && Array.isArray(rec.items)) {
    result.push({ type: "faq", title: str(rec.title), items: rec.items.filter(isFaqItem) });
  } else if (rec.type === "heading") {
    result.push({ type: "heading", eyebrow: str(rec.eyebrow), title: str(rec.title), intro: str(rec.intro) });
  } else if (rec.type === "card") {
    result.push({
      type: "card",
      eyebrow: str(rec.eyebrow),
      title: str(rec.title),
      html: str(rec.html),
      icon: cardIcon(rec.icon),
      tone: tone(rec.tone),
      imageUrl: str(rec.imageUrl),
    });
  } else if (rec.type === "agenda" && Array.isArray(rec.rows)) {
    const rows = rec.rows
      .filter((r): r is Record<string, unknown> => typeof r === "object" && r !== null)
      .map(
        (r): AgendaRow => ({
          kind: r.kind === "day" ? "day" : "session",
          chip: str(r.chip),
          topic: str(r.topic),
          instructor: str(r.instructor),
          photoUrl: str(r.photoUrl),
          brand: str(r.brand),
          brandLogoUrl: str(r.brandLogoUrl),
          handles: str(r.handles),
          sponsored: r.sponsored === true,
          text: str(r.text),
          tone: tone(r.tone),
          takeaway: str(r.takeaway),
          label: str(r.label),
          star: r.star === true,
        })
      );
    result.push({ type: "agenda", rows });
  } else if (rec.type === "venue") {
    result.push({ type: "venue", imageUrl: str(rec.imageUrl), mapsUrl: str(rec.mapsUrl) });
  } else if (rec.type === "points" && Array.isArray(rec.items)) {
    const items = rec.items
      .filter((p): p is Record<string, unknown> => typeof p === "object" && p !== null)
      .map((p) => ({ title: str(p.title), text: str(p.text) }));
    result.push({ type: "points", items, tone: tone(rec.tone) });
  } else if (rec.type === "people" && Array.isArray(rec.items)) {
    const items = rec.items
      .filter((p): p is Record<string, unknown> => typeof p === "object" && p !== null)
      .map((p) => ({ name: str(p.name), handle: str(p.handle), tag: str(p.tag), photoUrl: str(p.photoUrl), tone: tone(p.tone) }));
    result.push({ type: "people", items });
  } else if (rec.type === "reviews") {
    const limit = typeof rec.limit === "number" && rec.limit >= 1 ? Math.min(12, Math.floor(rec.limit)) : 6;
    result.push({ type: "reviews", scope: rec.scope === "event" || rec.scope === "global" ? rec.scope : "previous", title: str(rec.title), limit });
  } else if (rec.type === "prices") {
    result.push({ type: "prices", note: str(rec.note) });
  } else if (rec.type === "slides" && Array.isArray(rec.items)) {
    const items = rec.items
      .filter((it): it is Record<string, unknown> => typeof it === "object" && it !== null)
      .map((it) => ({
        tag: str(it.tag),
        title: str(it.title),
        text: str(it.text),
        noteLabel: str(it.noteLabel),
        note: str(it.note),
        who: str(it.who),
        icon: cardIcon(it.icon),
      }));
    result.push({ type: "slides", style: rec.style === "doubts" ? "doubts" : "results", items });
  } else if (rec.type === "reviewsBadge") {
    result.push({ type: "reviewsBadge", scope: rec.scope === "event" || rec.scope === "previous" ? rec.scope : "global" });
  }
}
