import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sampleTicketPdf } from "@/lib/ticketPdfSample";
import { renderTicketPdfBuffer } from "@/lib/ticketPdf";
import { getOrgSettings } from "@/lib/settings";
import { requireUser } from "@/lib/auth/guard";

export const dynamic = "force-dynamic";

// "Ver ejemplo del PDF" link next to the Adjuntar PDF checkbox
// (/admin/settings/confirmation) — always renders, regardless of whether
// any real event/registration exists yet, so an admin can check the
// design before the first person ever registers. Fixed sample data, not
// a real registration's — the QR encodes an obviously-not-real string
// (never a signed lib/ticket.ts token) so a screenshot of this preview
// can never be mistaken for or scanned as a real ticket.
export async function GET(req: NextRequest) {
  const auth = await requireUser(["ADMIN"]);
  if ("response" in auth) return auth.response;

  // The newest Nail Fest 2027 event (or the one asked for with ?evento=): its ticket as the real one is drawn.
  const asked = req.nextUrl.searchParams.get("evento");
  const nf27 = await db.event.findFirst({
    where: asked ? { id: asked } : { theme: "NAIL_FEST_2027", status: "PUBLISHED" },
    orderBy: { startsAt: "desc" },
  });
  if (nf27 && nf27.theme === "NAIL_FEST_2027") {
    const sample = await sampleTicketPdf(nf27);
    return new NextResponse(new Uint8Array(sample), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": "inline; filename=ejemplo-entrada-nailfest.pdf", "Cache-Control": "private, no-store" },
    });
  }

  const orgSettings = await getOrgSettings();
  const sampleStart = new Date();
  sampleStart.setDate(sampleStart.getDate() + 30);
  // 10 a. m. to 6 p. m. in Bogotá, a day's hours, not one instant.
  sampleStart.setUTCHours(15, 0, 0, 0);
  const sampleEnd = new Date(sampleStart.getTime() + 8 * 60 * 60 * 1000);

  const pdf = await renderTicketPdfBuffer({
    firstName: "Ana María",
    lastName: "Rodríguez",
    eventName: "Nail Fest Bogotá 2026",
    venueName: "Centro de Convenciones Ágora",
    venueAddress: "Cra. 40 #22C-67",
    city: "Bogotá",
    startsAt: sampleStart,
    endsAt: sampleEnd,
    ticketTypeName: "Entrada general",
    confirmationCode: "EJEMPLO1",
    qrToken: "VISTA-PREVIA-NO-ES-UNA-ENTRADA-REAL",
    timezone: orgSettings.timezone,
    language: orgSettings.language,
  });

  return new NextResponse(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": "inline; filename=ejemplo-entrada-nailfest.pdf" },
  });
}
