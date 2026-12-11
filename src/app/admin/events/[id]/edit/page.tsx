import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getOrgSettings } from "@/lib/settings";
import { utcToZonedInputValue } from "@/lib/dateFormat";
import { DEFAULT_REGISTER_BUTTON_LABEL } from "@/lib/events";
import { parseScheduleDays } from "@/lib/eventSchedule";
import { parseLandingBlocks } from "@/lib/landingBlocks/types";
import { listTicketTypes } from "@/lib/ticketTypes";
import { requirePageUser } from "@/lib/auth/guard";
import { waitlistLabel } from "@/lib/imparables/waitlist";
import EventForm from "../../EventForm";
import TicketTypesSection from "../../TicketTypesSection";
import DuplicateEventButton from "../../DuplicateEventButton";
import DeleteEventButton from "../../DeleteEventButton";
import CopyContentButton from "../../CopyContentButton";

export const dynamic = "force-dynamic";

// ADMIN-only — see EventModuleShell's own comment.
export default async function EditEventPage({ params }: { params: { id: string } }) {
  await requirePageUser(["ADMIN"]);
  const [event, orgSettings, ticketTypes] = await Promise.all([
    db.event.findUnique({ where: { id: params.id } }),
    getOrgSettings(),
    listTicketTypes(params.id),
  ]);
  if (!event) notFound();
  const otherEvents = await db.event.findMany({ where: { id: { not: event.id } }, select: { id: true, name: true }, orderBy: { updatedAt: "desc" } });
  // Manicuristas Imparables' waiting list: who carries its label.
  const waitlist =
    event.theme === "IMPARABLES"
      ? { label: waitlistLabel(event), count: await db.person.count({ where: { labels: { some: { name: waitlistLabel(event) } } } }) }
      : undefined;

  const baseUrl = (process.env.APP_BASE_URL ?? "").replace(/\/$/, "") || "https://tu-dominio.com";

  return (
    <div>
      <EventForm
        title="Editar evento"
        initial={{
          id: event.id,
          name: event.name,
          publicName: event.publicName ?? "",
          subtitle: event.subtitle ?? "",
          city: event.city,
          format: event.format,
          virtualAccessInstructions: event.virtualAccessInstructions ?? "",
          zoomMeetingId: event.zoomMeetingId ?? "",
          zoomIsWebinar: event.zoomIsWebinar,
          venueName: event.venueName ?? "",
          venueAddress: event.venueAddress ?? "",
          description: event.description ?? "",
          landingBlocks: parseLandingBlocks(event.landingBlocks),
          useLandingBlocks: event.useLandingBlocks,
          theme: event.theme,
          imageUrl: event.imageUrl,
          galleryImageUrls: event.galleryImageUrls,
          galleryTitle: event.galleryTitle ?? "",
          ctaNote: event.ctaNote ?? "",
          closingText: event.closingText ?? "",
          registerButtonLabel: event.registerButtonLabel ?? DEFAULT_REGISTER_BUTTON_LABEL,
          startsAtLocal: utcToZonedInputValue(event.startsAt, orgSettings.timezone),
          endsAtLocal: event.endsAt ? utcToZonedInputValue(event.endsAt, orgSettings.timezone) : "",
          scheduleDays: parseScheduleDays(event.scheduleDays).map((d) => ({
            opensAtLocal: utcToZonedInputValue(new Date(d.opensAt), orgSettings.timezone),
            closesAtLocal: utcToZonedInputValue(new Date(d.closesAt), orgSettings.timezone),
          })),
          capacity: event.capacity != null ? String(event.capacity) : "",
          status: event.status,
          slug: event.slug,
        }}
        timezone={orgSettings.timezone}
        baseUrl={baseUrl}
        ticketsSlot={
          <TicketTypesSection
            eventId={event.id}
            timezone={orgSettings.timezone}
            initialTicketTypes={ticketTypes.map((t) => ({
              id: t.id,
              name: t.name,
              quantity: t.quantity,
              price: t.price,
              priceUsdCents: t.priceUsdCents,
              bookingFee: t.bookingFee,
              description: t.description ?? "",
              status: t.status,
              minPerOrder: t.minPerOrder,
              maxPerOrder: t.maxPerOrder,
              issuance: t.issuance,
              hideUntil: t.hideUntil ? t.hideUntil.toISOString() : null,
              hideAfter: t.hideAfter ? t.hideAfter.toISOString() : null,
              hideWhenSoldOut: t.hideWhenSoldOut,
              showRemainingOnPage: t.showRemainingOnPage,
            }))}
          />
        }
        waitlist={waitlist}
        publicationActions={
          <>
            <DuplicateEventButton eventId={event.id} />
            <CopyContentButton eventId={event.id} eventName={event.name} others={otherEvents} />
            <DeleteEventButton eventId={event.id} />
          </>
        }
      />
    </div>
  );
}
