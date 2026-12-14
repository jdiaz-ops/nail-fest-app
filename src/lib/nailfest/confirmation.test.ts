import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));

import { eventDays, inPersonCalendarEvent, longDates } from "./confirmation";
import { defaultInvite, nailFestConfirmationEmail, type NailFestConfirmation } from "./confirmationEmail";

const TZ = "America/Bogota";
const at = (iso: string) => new Date(iso);

describe("the event's days", () => {
  it("says two days in a row with «y», more with «del … al»", () => {
    expect(longDates({ startsAt: at("2026-11-07T15:00:00Z"), endsAt: at("2026-11-08T22:00:00Z"), scheduleDays: null }, TZ)).toBe(
      "Sábado 7 y domingo 8 de noviembre"
    );
    expect(longDates({ startsAt: at("2026-11-06T15:00:00Z"), endsAt: at("2026-11-08T22:00:00Z"), scheduleDays: null }, TZ)).toBe(
      "Del viernes 6 al domingo 8 de noviembre"
    );
  });

  it("names one day alone, and both months when it crosses one", () => {
    expect(longDates({ startsAt: at("2026-11-07T15:00:00Z"), endsAt: at("2026-11-07T23:00:00Z"), scheduleDays: null }, TZ)).toBe("Sábado 7 de noviembre");
    expect(longDates({ startsAt: at("2026-10-31T15:00:00Z"), endsAt: at("2026-11-01T22:00:00Z"), scheduleDays: null }, TZ)).toBe(
      "Sábado 31 de octubre y domingo 1 de noviembre"
    );
  });

  it("takes each day's hours from the schedule, in order", () => {
    const scheduleDays = [
      { opensAt: "2026-11-08T15:00:00.000Z", closesAt: "2026-11-08T22:00:00.000Z" },
      { opensAt: "2026-11-07T15:00:00.000Z", closesAt: "2026-11-08T00:00:00.000Z" },
    ];
    const event = { startsAt: at("2026-11-07T15:00:00Z"), endsAt: at("2026-11-08T22:00:00Z"), scheduleDays };
    const days = eventDays(event, TZ);
    expect(days.map(([day]) => day)).toEqual(["Sábado 7 de noviembre", "Domingo 8 de noviembre"]);
    expect(days[0]![1]).toMatch(/^10:00 a.\sm. a 7:00 p.\sm.$/);
    expect(longDates(event, TZ)).toBe("Sábado 7 y domingo 8 de noviembre");
  });

  it("without a schedule, from its start one day to its end the other", () => {
    const days = eventDays({ startsAt: at("2026-11-07T15:00:00Z"), endsAt: at("2026-11-08T22:00:00Z"), scheduleDays: null }, TZ);
    expect(days.map(([day]) => day)).toEqual(["Sábado 7 de noviembre", "Domingo 8 de noviembre"]);
    expect(days[0]![1]).toMatch(/^Desde las 10:00/);
    expect(days[1]![1]).toMatch(/^Hasta las 5:00/);
  });
});

describe("the place", () => {
  it("is in the calendar, with the event's own end or eight hours", () => {
    const event = {
      id: "ev1",
      slug: "cucuta",
      name: "Nail Fest Cúcuta 2026",
      publicName: "Nail Fest Cúcuta",
      startsAt: at("2026-11-07T15:00:00Z"),
      endsAt: null,
      venueName: "Salón Ventura",
      venueAddress: null,
      city: "Cúcuta",
    };
    const c = inPersonCalendarEvent(event);
    expect(c.title).toBe("Nail Fest Cúcuta");
    expect(c.location).toBe("Salón Ventura, Cúcuta");
    expect(c.end.getTime() - c.start.getTime()).toBe(8 * 3_600_000);
  });
});

