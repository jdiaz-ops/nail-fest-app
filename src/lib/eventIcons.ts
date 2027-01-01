import type { Metadata } from "next";

/** The tab and home-screen icon of an event's pages (the team, 2026-12-30): Manicuristas Imparables has its own — the gold star
 * on brown, its page's colors — and every other event keeps the site's (app/icon.png, the mosaic of fichas). Spread it
 * into an event page's metadata: `...eventIcons(event)`. */
export function eventIcons(event: { theme: string }): Pick<Metadata, "icons"> {
  if (event.theme !== "IMPARABLES") return {};
  return {
    icons: {
      icon: [{ url: "/imparables/favicon.png", type: "image/png", sizes: "256x256" }],
      apple: [{ url: "/imparables/apple-icon.png", type: "image/png", sizes: "180x180" }],
    },
  };
}
