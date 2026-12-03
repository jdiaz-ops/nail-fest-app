import { db } from "@/lib/db";

// The button that opens an event (2026-12-03, the team: «hay que adaptar el botón CTA… este evento la entrada no es
// gratis»): «gratis» only when it is. Free when a ticket on sale now costs nothing — or none has a price at all; else
// getting in costs. Its words: the event's own («Texto del botón» in its editor), unless they say «gratis» and getting
// in costs (a new event starts with «Registrarme GRATIS»); then, when it costs, Manicuristas Imparables' «Quiero mi
// cupo» (its landing's own) or «Comprar mi entrada»; when it's free, the free words the page has.

export const PAID_CTA = "Comprar mi entrada";
export const IMPARABLES_CTA = "Quiero mi cupo";

type PricedType = { price: number; status: string; hideUntil: Date | null; hideAfter: Date | null };

/** Whether getting in costs: no ticket on sale now is free, and some ticket has a price. */
export function costs(types: PricedType[], now: Date = new Date()): boolean {
  const onSale = types.filter((t) => t.status === "ON_SALE" && !(t.hideUntil && now < t.hideUntil) && !(t.hideAfter && now > t.hideAfter));
  if (onSale.some((t) => t.price === 0)) return false;
  return types.some((t) => t.price > 0);
}

/** `costs` for an event: its tickets the public can see (not its levels, never the team's own). */
export async function entryCosts(eventId: string, now: Date = new Date()): Promise<boolean> {
  const types = await db.ticketType.findMany({
    where: { eventId, tierSlug: null, status: { in: ["ON_SALE", "SOLD_OUT", "UNAVAILABLE"] } },
    select: { price: true, status: true, hideUntil: true, hideAfter: true },
  });
  return costs(types, now);
}

/** The button's words: its own, unless they promise «gratis» and it costs; else by what it costs. */
export function ctaLabel(event: { theme?: string | null; registerButtonLabel?: string | null }, paid: boolean, freeLabel: string): string {
  const own = event.registerButtonLabel?.trim();
  if (own && !(paid && /gratis/i.test(own))) return own;
  if (!paid) return freeLabel;
  return event.theme === "IMPARABLES" ? IMPARABLES_CTA : PAID_CTA;
}
