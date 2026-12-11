import { fraunces900 } from "@/fonts";
import ScrollCarousel from "@/components/ScrollCarousel";
import GalleryGrid from "./GalleryGrid";
import ReviewsSection from "@/components/reviews/ReviewsSection";
import ReviewsBadge from "@/components/reviews/ReviewsBadge";
import { instagramHandles, youtubeVideo, type AgendaRow, type LandingBlock, type LandingCardIcon } from "@/lib/landingBlocks/types";

// "Michell Rodríguez" -> "MR"; a single name gives one letter.
function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
}

// Section headings in the brand's display face, same as the event hero.
const fraunces = fraunces900;

// What the "venue" block needs from the event itself — passed in by
// [eventSlug]/page.tsx so the block never stores a second copy of the
// venue name/address/hours that could go stale.
export interface LandingVenueContext {
  name: string;
  address: string;
  hours: string[];
  // Nail Fest 2027's day tiles («27 · Sábado · desde las 10:00 a. m.»): one per real day of the event.
  days?: { n: string; weekday: string; time: string }[];
}

const NF27_MOSAIC = ["rayos", "ondas", "corazones", "aros", "estrellas", "flores"] as const;

// Nail Fest 2027's «Dónde es» (approved mockup): the venue photo uncropped, with a pale-lilac plaque hanging over its lower
// edge — the heading, the pin, the name and the address in one piece.
function Nf27Venue({ block, venue, title }: { block: Extract<LandingBlock, { type: "venue" }>; venue: LandingVenueContext; title: string }) {
  return (
    <div className="nf27-venue">
      {block.imageUrl && (
        <div className="nf27-venue-photo">
          {/* eslint-disable-next-line @next/next/no-img-element -- admin-uploaded venue photo, arbitrary Blob URL */}
          <img src={block.imageUrl} alt={venue.name || title} />
        </div>
      )}
      <div className={`nf27-venue-card${block.imageUrl ? " has-photo" : ""}`}>
        <h2 className="nf27-venue-title">{title}</h2>
        <div className="nf27-venue-body">
          <span className="nf27-venue-pin" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
              <path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" />
              <circle cx="12" cy="10" r="2.6" />
            </svg>
          </span>
          <div className="nf27-venue-text">
            {venue.name && <strong>{venue.name}</strong>}
            {venue.address && <span>{venue.address}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

// Nail Fest 2027 «Demostraciones en Vivo» (approved mockup 2): the section title in the new style, then one framed band per day
// (date tile + day name + the day's carousel). The blocks are recognised by their text, so nothing changes if they don't match.
const plain = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const DAY_RE = /^(s[áa]bado|domingo)\s+(\d{1,2})\b/i;
function dayLabelOf(b: LandingBlock | undefined): string | null {
  if (!b) return null;
  const t = b.type === "text" ? plain(b.html) : b.type === "heading" ? plain(b.title) : "";
  return t && t.length < 60 && DAY_RE.test(t) ? t : null;
}
function Nf27SecHead({ title }: { title: string }) {
  return (
    <div className="nf27-sechead">
      <div className="nf27-sechead-text">
        <h2 className="landing-section-title">{title}</h2>
        <svg className="nf27-sechead-wave" viewBox="0 0 220 14" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 7q9-10 18 0t18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0" />
        </svg>
      </div>
      <div className="nf27-sechead-tiles" aria-hidden="true">
        {(["estrellas", "flores", "aros"] as const).map((t) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={t} src={`/nailfest2027/ficha-${t}.jpg`} alt="" />
        ))}
      </div>
    </div>
  );
}
function Nf27Day({ label, gallery }: { label: string; gallery: Extract<LandingBlock, { type: "gallery" }> }) {
  const m = DAY_RE.exec(label)!;
  const sat = /^s/i.test(m[1] ?? "");
  return (
    <section className={`nf27-day nf27-day--${sat ? "sat" : "sun"}`}>
      <header className="nf27-day-head">
        <span className="nf27-day-tile" aria-hidden="true">
          <b>{m[2] ?? ""}</b>
          <i>{sat ? "SÁB" : "DOM"}</i>
        </span>
        <h3 className="nf27-day-title">{label}</h3>
      </header>
      <GalleryGrid layout="carousel" items={gallery.items} showFirst={0} zoom={gallery.zoom} moreLabel="" />
    </section>
  );
}

// Renders Event.landingBlocks in order — see that column's own schema
// comment. Sits in the exact same spot descriptionHtml/salesContent do
// today (EventRegistration.tsx), so it inherits the same column width;
// no full-bleed breakout for the image/gallery blocks.
export interface LandingEventContext {
  id: string;
  name: string;
  publicName: string | null;
  city: string;
  startsAt: Date;
}

export default function LandingBlocksContent({ blocks, venue, event, nf27 = false }: { blocks: LandingBlock[]; venue: LandingVenueContext; event?: LandingEventContext | null; nf27?: boolean }) {
  const skip = new Set<number>();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {blocks.map((block, i) => {
        if (skip.has(i)) return null;
        // Nail Fest 2027: «Marcas Expositoras Confirmadas» (and the logos image/gallery right after it) stays hidden until the
        // new «Marcas participantes» image is ready — delete this block to show it again.
        if (nf27 && (block.type === "heading" || block.type === "text") && /marcas expositoras/i.test(plain(block.type === "heading" ? block.title : block.html ?? "")) ) {
          const nb = blocks[i + 1];
          if (nb && (nb.type === "image" || nb.type === "gallery")) skip.add(i + 1);
          return null;
        }
        switch (block.type) {
          case "reviews":
            // Async server component: loads its own data and renders
            // nothing below three approved reviews. No "Leer todas" button
            // here: a landing's job is the registration, not a tour.
            return <ReviewsSection key={i} scope={block.scope} event={event ?? null} title={block.title} limit={block.limit} showAllLink={false} />;

          case "reviewsBadge":
            return (
              <div key={i} style={{ display: "flex", justifyContent: "center" }}>
                <ReviewsBadge scope={block.scope} event={event ?? null} />
              </div>
            );

          case "text": {
            if (nf27) {
              const nextB = blocks[i + 1];
              const label = dayLabelOf(block);
              if (label && nextB && nextB.type === "gallery" && nextB.layout === "carousel" && nextB.items.length > 0) {
                skip.add(i + 1);
                return <Nf27Day key={i} label={label} gallery={nextB} />;
              }
              const t = plain(block.html ?? "");
              if (/^demostraci/i.test(t) && t.length < 40 && dayLabelOf(blocks[i + 1])) return <Nf27SecHead key={i} title={t} />;
            }
            return block.html ? <div key={i} className="event-description" dangerouslySetInnerHTML={{ __html: block.html }} /> : null;
          }
          case "image":
            return block.url ? (
              <figure key={i} className={`landing-block-image${block.desktopUrl ? " landing-block-image--duo" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- admin-uploaded, arbitrary Blob URL, one per event */}
                {block.desktopUrl ? (
                  <picture>
                    <source media="(min-width: 900px)" srcSet={block.desktopUrl} />
                    <img src={block.url} alt={block.caption || ""} />
                  </picture>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- admin-uploaded, arbitrary Blob URL
                  <img src={block.url} alt={block.caption || ""} />
                )}
                {block.caption && <figcaption>{block.caption}</figcaption>}
              </figure>
            ) : null;

          case "video": {
            if (!block.url) return null;
            const yt = youtubeVideo(block.url);
            return (
              <figure key={i} className="landing-block-video">
                {yt ? (
                  <div className={`landing-video-embed${yt.vertical ? " is-vertical" : ""}`}>
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${yt.id}?rel=0&playsinline=1`}
                      title={block.caption || "Video"}
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  </div>
                ) : block.autoplay ? (
                  <video src={block.url} autoPlay muted loop playsInline controls preload="auto" />
                ) : (
                  // "#t=0.1": without it, iPhones show a black box until play
                  // instead of the video's first frame.
                  <video src={`${block.url}#t=0.1`} controls playsInline preload="metadata" />
                )}
                {block.caption && <figcaption>{block.caption}</figcaption>}
              </figure>
            );
          }

          case "gallery":
            return block.items.length > 0 ? (
              <div key={i}>
                <GalleryGrid layout={block.layout} items={block.items} showFirst={block.showFirst} zoom={block.zoom} moreLabel={block.moreLabel} />
              </div>
            ) : null;

          case "faq": {
            const items = block.items.filter((item) => item.question.trim() || item.answer.trim());
            return items.length > 0 ? (
              <div key={i} className={nf27 ? "nf27-faq" : undefined}>
                {block.title &&
                  (nf27 ? (
                    <div className="nf27-faq-head">
                      <h2 className="landing-section-title">{block.title}</h2>
                      <div className="nf27-faq-tiles" aria-hidden="true">
                        {(["rayos", "corazones", "flores"] as const).map((t) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img key={t} src={`/nailfest2027/ficha-${t}.jpg`} alt="" />
                        ))}
                      </div>
                    </div>
                  ) : (
                    <h2 className={`landing-section-title ${fraunces.className}`}>{block.title}</h2>
                  ))}
                <div className={nf27 ? "nf27-faq-grid" : undefined}>
                {items.map((item, j) => (
                  <details className="sales-faq-item" key={j}>
                    <summary>
                      {/* An answer with no question (the whole T&C pasted as
                          one item) still needs something to tap on. */}
                      {item.question.trim() || "Leer más"}
                      <span className="sales-faq-icon" aria-hidden="true">
                        +
                      </span>
                    </summary>
                    <p className="sales-faq-answer">{item.answer}</p>
                  </details>
                ))}
                </div>
              </div>
            ) : null;
          }

          case "heading": {
            if (nf27) {
              const nb = blocks[i + 1];
              const label = dayLabelOf(block);
              if (label && nb && nb.type === "gallery" && nb.layout === "carousel" && nb.items.length > 0) {
                skip.add(i + 1);
                return <Nf27Day key={i} label={label} gallery={nb} />;
              }
              if (/^demostraci/i.test(block.title) && block.title.length < 40 && dayLabelOf(blocks[i + 1])) return <Nf27SecHead key={i} title={block.title} />;
            }
            // Nail Fest 2027: a heading followed by a photo is one piece — the photo beside a mosaic panel holding the title.
            const next = blocks[i + 1];
            // Nail Fest 2027, «Invitado Especial» (approved mockup 2): heading + photo (+ the text after it) as one lilac card.
            const after = blocks[i + 2];
            if (nf27 && /invitad/i.test(block.title) && next && next.type === "image" && next.url) {
              const bio = after && after.type === "text" && after.html ? after : null;
              skip.add(i + 1);
              if (bio) skip.add(i + 2);
              return (
                <div key={i} className="nf27-guest-wrap">
                <div className="nf27-guest">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="nf27-guest-stamp" src="/nailfest2027/ficha-flores.jpg" alt="" />
                  <h2 className="nf27-guest-label">{block.title}</h2>
                  <div className="nf27-guest-photo">
                    {/* eslint-disable-next-line @next/next/no-img-element -- admin-uploaded, arbitrary Blob URL */}
                    <img src={next.url} alt={next.caption || block.title} />
                  </div>
                  {bio && <div className="nf27-guest-text event-description" dangerouslySetInnerHTML={{ __html: bio.html }} />}
                </div>
                </div>
              );
            }
            // Only «Demostraciones…» (the approved piece); every other heading + photo keeps its usual layout.
            if (nf27 && /demostraci/i.test(block.title) && next && next.type === "image" && next.url) {
              skip.add(i + 1);
              return (
                <div key={i} className="nf27-feature">
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin-uploaded, arbitrary Blob URL */}
                  <img src={next.url} alt={next.caption || block.title} className="nf27-feature-photo" />
                  <div className="nf27-feature-panel">
                    <div className="nf27-feature-mosaic" aria-hidden="true">
                      {NF27_MOSAIC.map((t) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={t} src={`/nailfest2027/ficha-${t}.jpg`} alt="" />
                      ))}
                    </div>
                    <div className="nf27-feature-card">
                      {block.eyebrow && <span className="nf27-pill">{block.eyebrow}</span>}
                      <h2 className="landing-section-title">{block.title}</h2>
                      {block.intro && <p>{block.intro}</p>}
                      {next.caption && <p>{next.caption}</p>}
                    </div>
                  </div>
                </div>
              );
            }
            if (nf27 && block.title && next && next.type === "venue" && (venue.name || venue.address)) {
              skip.add(i + 1);
              return <Nf27Venue key={i} block={next} venue={venue} title={block.title} />;
            }
            // Nail Fest 2027: the title above the «points» cards (¿Qué encontrarás…?) with a wavy underline and three tiles (approved mockup 3).
            if (nf27 && block.title && next && next.type === "points") {
              return (
                <div key={i} className="nf27-sechead">
                  <div className="nf27-sechead-text">
                    {block.eyebrow && <span className="landing-section-eyebrow">{block.eyebrow}</span>}
                    <h2 className="landing-section-title">{block.title}</h2>
                    <svg className="nf27-sechead-wave" viewBox="0 0 220 14" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 7q9-10 18 0t18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0" />
                    </svg>
                    {block.intro && <p className="landing-section-intro">{block.intro}</p>}
                  </div>
                  <div className="nf27-sechead-tiles" aria-hidden="true">
                    {(["estrellas", "flores", "aros"] as const).map((t) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={t} src={`/nailfest2027/ficha-${t}.jpg`} alt="" />
                    ))}
                  </div>
                </div>
              );
            }
            return block.title || block.intro || block.eyebrow ? (
              <div key={i} className="landing-section">
                {block.eyebrow && <span className="landing-section-eyebrow">{block.eyebrow}</span>}
                {block.title && <h2 className={`landing-section-title ${fraunces.className}`}>{block.title}</h2>}
                {block.intro && <p className="landing-section-intro">{block.intro}</p>}
              </div>
            ) : null;
          }

          case "card":
            return block.title || block.html ? (
              <div key={i} className={`landing-card landing-card--${block.tone}${block.imageUrl ? " landing-card--img" : ""}${block.imageUrl && /gratis/i.test(block.html ?? "") ? " landing-card--gratis" : ""}`}>
                {block.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- admin-uploaded photo, arbitrary Blob URL
                  <img src={block.imageUrl} alt={block.title} className="landing-card-image" />
                )}
                <div className="landing-card-main">
                  {block.icon !== "none" && (
                    <span className="landing-card-icon" aria-hidden="true">
                      <CardIcon icon={block.icon} />
                    </span>
                  )}
                  <div className="landing-card-text">
                    {block.eyebrow && <span className="landing-card-eyebrow">{block.eyebrow}</span>}
                    {block.title && <h3 className="landing-card-title">{block.title}</h3>}
                    {/* Sanitized server-side, same as text blocks — see lib/events.ts */}
                    {block.html && <div className="landing-card-body" dangerouslySetInnerHTML={{ __html: block.html }} />}
                  </div>
                </div>
              </div>
            ) : null;

          case "points": {
            const items = block.items.filter((item) => item.title || item.text);
            return items.length > 0 ? (
              <div key={i} className={`landing-points landing-points--${block.tone}`}>
                {items.map((item, j) => (
                  <div key={j} className="landing-point">
                    {nf27 && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="nf27-point-stamp" src={`/nailfest2027/ficha-${NF27_MOSAIC[j % NF27_MOSAIC.length]}.jpg`} alt="" />
                    )}
                    {item.title && <h3 className="landing-point-title">{item.title}</h3>}
                    {item.text && <p className="landing-point-text">{item.text}</p>}
                  </div>
                ))}
              </div>
            ) : null;
          }

          case "agenda":
            return block.rows.length > 0 ? (
              <div key={i} className="landing-agenda">
                {block.rows.map((row, j) => (
                  <AgendaRowView key={j} row={row} />
                ))}
              </div>
            ) : null;

          case "venue":
            if (nf27 && (venue.name || venue.address)) return <Nf27Venue key={i} block={block} venue={venue} title="Dónde es" />;
            return venue.name || venue.address ? (
              <div key={i} className="landing-venue">
                {block.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- admin-uploaded venue photo, arbitrary Blob URL
                  <img src={block.imageUrl} alt="" className="landing-venue-image" />
                )}
                <div className="landing-venue-card">
                  {venue.name && <strong className="landing-venue-name">{venue.name}</strong>}
                  {venue.address && <span>{venue.address}</span>}
                  {venue.hours.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                  {block.mapsUrl && (
                    <a href={block.mapsUrl} target="_blank" rel="noopener noreferrer" className="landing-venue-link">
                      Ver en Google Maps
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 12h14M13 6l6 6-6 6" />
                      </svg>
                    </a>
                  )}
                </div>
              </div>
            ) : null;

          case "people":
            return block.items.length > 0 ? (
              <div key={i} className="landing-people">
                <ScrollCarousel>
                  {block.items.map((person, j) => (
                    <div key={j} className="landing-person">
                      {person.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- admin-uploaded photo, arbitrary Blob URL
                        <img src={person.photoUrl} alt="" className="landing-person-photo" />
                      ) : (
                        <span className={`landing-person-initials landing-person-initials--${person.tone}`} aria-hidden="true">
                          {initials(person.name)}
                        </span>
                      )}
                      <strong className="landing-person-name">{person.name}</strong>
                      {person.handle && (
                        <span className="landing-person-handle">{person.handle.startsWith("@") ? person.handle : `@${person.handle}`}</span>
                      )}
                      {person.tag && <span className={`landing-chip landing-chip--${person.tone}`}>{person.tag}</span>}
                    </div>
                  ))}
                </ScrollCarousel>
              </div>
            ) : null;

          default:
            return null;
        }
      })}
    </div>
  );
}

