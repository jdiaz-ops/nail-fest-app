// The Nail Fest 2027 section title: the title, a wavy turquoise underline and three tilted tiles on the right (approved mockup 3).
export default function Nf27SecHead({ title, className = "" }: { title: string; className?: string }) {
  return (
    <div className={`nf27-sechead ${className}`.trim()}>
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
