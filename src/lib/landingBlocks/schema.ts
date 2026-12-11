import { z } from "zod";

// What the admin API accepts for a list of landing blocks — shared by the
// event routes (Event.landingBlocks) and the info-page routes
// (InfoPage.blocks), so a block type added to the editor only has to be
// added here once. Parse-side twin of parseLandingBlocks in ./types.ts.
// The editor always sends the complete, current array (a full replace),
// never a partial patch.
export const landingBlockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("text"), html: z.string() }),
  z.object({ type: z.literal("image"), url: z.string(), caption: z.string(), desktopUrl: z.string().optional() }),
  z.object({ type: z.literal("video"), url: z.string(), caption: z.string(), autoplay: z.boolean() }),
  z.object({
    type: z.literal("gallery"),
    layout: z.enum(["grid", "carousel"]).default("grid"),
    items: z.array(z.object({ url: z.string(), handle: z.string().default("") })).default([]),
    showFirst: z.number().int().min(0).default(0),
    zoom: z.boolean().default(true),
    moreLabel: z.string().default(""),
  }),
  z.object({
    type: z.literal("faq"),
    title: z.string(),
    items: z.array(z.object({ question: z.string(), answer: z.string() })),
  }),
  z.object({ type: z.literal("heading"), eyebrow: z.string().default(""), title: z.string(), intro: z.string() }),
  z.object({
    type: z.literal("card"),
    eyebrow: z.string(),
    title: z.string(),
    html: z.string(),
    icon: z.enum(["none", "gift", "ticket", "star", "clock", "shield"]),
    tone: z.enum(["teal", "pink", "peach"]),
    imageUrl: z.string().default(""),
  }),
  z.object({
    type: z.literal("agenda"),
    rows: z.array(
      z.object({
        kind: z.enum(["session", "day"]).default("session"),
        chip: z.string(),
        topic: z.string().default(""),
        instructor: z.string().default(""),
        photoUrl: z.string().default(""),
        brand: z.string().default(""),
        brandLogoUrl: z.string().default(""),
        handles: z.string().default(""),
        sponsored: z.boolean().default(false),
        text: z.string().default(""),
        tone: z.enum(["teal", "pink", "peach"]),
        takeaway: z.string().default(""),
        label: z.string().default(""),
        star: z.boolean().default(false),
      })
    ),
  }),
  z.object({ type: z.literal("venue"), imageUrl: z.string(), mapsUrl: z.string() }),
  z.object({
    type: z.literal("points"),
    items: z.array(z.object({ title: z.string(), text: z.string() })),
    tone: z.enum(["teal", "pink", "peach"]),
  }),
  z.object({
    type: z.literal("people"),
    items: z.array(
      z.object({ name: z.string(), handle: z.string(), tag: z.string(), photoUrl: z.string(), tone: z.enum(["teal", "pink", "peach"]) })
    ),
  }),
  // Reseñas (lib/reviews.ts): the full block and the badge.
  z.object({
    type: z.literal("reviews"),
    scope: z.enum(["event", "previous", "global"]).default("previous"),
    title: z.string().default(""),
    limit: z.number().int().min(1).max(12).default(6),
  }),
  z.object({ type: z.literal("reviewsBadge"), scope: z.enum(["event", "previous", "global"]).default("global") }),
  // Imparables' "Tu boleta" — see PricesLandingBlock.
  z.object({ type: z.literal("prices"), note: z.string().default("") }),
  // Imparables' cards that slide — see SlidesLandingBlock.
  z.object({
    type: z.literal("slides"),
    style: z.enum(["results", "doubts"]).default("results"),
    items: z
      .array(
        z.object({
          tag: z.string().default(""),
          title: z.string().default(""),
          text: z.string().default(""),
          noteLabel: z.string().default(""),
          note: z.string().default(""),
          who: z.string().default(""),
          icon: z.enum(["none", "gift", "ticket", "star", "clock", "shield"]).default("none"),
        })
      )
      .default([]),
  }),
])
  // "Oculto" in the editor — see LandingBlock's own hidden flag.
  .and(z.object({ hidden: z.boolean().optional() }));
