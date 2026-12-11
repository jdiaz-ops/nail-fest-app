import type { Event } from "@prisma/client";
import { getOrgSettings } from "@/lib/settings";
import { nailFestAsistire } from "@/lib/nailfest/asistire";
import ImpAsistire from "../imparables/ImpAsistire";
import { amaranth, fraunces, inter } from "./fonts";

// Nail Fest's «Asistiré» page (2026-10-30): the image maker of Manicuristas
// Imparables' (ImpAsistire.tsx), with Nail Fest's image, in the site's colors
// (.imp.nf in globals.css). Shown by her own link — from her confirmation
// email and the page after signing up — and by the team's sample link
// (app/asistire/[token]).
export default async function NailFestAsistireScreen({ event, token }: { event: Event; token?: string }) {
  const orgSettings = await getOrgSettings();
  const { texts, linkHref } = await nailFestAsistire(event, orgSettings.timezone);

  if (event.theme === "NAIL_FEST_2027") {
    // Nail Fest 2027 (2026-12-12): the page and its image in the fichas' look, in Amaranth (asistireArt27.ts).
    const face = { display: amaranth.style.fontFamily, body: amaranth.style.fontFamily };
    return (
      <main className={`imp nf nf27as ${amaranth.variable} ${fraunces.variable} ${inter.variable}`}>
        <div className="imp-co">
          <div className="nf27-ok-strip nf27as-strip" aria-hidden="true">
            {(["rayos", "ondas", "corazones", "aros", "estrellas", "flores"] as const).map((t) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={t} src={`/nailfest2027/ficha-${t}.jpg`} alt="" />
            ))}
          </div>
          <header className="imp-co-top nf27as-top">
            <a className="imp-co-back" href={`/${event.slug}`}>
              <span aria-hidden="true">←</span>
              <span className="imp-co-back-t">Volver</span>
            </a>
            <span className="nf27as-name">{event.publicName?.trim() || event.name}</span>
            <span />
          </header>
          <div className="imp-co-main">
            <ImpAsistire design="NAIL_FEST_2027" texts={texts} fonts={face} linkHref={linkHref} track={token} />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className={`imp nf ${fraunces.variable} ${inter.variable}`}>
      <div className="imp-co">
        <header className="imp-co-top">
          <a className="imp-co-back" href={`/${event.slug}`}>
            <span aria-hidden="true">←</span>
            <span className="imp-co-back-t">Volver</span>
          </a>
          <a className="nf-co-logo" href={`/${event.slug}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- the logo, small */}
            <img src="/logo.png" alt="Nail Fest" width={45} height={36} />
          </a>
          <span />
        </header>
        <div className="imp-co-main">
          <ImpAsistire design="NAIL_FEST" texts={texts} fonts={{ display: fraunces.style.fontFamily, body: inter.style.fontFamily }} linkHref={linkHref} track={token} />
        </div>
      </div>
    </main>
  );
}
