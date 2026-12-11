// Nail Fest 2027's cover (2026-12, «Diseño de la página» → «Nail Fest 2027»): the mosaic of six tiles with the
// city's logo on a turquoise panel. Server component; the event's name, date and venue follow below it, in a card.
const TILES = ["rayos", "ondas", "corazones", "aros", "estrellas", "flores"] as const;

export function Nf27Fonts() {
  // Runtime link (not next/font/google: that one broke deploys before, see src/fonts/index.ts).
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Amaranth:wght@400;700&family=Lobster+Two:ital,wght@1,700&display=swap"
      />
    </>
  );
}

export function Nf27Hero({ cityName }: { cityName: string }) {
  return (
    <div className="nf27-hero">
      <div className="nf27-hero-tiles" aria-hidden="true">
        {TILES.map((t) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={t} src={`/nailfest2027/ficha-${t}.jpg`} alt="" />
        ))}
      </div>
      <div className="nf27-hero-logo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/nailfest2027/logo-bogota-corazon.png" alt={`Nail Fest ${cityName}`} width={788} height={576} />
      </div>
    </div>
  );
}

export function Nf27Strip() {
  return (
    <div className="nf27-strip" aria-hidden="true">
      {TILES.map((t) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={t} src={`/nailfest2027/ficha-${t}.jpg`} alt="" />
      ))}
    </div>
  );
}

export function Nf27Footer({ brandName, cityName }: { brandName: string; cityName: string }) {
  return (
    <footer className="nf27-footer">
      <div className="nf27-footer-logo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/nailfest2027/logo-bogota-corazon.png" alt={`Nail Fest ${cityName}`} width={788} height={576} />
      </div>
      <div className="nf27-footer-text">
        <strong>{brandName}</strong>
        <span>Donde se reúne el mundo de las uñas</span>
      </div>
      <a href="https://instagram.com/nailfest_co" target="_blank" rel="noopener noreferrer">
        @nailfest_co
      </a>
    </footer>
  );
}
