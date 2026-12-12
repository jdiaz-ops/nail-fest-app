import type { Event } from "@prisma/client";
import { getOrgSettings } from "@/lib/settings";
import { amaranthNf27 } from "@/fonts";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { formatHeroDate } from "@/lib/eventHeroDate";
import { publicEventName } from "@/lib/eventDisplayName";
import { eventDays } from "@/lib/nailfest/confirmation";
import { groupLinks } from "@/lib/linkGroups";
import { getEnabledLinks } from "@/lib/linkPage";
import TrackedLink from "./TrackedLink";

export const dynamic = "force-dynamic";

const FICHAS = ["estrellas", "corazones", "flores"] as const;

// nailfest.co/links — the page the Instagram / TikTok profiles point to, managed from /admin/links. Nail Fest 2027's look
// (approved mockups, 2026-12-17/18): the cover (the page's photo or video, the fichas strip, the white logo and the tagline),
// then — only while a Nail Fest 2027 event is published — the event's date and button, «Todo para tu visita a …» with its
// days, hours and place and the links about it, and always «Conoce más de Nail Fest» with the other links. While the event
// isn't published the page is the cover and «Conoce más de Nail Fest» alone.
// The team can see the event's part before it's published with /links?vista=evento.
export default async function LinksPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const [orgSettings, links, published27, user] = await Promise.all([
    getOrgSettings(),
    getEnabledLinks(),
    db.event.findFirst({ where: { status: "PUBLISHED", theme: "NAIL_FEST_2027", startsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" } }),
    getCurrentUser(),
  ]);
  const previewing = !published27 && user?.role === "ADMIN" && searchParams.vista === "evento";
  const draft27 = previewing ? await db.event.findFirst({ where: { theme: "NAIL_FEST_2027", startsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" } }) : null;
  const event27: Event | null = published27 ?? draft27;
  const hasMedia = Boolean(orgSettings.linksPageVideoUrl || orgSettings.linksPageImageUrl);
  const { visit, more } = groupLinks(links);
  const listed = more;

  const pillOf = (link: (typeof links)[number], i: number) => (
    <TrackedLink key={link.id} id={link.id} href={link.url} className="links2-pill">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="links2-pill-ficha" src={`/nailfest2027/ficha-${FICHAS[i % 3]}.jpg`} alt="" />
      <span className="links2-pill-title">{link.title}</span>
      <span className="links2-pill-arrow" aria-hidden="true">→</span>
    </TrackedLink>
  );
  const head = (title: string) => (
    <div className="links2-head">
      <h2>{title}</h2>
      <svg viewBox="0 0 220 14" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 7q9-10 18 0t18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0" />
      </svg>
    </div>
  );

  const tz = orgSettings.timezone;
  const name = event27 ? publicEventName(event27) : "";
  const heroDate = event27 ? formatHeroDate(event27.startsAt, event27.endsAt, tz, orgSettings.language) : null;
  const days = event27 ? eventDays(event27, tz) : [];

  return (
    <main className={`links2 ${amaranthNf27.className}`}>
      {previewing && (
        <p className="links2-note">
          <b>Vista previa del equipo.</b> {draft27 ? `«${name}» está en Borrador: los visitantes ven solo «Conoce más de Nail Fest». Publícalo para que vean todo.` : "No hay ningún evento Nail Fest 2027 con fecha futura."}
        </p>
      )}
      <section className={`links2-hero${event27 ? "" : " links2-hero--short"}`}>
        {hasMedia &&
          (orgSettings.linksPageVideoUrl ? (
            <video src={orgSettings.linksPageVideoUrl} autoPlay muted loop playsInline className="links2-media" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- full-bleed page background from an admin-uploaded URL
            <img src={orgSettings.linksPageImageUrl!} alt="" className="links2-media" />
          ))}
        <div className="links2-scrim" />
        <div className="home-nf27-strip" aria-hidden="true">
          {["rayos", "ondas", "corazones", "aros", "estrellas", "flores"].map((t) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={t} src={`/nailfest2027/ficha-${t}.jpg`} alt="" />
          ))}
        </div>
        <div className="links2-top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/nailfest2027/logo-nailfest.png" alt="Nail Fest" />
          {orgSettings.homepageTagline && <p>{orgSettings.homepageTagline}</p>}
        </div>
        {event27 && heroDate && (
          <div className="links2-event">
            <h1>{name}</h1>
            <p className="links2-date">
              <span className="links2-days">{heroDate.days}</span>
              <span className="links2-date-rest">
                <span className="links2-month">{heroDate.month}</span>
                <span className="links2-detail">{heroDate.detail}</span>
              </span>
            </p>
            <a href={`/${event27.slug}?registrar=1`} className="links2-cta">
              Quiero mi entrada GRATIS →
            </a>
          </div>
        )}
      </section>

      {event27 && (
        <section className="links2-when">
          <div className="links2-col">
            {head(`Todo para tu visita a ${name}`)}
            <div className="links2-card">
              <div className="links2-daylist">
                {days.map(([label, hours]) => {
                  const [weekday = "", num = ""] = label.split(" ");
                  return (
                    <div key={label} className="links2-day">
                      <span className="links2-daytile">
                        <b>{num}</b>
                        <i>{weekday.slice(0, 3).toUpperCase()}</i>
                      </span>
                      <span className="links2-daytext">
                        <b>{label}</b>
                        <span>{hours}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
              {(event27.venueName || event27.venueAddress) && (
                <div className="links2-venue">
                  <span className="links2-pin" aria-hidden="true">
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
                      <path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" />
                      <circle cx="12" cy="10" r="2.6" />
                    </svg>
                  </span>
                  <span className="links2-venuetext">
                    {event27.venueName && <b>{event27.venueName}</b>}
                    {event27.venueAddress && <span>{event27.venueAddress}</span>}
                  </span>
                </div>
              )}
            </div>
            {visit.length > 0 && (
              <>
                <p className="links2-label">EXPLORA ANTES DE VENIR</p>
                <div className="links2-pills">{visit.map((l, i) => pillOf(l, i))}</div>
              </>
            )}
          </div>
        </section>
      )}

      <section className="links2-more">
        <div className="links2-col">
          {head("Conoce más de Nail Fest")}
          {listed.length === 0 && <p className="links2-empty">Próximamente más enlaces.</p>}
          {listed.length > 0 && <div className="links2-pills">{listed.map((l, i) => pillOf(l, i + 2))}</div>}
        </div>
      </section>
    </main>
  );
}
