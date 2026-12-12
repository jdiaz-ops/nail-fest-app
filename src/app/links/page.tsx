import { getOrgSettings } from "@/lib/settings";
import { amaranthNf27 } from "@/fonts";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { formatHeroDate } from "@/lib/eventHeroDate";
import { publicEventName } from "@/lib/eventDisplayName";
import { eventDays } from "@/lib/nailfest/confirmation";
import { groupLinks } from "@/lib/linkGroups";
import ReviewsBadge from "@/components/reviews/ReviewsBadge";
import { getEnabledLinks } from "@/lib/linkPage";
import TrackedLink from "./TrackedLink";

export const dynamic = "force-dynamic";

const ALIGN_CSS: Record<"LEFT" | "CENTER" | "RIGHT", "left" | "center" | "right"> = {
  LEFT: "left",
  CENTER: "center",
  RIGHT: "right",
};

// nailfest.co/links — the public Linktree-equivalent, managed from
// /admin/links. Header reuses the EXACT homepage header (src/app/page.tsx:
// logo centered, tagline in the same small uppercase "elegant label"
// style below it), and the background (photo/GIF/video, OrgSettings.
// linksPageImageUrl) reuses the homepage's own hasMedia/gradient-scrim
// pattern — so the two pages read as one brand. Each link is a plain
// pill, its title's alignment set per-link (LinkPageLink.textAlign).
export default async function LinksPage() {
  const [orgSettings, links, published27, user] = await Promise.all([
    getOrgSettings(),
    getEnabledLinks(),
    // The next Nail Fest 2027 event on sale: the page tells its days, hours and place itself.
    db.event.findFirst({ where: { status: "PUBLISHED", theme: "NAIL_FEST_2027", startsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" } }),
    getCurrentUser(),
  ]);
  // The team (admins) also see it with the next 2027 event that isn't published yet, with a note saying so — so they can
  // check the page before the event goes out; visitors only ever get a published one.
  const isAdmin = user?.role === "ADMIN";
  const draft27 = !published27 && isAdmin ? await db.event.findFirst({ where: { theme: "NAIL_FEST_2027", startsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" } }) : null;
  const event27 = published27 ?? draft27;
  // Nail Fest 2027 (approved mockup «2», 2026-12-17): this page is the brand's, not one event's, so it takes the 2027
  // look whatever event is next — the fichas strip, the white logo, a plum scrim and one color card per link. Its
  // reviews badge stays out for now.
  const nf27 = true;
  const FICHAS = ["estrellas", "corazones", "flores"] as const;
  const hasMedia = Boolean(orgSettings.linksPageVideoUrl || orgSettings.linksPageImageUrl);

  if (event27) {
    // Approved mockup «Todo para tu visita» (2026-12-18): the cover with the event's date and button, then its days, place and
    // the links about it on turquoise, then the other links on lilac.
    const tz = orgSettings.timezone;
    const name = publicEventName(event27);
    const heroDate = formatHeroDate(event27.startsAt, event27.endsAt, tz, orgSettings.language);
    const days = eventDays(event27, tz);
    const { visit, more } = groupLinks(links);
    const registerHref = `/${event27.slug}?registrar=1`;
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
    return (
      <main className={`links2 ${amaranthNf27.className}`}>
        {draft27 && (
          <p className="links2-note">
            <b>Vista previa del equipo.</b> «{name}» está en Borrador: los visitantes todavía ven la lista de enlaces de siempre. Publícalo para que vean esta página.
          </p>
        )}
        <section className="links2-hero">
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
          <div className="links2-event">
            <h1>{name}</h1>
            <p className="links2-date">
              <span className="links2-days">{heroDate.days}</span>
              <span className="links2-date-rest">
                <span className="links2-month">{heroDate.month}</span>
                <span className="links2-detail">{heroDate.detail}</span>
              </span>
            </p>
            <a href={registerHref} className="links2-cta">
              Quiero mi entrada GRATIS →
            </a>
          </div>
        </section>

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

        {more.length > 0 && (
          <section className="links2-more">
            <div className="links2-col">
              {head("Conoce más de Nail Fest")}
              <div className="links2-pills">{more.map((l, i) => pillOf(l, i + 2))}</div>
            </div>
          </section>
        )}
      </main>
    );
  }

  const noEventNote = isAdmin && !event27;
  return (
    <main
      className={nf27 ? `links-nf27 ${amaranthNf27.className}` : undefined}
      style={{
        position: "relative",
        minHeight: "100dvh",
        background: hasMedia ? "#0b2e2c" : "var(--accent-ink)",
        color: "#fff",
        display: "flex",
        justifyContent: "center",
        padding: "40px 20px 64px",
      }}
    >
      {hasMedia && (
        <>
          {orgSettings.linksPageVideoUrl ? (
            <video
              src={orgSettings.linksPageVideoUrl}
              autoPlay
              muted
              loop
              playsInline
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", zIndex: 0 }}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- full-bleed page background from an admin-uploaded URL (photo or animated GIF)
            <img
              src={orgSettings.linksPageImageUrl!}
              alt=""
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", zIndex: 0 }}
            />
          )}
          {/* Same even, moderate scrim across the whole page (unlike the
              homepage's bottom-heavy one) — here the readable content
              spans top to bottom, not just a block anchored at the
              bottom. */}
          <div style={{ position: "absolute", inset: 0, background: nf27 ? "linear-gradient(180deg, rgba(92,60,92,0.30) 0%, rgba(92,60,92,0.45) 30%, rgba(70,42,70,0.72) 60%, rgba(52,30,52,0.94) 100%)" : "rgba(11,46,44,0.55)", zIndex: 0 }} />
        </>
      )}

      {nf27 && (
        <div className="home-nf27-strip" aria-hidden="true">
          {["rayos", "ondas", "corazones", "aros", "estrellas", "flores"].map((t) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={t} src={`/nailfest2027/ficha-${t}.jpg`} alt="" />
          ))}
        </div>
      )}

      <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: nf27 ? 760 : 480 }}>
        {noEventNote && (
          <p className="links2-note" style={{ marginBottom: 20 }}>
            <b>Vista previa del equipo.</b> No hay ningún evento Nail Fest 2027 con fecha futura, ni publicado ni en borrador: por eso ves la lista de enlaces. Revisa el tema y la fecha del evento en el admin.
          </p>
        )}
        <div className="links-nf27-top" style={{ textAlign: "center", marginBottom: 32 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- fixed logo mark, not worth next/image's overhead here */}
          <img src={nf27 ? "/nailfest2027/logo-nailfest.png" : "/logo.png"} alt="Nail Fest" style={{ height: 72, width: "auto", margin: "0 auto", display: "block" }} />
          {orgSettings.homepageTagline && (
            <p
              style={{
                margin: "14px 0 0",
                fontSize: 13,
                fontWeight: 500,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                opacity: 0.8,
                textShadow: hasMedia ? "0 1px 6px rgba(0,0,0,0.35)" : "none",
              }}
            >
              {orgSettings.homepageTagline}
            </p>
          )}
          {orgSettings.linksPageReviewsBadge && !nf27 && (
            <div style={{ display: "flex", justifyContent: "center", marginTop: 16 }}>
              <ReviewsBadge scope="global" variant="dark" />
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {links.length === 0 && (
            <p style={{ fontSize: 14, opacity: 0.7, textAlign: "center" }}>Próximamente más enlaces.</p>
          )}
          {links.map((link, i) => (
            <TrackedLink
              key={link.id}
              id={link.id}
              href={link.url}
              className={nf27 ? `links-nf27-card links-nf27-card--${i % 3}` : undefined}
              style={nf27 ? undefined : {
                display: "block",
                padding: "16px 20px",
                borderRadius: 999,
                // Frosted-white pill, dark text — picked over a translucent-
                // dark or brand-teal treatment (all three mocked up and
                // compared) specifically for max legibility over a busy
                // photo/video background without darkening the whole page.
                background: "rgba(255,255,255,0.92)",
                color: "var(--accent-ink)",
                textDecoration: "none",
                fontSize: 15,
                fontWeight: 600,
                textAlign: ALIGN_CSS[link.textAlign],
                boxShadow: "0 6px 18px -8px rgba(0,0,0,0.45)",
              }}
            >
              {nf27 ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="links-nf27-ficha" src={`/nailfest2027/ficha-${FICHAS[i % 3]}.jpg`} alt="" />
                  <span className="links-nf27-title">{link.title}</span>
                  <span className="links-nf27-arrow" aria-hidden="true">→</span>
                </>
              ) : (
                link.title
              )}
            </TrackedLink>
          ))}
        </div>
      </div>
    </main>
  );
}
