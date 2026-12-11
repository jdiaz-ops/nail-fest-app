import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requirePageUser } from "@/lib/auth/guard";
import { eventBroadcastAudienceCounts } from "@/lib/broadcastRecipients";
import EventBroadcastComposer from "../../../../EventBroadcastComposer";
import { activeEventEmailDesign } from "@/lib/eventEmailDesign";
import { eventGuest } from "@/lib/nailfest/guest";
import { IMPARABLES_SENDER_NAME, NAIL_FEST_SENDER_NAME, senderNameFor } from "@/lib/brand";
import { transactionalFromAddress } from "@/lib/email/provider";

export const dynamic = "force-dynamic";

// "Editar" from the broadcasts list (see that page's own comment — the
// link only ever shows for a QUEUED row). Still re-checks status here
// too: a stale tab, or landing on this URL right as the daily send-due
// cron fires, could otherwise open an editor for a broadcast that's no
// longer QUEUED. Shows a plain message instead of silently redirecting,
// so it's clear WHY editing isn't available, not just that the page
// bounced — the real, atomic guard is still [broadcastId]/route.ts's
// PATCH (this is just the friendlier front door).
export default async function EditEventBroadcastPage({
  params,
}: {
  params: { id: string; broadcastId: string };
}) {
  await requirePageUser(["ADMIN"]);
  const event = await db.event.findUnique({ where: { id: params.id } });
  if (!event) notFound();

  // eventId-scoped, not just id — same reasoning as the "Duplicar" fetch
  // in new/page.tsx: a broadcast id from a different event should never
  // be reachable by editing the URL.
  const broadcast = await db.emailBroadcast.findFirst({ where: { id: params.broadcastId, eventId: params.id } });
  if (!broadcast) notFound();

  if (broadcast.status !== "QUEUED") {
    return (
      <div>
        <h2 style={{ fontSize: 18, marginBottom: 12 }}>Editar correo</h2>
        <p style={{ fontSize: 14, color: "#5b5f6b" }}>
          Este correo ya no se puede editar — solo los correos programados que aún no se han enviado admiten cambios.
        </p>
        <Link href={`/admin/events/${event.id}/broadcasts`} style={{ fontSize: 13 }}>
          ← Volver a correos del evento
        </Link>
      </div>
    );
  }

  const [ticketTypes, counts] = await Promise.all([
    db.ticketType.findMany({ where: { eventId: params.id }, orderBy: { order: "asc" } }),
    eventBroadcastAudienceCounts(params.id),
  ]);
  const ticketTypeCounts = ticketTypes.map((t) => ({ id: t.id, name: t.name, ...(counts.byTicketType.get(t.id) ?? { count: 0, checkedIn: 0 }) }));

  return (
    <div>
      <h2 style={{ fontSize: 18, marginBottom: 16 }}>Editar correo</h2>
      <EventBroadcastComposer
        eventId={params.id}
        eventFormat={event.format}
        sender={{
          name: senderNameFor(event),
          fallback: event.theme === "IMPARABLES" ? IMPARABLES_SENDER_NAME : NAIL_FEST_SENDER_NAME,
          address: transactionalFromAddress(),
        }}
        designOn={activeEventEmailDesign(event) !== null}
        hasGuest={activeEventEmailDesign(event) === "NAIL_FEST" && eventGuest(event, "") !== null}
        design={activeEventEmailDesign(event)}
        ticketTypes={ticketTypeCounts}
        allBuyers={counts.all}
        editing={{
          id: broadcast.id,
          ticketTypeId: broadcast.ticketTypeId,
          subject: broadcast.subject,
          bodyHtml: broadcast.bodyHtml ?? "",
          attachTicketPdf: broadcast.attachTicketPdf,
          designBand: broadcast.designBand,
          designAsistire: broadcast.designAsistire,
          designColega: broadcast.designColega,
          designInvitado: broadcast.designInvitado,
          designKit: broadcast.designKit,
          onlyCheckedIn: broadcast.onlyCheckedIn,
          onlyNotCheckedIn: broadcast.onlyNotCheckedIn,
          scheduleKind: broadcast.scheduleKind,
          scheduledAt: broadcast.scheduledAt ? broadcast.scheduledAt.toISOString() : null,
          scheduleOffsetMinutes: broadcast.scheduleOffsetMinutes,
        }}
      />
    </div>
  );
}
