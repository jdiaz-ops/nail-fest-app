import { createHmac, timingSafeEqual } from "crypto";
import type { EventHeading } from "./confirmationEmail";

// Nail Fest 2027's email header as the event's page writes it (2026-12-12): its name, the big pink days and «de febrero /
// Sábado y domingo · 2027» beside them, all in Amaranth, as ONE picture (Gmail shows no web fonts of its own). Drawn by
// app/api/correo/cabecera27; signed, so it draws only what we asked for. At 1x: 536 × 168 px (the route draws it at 2×).
export const HEADER27_WIDTH = 536;
export const HEADER27_HEIGHT = 168;

export interface Header27 {
  name: string;
  days: string;
  month: string;
  detail: string;
}

const clean = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 48);

function signature(h: Header27): string | null {
  const secret = process.env.APP_SECRET_KEY;
  if (!secret) return null;
  return createHmac("sha256", secret).update(`cabecera27:${JSON.stringify([h.name, h.days, h.month, h.detail])}`).digest("base64url").slice(0, 22);
}

export function header27Signed(h: Header27, given: string): boolean {
  const wanted = signature(h);
  if (!wanted || given.length !== wanted.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(wanted));
}

/** The header's picture for an email, or none when the app can't sign it. */
export function header27Image(base: string, heading: Pick<EventHeading, "name" | "days" | "month" | "detail">): { url: string; width: number; height: number } | null {
  const h: Header27 = { name: clean(heading.name), days: clean(heading.days), month: clean(heading.month), detail: clean(heading.detail) };
  const s = signature(h);
  if (!s) return null;
  const q = new URLSearchParams({ n: h.name, d: h.days, m: h.month, t: h.detail, s });
  return { url: `${base}/api/correo/cabecera27?${q.toString()}`, width: HEADER27_WIDTH, height: HEADER27_HEIGHT };
}