describe("the email", () => {
  const c: NailFestConfirmation = {
    firstName: "Laura",
    eventName: "Nail Fest Cúcuta",
    heading: { name: "Nail Fest Cúcuta", days: "7 y 8", month: "de noviembre", detail: "Sábado y domingo · 2026" },
    dates: "Sábado 7 y domingo 8 de noviembre",
    days: [
      ["Sábado 7", "10:00 a. m. a 7:00 p. m."],
      ["Domingo 8", "10:00 a. m. a 5:00 p. m."],
    ],
    venue: { name: "Salón Ventura", address: "Av. 0 #11-20" },
    tickets: [{ qrImageUrl: "https://nailfest.lat/api/ticket-qr/abc.def", holder: "Laura Gómez", label: "Entrada general", code: "ABCD1234" }],
    people: 1,
    pdfAttached: false,
    asistire: null,
    share: { url: "https://wa.me/?text=hola" },
    helpUrl: "https://wa.me/573001234567",
    instagram: { handle: "@nailfest_co", url: "https://www.instagram.com/nailfest_co" },
    images: { logo: "https://nailfest.lat/logo.png" },
    site: { url: "https://nailfest.lat", host: "nailfest.lat" },
  };

  it("carries her ticket and the place — no map button nor «Antes de ir» (the team, 2026-10-30), no calendar buttons (2026-12-02)", () => {
    const { html, text } = nailFestConfirmationEmail({ ...c, venue: { name: "Salón <Ventura> & Co", address: "Av. 0 #11-20" } });
    expect(html).toContain("¡Te esperamos, Laura!");
    expect(html).toContain('src="https://nailfest.lat/api/ticket-qr/abc.def"');
    expect(html).toContain("ABCD1234");
    expect(html).toContain("Salón &lt;Ventura&gt; &amp; Co");
    expect(html).not.toContain("Google Calendar");
    expect(html).not.toContain("iPhone · Outlook");
    expect(text).not.toContain("calendario");
    expect(html).not.toContain("Cómo llegar");
    expect(html).not.toContain("Antes de ir");
    expect(html).toContain("https://wa.me/?text=hola");
    expect(html).not.toContain("Crear mi imagen");
    expect(text).toContain("ABCD1234");
  });

  it("invites her to make her «Asistiré» image when she has a link", () => {
    const { html } = nailFestConfirmationEmail({ ...c, asistire: { url: "https://nailfest.lat/asistire/x.y", image: "https://nailfest.lat/nailfest/asistire-muestra.jpg" } });
    expect(html).toContain("Crear mi imagen");
    expect(html).toContain("https://nailfest.lat/asistire/x.y");
  });

  it("invites a colleague with the event's days", () => {
    expect(defaultInvite("Nail Fest Cúcuta", "Sábado 7 y domingo 8 de noviembre")).toBe(
      "¡Vamos juntas a Nail Fest Cúcuta! Es el sábado 7 y domingo 8 de noviembre y la entrada es gratis. Inscríbete aquí:"
    );
    expect(defaultInvite("Nail Fest Cúcuta", "Del viernes 6 al domingo 8 de noviembre")).toContain("Es del viernes 6 al domingo 8 de noviembre y");
  });

  it("Nail Fest 2027: the header as one picture, the big-QR ticket with its PDF, no map button, no help line", () => {
    const { html, text } = nailFestConfirmationEmail({
      ...c,
      eventName: "Nail Fest Bogotá",
      heading: { name: "Nail Fest Bogotá", days: "27 y 28", month: "de febrero", detail: "Sábado y domingo · 2027" },
      venue: { name: "Cámara Comercio Bogotá - Sede Ciudad Salitre", address: "Avenida El Dorado Nro. 68D-35" },
      asistire: { url: "https://nailfest.lat/asistire/x.y", image: "https://nailfest.lat/nailfest/asistire-muestra.jpg" },
      nf27: {
        header: { url: "https://nailfest.lat/api/correo/cabecera27?n=x&s=y", width: 536, height: 168 },
        pdfUrls: ["https://nailfest.lat/api/ticket-pdf/abc.def"],
        assets: { strip: "https://nailfest.lat/nailfest2027/correo-tira.png", tiles: "https://nailfest.lat/nailfest2027/correo-fichas.png", wave: "https://nailfest.lat/nailfest2027/correo-onda.png" },
      },
    });
    expect(html).toContain("¡Te esperamos, Laura!");
    expect(html).toContain("Descargar mi entrada (PDF)");
    expect(html).toContain("https://nailfest.lat/api/ticket-pdf/abc.def");
    expect(html).toContain("api/correo/cabecera27");
    expect(html).toContain("Cuándo y dónde");
    expect(html).toContain("10:00 a. m. a 7:00 p. m.");
    expect(html).not.toContain("Cómo llegar");
    expect(html).not.toContain("Escríbenos por WhatsApp");
    expect(text).toContain("Descargar mi entrada (PDF): https://nailfest.lat/api/ticket-pdf/abc.def");
  });
});