// "10:15 a. m." -> big "10:15" with a small "a. m." under it, like the
// Instagram cronograma; anything else ("SÁB 7 · 2:00") is shown as typed.
function AgendaTime({ chip }: { chip: string }) {
  const match = /^(\d{1,2}[:.]\d{2})\s*(.*)$/.exec(chip.trim());
  return (
    <span className="landing-agenda-time">
      {match ? (
        <>
          <span className={`landing-agenda-time-digits ${fraunces.className}`}>{match[1]}</span>
          {match[2] && <span className="landing-agenda-time-suffix">{match[2]}</span>}
        </>
      ) : (
        <span className="landing-agenda-time-text">{chip}</span>
      )}
    </span>
  );
}

function AgendaRowView({ row }: { row: AgendaRow }) {
  if (row.kind === "day") {
    if (!row.chip) return null;
    const day = <h3 className={`landing-agenda-day landing-agenda-day--${row.tone} ${fraunces.className}`}>{row.chip}</h3>;
    // The day's own title and hours, when the program gives them.
    if (!row.topic && !row.text) return day;
    return (
      <div className="landing-agenda-dayhead">
        {day}
        {row.topic && <strong className="landing-agenda-day-title">{row.topic}</strong>}
        {row.text && <span className="landing-agenda-day-hours">{row.text}</span>}
      </div>
    );
  }

  // Rows saved before topic/instructor existed keep everything in `text`.
  const title = row.topic || row.text;
  const note = row.topic ? row.text : "";
  const showSponsor = row.sponsored && (row.brand || row.brandLogoUrl);
  const who = [row.instructor, showSponsor ? "" : row.brand].filter(Boolean).join(" · ");
  const handles = instagramHandles(row.handles);
  if (!title && !who && !row.chip) return null;

  return (
    <div className={`landing-agenda-row landing-agenda-row--${row.tone}${showSponsor ? " is-sponsored" : ""}`}>
      {showSponsor && (
        <div className="landing-agenda-sponsor">
          <span>Presentado por</span>
          {/* The brand's name, not its logo: uploaded logos come in every
              size and background (a white box on the tinted row) and
              never line up with each other. A logo is only the fallback
              for a row that has no brand name typed. */}
          {row.brand ? (
            <strong className={`landing-agenda-sponsor-name ${fraunces.className}`}>{row.brand}</strong>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- admin-uploaded logo, arbitrary Blob URL
            <img src={row.brandLogoUrl} alt="" className="landing-agenda-sponsor-logo" />
          )}
        </div>
      )}
      <div className="landing-agenda-main">
        {row.chip && <AgendaTime chip={row.chip} />}
        <div className="landing-agenda-info">
          {title && <strong className="landing-agenda-topic">{title}</strong>}
          {who && <span className="landing-agenda-who">{who}</span>}
          {handles.length > 0 && (
            <span className="landing-agenda-handles">
              {handles.map((h) => (
                <a key={h} href={`https://instagram.com/${encodeURIComponent(h)}`} target="_blank" rel="noopener noreferrer">
                  @{h}
                </a>
              ))}
            </span>
          )}
          {note && <span className="landing-agenda-note">{note}</span>}
        </div>
        {row.photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- admin-uploaded photo, arbitrary Blob URL
          <img src={row.photoUrl} alt={row.instructor} className="landing-agenda-photo" />
        )}
      </div>
    </div>
  );
}

function CardIcon({ icon }: { icon: LandingCardIcon }) {
  const common = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (icon) {
    case "gift":
      return (
        <svg {...common}>
          <rect x="3" y="8" width="18" height="4" rx="1" />
          <path d="M12 8v13M5 12v9h14v-9M12 8a3 3 0 1 1 3-3c0 3-3 3-3 3zM12 8a3 3 0 1 0-3-3c0 3 3 3 3 3z" />
        </svg>
      );
    case "ticket":
      return (
        <svg {...common}>
          <path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z" />
          <path d="M13 5v14" strokeDasharray="2 3" />
        </svg>
      );
    case "star":
      return (
        <svg {...common}>
          <path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9z" />
        </svg>
      );
    case "clock":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" />
          <path d="M12 6v6l4 2" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6z" />
          <path d="m8.8 12.2 2.3 2.3 4.3-4.6" />
        </svg>
      );
    default:
      return null;
  }
}
