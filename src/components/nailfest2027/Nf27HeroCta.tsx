"use client";

// Nail Fest 2027, desktop: the main call to action in the first screen, beside the name and the date (the floating bar only
// appears once this one has scrolled out of view). Opens the same registration modal as every other button, through the
// same event ClickableHero uses (EventRegistration.tsx listens for it).
export default function Nf27HeroCta({ label, note }: { label: string; note?: string | null }) {
  return (
    <div className="nf27-hero-cta">
      <button type="button" className="nf27-hero-cta-btn" data-nf27-hero-cta onClick={() => window.dispatchEvent(new Event("nailfest:open-registration"))}>
        {label}
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
      {note && <p>{note}</p>}
    </div>
  );
}
