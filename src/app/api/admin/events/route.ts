import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createEvent, DEFAULT_REGISTER_BUTTON_LABEL } from "@/lib/events";
import { requireUser } from "@/lib/auth/guard";
import { landingBlockSchema } from "@/lib/landingBlocks/schema";

const scheduleDaySchema = z.object({
  opensAt: z.string().min(1),
  closesAt: z.string().min(1),
});

const bodySchema = z.object({
  name: z.string().min(1),
  publicName: z.string().default(""),
  subtitle: z.string().default(""),
  city: z.string().min(1),
  venueName: z.string().default(""),
  venueAddress: z.string().default(""),
  description: z.string().default(""),
  imageUrl: z.string().nullable().optional(),
  galleryImageUrls: z.array(z.string()).default([]),
  galleryTitle: z.string().default(""),
  ctaNote: z.string().default(""),
  closingText: z.string().default(""),
  registerButtonLabel: z.string().optional(),
  startsAt: z.string().datetime().or(z.string().min(1)),
  endsAt: z.string().nullable().optional(),
  capacity: z.number().int().positive().nullable().optional(),
  // Real per-day open/close times — see EventForm.tsx's own "Horario
  // real" section and lib/eventSchedule.ts. Optional, defaults to none
  // (the old single startsAt–endsAt range display).
  scheduleDays: z.array(scheduleDaySchema).default([]),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  // See EventFormat's own schema comment. Defaults to IN_PERSON — the
  // congreso-virtual fields below are only meaningful for VIRTUAL/HYBRID.
  format: z.enum(["IN_PERSON", "VIRTUAL", "HYBRID"]).default("IN_PERSON"),
  virtualAccessInstructions: z.string().default(""),
  zoomMeetingId: z.string().default(""),
  zoomIsWebinar: z.boolean().default(false),
  landingBlocks: z.array(landingBlockSchema).default([]),
  useLandingBlocks: z.boolean().default(false),
  theme: z.enum(["NAIL_FEST", "IMPARABLES", "NAIL_FEST_2027"]).default("NAIL_FEST"),
  slug: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireUser(["ADMIN"]);
  if ("response" in auth) return auth.response;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body", issues: parsed.error.issues }, { status: 400 });
  }
  const data = parsed.data;
  const startsAt = new Date(data.startsAt);
  if (Number.isNaN(startsAt.getTime())) {
    return NextResponse.json({ error: "invalid_body", issues: [{ path: ["startsAt"], message: "invalid date" }] }, { status: 400 });
  }
  const endsAt = data.endsAt ? new Date(data.endsAt) : null;
  if (endsAt && Number.isNaN(endsAt.getTime())) {
    return NextResponse.json({ error: "invalid_body", issues: [{ path: ["endsAt"], message: "invalid date" }] }, { status: 400 });
  }
  for (const day of data.scheduleDays) {
    if (Number.isNaN(new Date(day.opensAt).getTime()) || Number.isNaN(new Date(day.closesAt).getTime())) {
      return NextResponse.json({ error: "invalid_body", issues: [{ path: ["scheduleDays"], message: "invalid date" }] }, { status: 400 });
    }
  }

  const event = await createEvent({
    name: data.name,
    publicName: data.publicName,
    subtitle: data.subtitle,
    city: data.city,
    venueName: data.venueName,
    venueAddress: data.venueAddress,
    description: data.description,
    imageUrl: data.imageUrl ?? null,
    galleryImageUrls: data.galleryImageUrls,
    galleryTitle: data.galleryTitle,
    ctaNote: data.ctaNote,
    closingText: data.closingText,
    registerButtonLabel: data.registerButtonLabel?.trim() || DEFAULT_REGISTER_BUTTON_LABEL,
    startsAt,
    endsAt,
    capacity: data.capacity ?? null,
    scheduleDays: data.scheduleDays,
    status: data.status,
    format: data.format,
    virtualAccessInstructions: data.virtualAccessInstructions,
    zoomMeetingId: data.zoomMeetingId,
    zoomIsWebinar: data.zoomIsWebinar,
    landingBlocks: data.landingBlocks,
    useLandingBlocks: data.useLandingBlocks,
    theme: data.theme,
    slug: data.slug,
  });
  return NextResponse.json({ ok: true, event });
}
