import type { Event } from "@prisma/client";
import { parseLandingBlocks } from "@/lib/landingBlocks/types";

// The «Invitado especial» of a Nail Fest 2027 event page (its heading + photo + text blocks, shown as a lilac card
// on the page) for the event emails' «Invitado especial» module (2026-12-17): the same photo and name, so the
// admin writes them once, in the page.

export interface EventGuest {
  name: string;
  photo: string;
}

const clean = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

/** The guest's name: the photo's caption, else the first bold/heading text of the text after it, else its first line when short. */
export function guestName(caption: string, bioHtml: string | null): string {
  const c = clean(caption);
  if (c && c.length <= 60) return c;
  if (!bioHtml) return "";
  const bold = /<(strong|b|h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/i.exec(bioHtml);
  const b = bold ? clean(bold[2] ?? "") : "";
  if (b && b.length <= 60) return b;
  const first = clean(/<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(bioHtml)?.[1] ?? bioHtml.split(/<br\s*\/?>/i)[0] ?? "");
  return first && first.length <= 60 ? first : "";
}

export function eventGuest(event: Pick<Event, "theme" | "landingBlocks">, baseUrl: string): EventGuest | null {
  if (event.theme !== "NAIL_FEST_2027") return null;
  const blocks = parseLandingBlocks(event.landingBlocks).filter((b) => !b.hidden);
  const i = blocks.findIndex((b) => b.type === "heading" && /invitad/i.test(b.title));
  const photo = i >= 0 ? blocks[i + 1] : null;
  if (!photo || photo.type !== "image" || !photo.url) return null;
  const bio = blocks[i + 2];
  const name = guestName(photo.caption, bio && bio.type === "text" ? bio.html : null);
  const url = photo.url.startsWith("/") ? `${baseUrl}${photo.url}` : photo.url;
  return { name, photo: url };
}
