"use client";

import { useEffect, useRef, useState } from "react";
import { fraunces800and900 } from "@/fonts";
import RegistrationForm, { type QuestionView, type RegisterPayload } from "./RegistrationForm";
import EventGalleryCarousel from "./EventGalleryCarousel";
import Nf27SecHead from "./nailfest2027/Nf27SecHead";
import { track, waitForFbpCookie, ensureFbcCookie } from "./tracking";
import { formatPhoneDisplay, INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/brand";
import NailFestSignedUp, { type NailFestSignupResult, type NailFestSignupScreen } from "./nailfest/SignedUp";

declare global {
  interface Window {
    // Microsoft Clarity's own snippet (added directly in layout.tsx,
    // outside this codebase's own tracking) — optional-chained everywhere
    // it's called since a blocked/not-yet-loaded script must never break
    // the registration flow, same posture as window.fbq in tracking.ts.
    clarity?: (...args: unknown[]) => void;
  }
}

// Same face the admin already uses for its own brand/celebratory moments
// (EventForm.tsx, the CRM/Settings section headers) — one display font for
// "this is a brand moment" across the whole app, not a second one just for
// this screen.
const fraunces = fraunces800and900;

export interface PublicTicketTypeView {
  id: string;
  name: string;
  price: number;
  minPerOrder: number;
  maxPerOrder: number;
  remaining: number;
}

interface Props {
  eventSlug: string;
  eventName: string;
  eventCity: string;
  eventWhen: string; // pre-formatted "Sáb 5 sep 2026, 10:00 a. m. - dom 6 sep 2026, 5:00 p. m."
  eventVenue: string; // pre-formatted "Lugar — Dirección", or "" if neither is set
  professionOptions: string[];
  questions: QuestionView[];
  ticketTypes: PublicTicketTypeView[];
  registerButtonLabel: string;
  // OrgSettings.name — "Nail Fest" by default, but admin-editable, so the
  // confirmation wordmark stays correct if that ever changes instead of
  // hardcoding the brand name here.
  brandName: string;
  // Already-sanitized (sanitizeHtml.ts) event.description — rendered here
  // rather than by [eventSlug]/page.tsx itself so the description and the
  // sticky sidebar info card (desktop only, see globals.css's
  // .event-page-body) can live in the same two-column grid: this
  // component owns eventName/eventWhen/eventVenue/registerButtonLabel
  // already, so the sidebar's own copy of that info renders from here
  // too instead of needing that state lifted back up into the (server
  // component) page.
  descriptionHtml: string | null;
  // Optional richer replacement for the descriptionHtml block above — see
  // Event.salesPageContent's own schema comment. When set (only by
  // [eventSlug]/page.tsx, only for an event that has salesPageContent),
  // this renders in the description's exact spot instead of it; every
  // other event leaves this undefined and keeps rendering descriptionHtml
  // exactly as before. Nothing else in this component branches on it —
  // the registration form, modal, CTA buttons and sidebar are identical
  // either way.
  salesContent?: React.ReactNode;
  // Same idea as salesContent, for Event.landingBlocks — see that
  // column's own schema comment. Set only when the event has
  // useLandingBlocks on; salesContent still wins if somehow both are set
  // (shouldn't happen — mutually exclusive at the data-entry level).
  landingBlocksContent?: React.ReactNode;
  // See Event.galleryImageUrls's own schema comment. Empty array (the
  // default) renders nothing — EventGalleryCarousel.tsx itself also
  // guards on this, but checking here too avoids mounting the component
  // (and its scroll listener) at all for the common case.
  galleryImageUrls: string[];
  // See Event.galleryTitle / Event.ctaNote's own schema comments — both
  // optional, null renders nothing.
  galleryTitle: string | null;
  ctaNote: string | null;
  // Headline of the closing band at the end of the page — the admin's own
  // Event.closingText, or the page's auto-built sentence when that's empty.
  closingText: string;
  // "modal": only the checkout (the modal, its tracking, ?registrar=1 and
  // the nailfest:open-registration event), for a page that draws
  // everything else itself — Manicuristas Imparables' own page
  // (components/imparables/). Absent = the whole page body, as always.
  layout?: "page" | "modal";
  // Nail Fest's own screen after signing up, for an event that switched it
  // on (2026-10-30, components/nailfest/SignedUp.tsx) — the event's part;
  // hers comes in /api/register's answer. Absent: the usual screen.
  signupScreen?: NailFestSignupScreen;
  // The team's look at that screen (?vista=inscrita on the event's page, from
  // «Después de la inscripción»): open on it, with Laura's sample «Asistiré».
  signupPreview?: { result: NailFestSignupResult; email: string; phone: string };
  // Nail Fest 2027's look: the closing band sits on the mosaic.
  nf27?: boolean;
  // Short date for the desktop floating bar («27 y 28 de febrero»).
  shortWhen?: string;
}

// One combined checkout step (Shopify-style, per the admin's own call —
// with no payment step to protect, a separate "review before you submit"
// screen was pure friction) — ticket quantity (if any) and the form
// together, one button that really submits. "Resumen" is the destination
// AFTER that submit (the confirmation), not a step you pass through
// before it.
type Step = "checkout" | "resumen";

export default function EventRegistration({
  eventSlug,
  eventName,
  eventCity,
  eventWhen,
  eventVenue,
  professionOptions,
  questions,
  ticketTypes,
  registerButtonLabel,
  brandName,
  descriptionHtml,
  salesContent,
  landingBlocksContent,
  galleryImageUrls,
  galleryTitle,
  ctaNote,
  closingText,
  layout = "page",
  signupScreen,
  signupPreview,
  nf27,
  shortWhen,
}: Props) {
  const hasTicketTypes = ticketTypes.length > 0;
  const [open, setOpen] = useState(Boolean(signupPreview));
  const [step, setStep] = useState<Step>(signupPreview ? "resumen" : "checkout");
  // Hers, for Nail Fest's screen after signing up (signupScreen above).
  const [signup, setSignup] = useState<NailFestSignupResult | null>(signupPreview?.result ?? null);
  // The real email just submitted — shown back on the confirmation screen
  // so the person knows exactly where to look for their QR (and, if it's
  // wrong, that they typed it wrong). Cleared whenever the modal is
  // reopened for a fresh attempt (see openModal below).
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(signupPreview?.email ?? null);
  // Same reasoning as submittedEmail — shown back so the person can spot
  // a typo'd number. whatsappTicketLinkSent is whether /api/register
  // actually attempted the WhatsApp send (see sendTicketLinkViaWhatsApp's
  // own comment) — the confirmation screen's WhatsApp pill only renders
  // when this is true, so it never claims something that didn't happen
  // (automation off, no WHATSAPP consent, or no phone).
  const [submittedPhone, setSubmittedPhone] = useState<string | null>(signupPreview?.phone ?? null);
  const [whatsappTicketLinkSent, setWhatsappTicketLinkSent] = useState(Boolean(signupPreview));
  // Only pre-select when there's exactly one type AND it actually has
  // stock — a single sold-out type must NOT default to a nonzero
  // quantity, or the submit button would wrongly enable with nothing
  // real behind it.
  const onlyType = ticketTypes.length === 1 && (ticketTypes[0]?.remaining ?? 0) > 0 ? ticketTypes[0] : undefined;
  const [selectedTicketTypeId, setSelectedTicketTypeId] = useState<string | null>(onlyType?.id ?? null);
  const [quantity, setQuantity] = useState<number>(onlyType?.minPerOrder ?? 0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // The "Síguenos en Instagram" link (below, resumen step) opening in a
  // new tab is exactly what Clarity flagged as its single most-clicked
  // "dead click" on the whole page — Instagram/Facebook's own in-app
  // browser often can't really open a second tab, so the click looks like
  // it did nothing. Detected client-side only (not known at SSR time,
  // see the effect below) — defaults to the safe target="_blank" behavior
  // for the very first paint so server and client render identically and
  // React never sees a hydration mismatch; the effect corrects it right
  // after mount for the in-app-browser case.
  const [inAppBrowser, setInAppBrowser] = useState(false);
  useEffect(() => {
    setInAppBrowser(/Instagram|FBAN|FBAV/i.test(navigator.userAgent || ""));
  }, []);
  const firedCheckoutStart = useRef(false);
  const inlineButtonRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef<HTMLElement>(null);
  // Floating CTA only appears once the inline one (right after the venue,
  // in [eventSlug]/page.tsx's own layout) has scrolled out of view — the
  // user's own instruction after seeing it float the whole time regardless
  // of scroll position, sitting on top of content the entire page. Real
  // scroll-position tracking, not a fixed delay/pixel guess: an
  // IntersectionObserver on the inline button itself, so this stays
  // correct regardless of how tall the venue/description content above
  // and around it ends up being for any given event.
  const [showFloating, setShowFloating] = useState(false);

  useEffect(() => {
    // Both of these used to fire immediately on mount — see
    // waitForFbpCookie's own comment for why that meant almost every
    // PageView/ViewContent carried zero identity signal at all for
    // anyone without a fbclid: _fbp can ONLY come from the real Pixel,
    // which is still loading at that exact moment. Wait once, then fire
    // both — ViewContent doesn't need its own separate wait, it picks up
    // the same now-set _fbp for free.
    (async () => {
      await waitForFbpCookie();
      // Only now, AFTER giving the real Pixel (MetaPixelScript.tsx) its
      // chance to load and set its own _fbc — fbevents.js sets _fbp and
      // _fbc together, so if the wait above found _fbp, _fbc is almost
      // certainly already set too. ensureFbcCookie() is a no-op in that
      // case; it only reconstructs one itself if the Pixel never got the
      // chance to (slow load, ad blocker). See its own comment for why
      // the order matters.
      ensureFbcCookie();
      track("PageView");
      track("ViewContent");
    })();
  }, []);

  // …and hides again once the closing band (which has its own button)
  // scrolls in, so it never sits on top of that button or the logo below.
  useEffect(() => {
    const inline = inlineButtonRef.current;
    if (!inline) return;
    const closing = closingRef.current;
    const visible = new Map<Element, boolean>();
    // Nail Fest 2027 on desktop: the main button is the one in the first screen; the bar only takes over once that one has gone
    // off the TOP of the screen (never at the top of the page, where it would cover the content). On mobile nothing changes.
    const heroCta = nf27 ? document.querySelector<HTMLElement>("[data-nf27-hero-cta]") : null;
    const main = heroCta && heroCta.offsetParent !== null ? heroCta : inline;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) visible.set(entry.target, entry.isIntersecting);
      // Desktop only: never at load, only once the main button has gone off the top. (Mobile keeps its usual behavior.)
      const desktop = window.matchMedia("(min-width: 900px)").matches;
      const passed = nf27 && desktop ? main.getBoundingClientRect().bottom < 0 : true;
      setShowFloating(!visible.get(main) && passed && !(closing && visible.get(closing)));
    });
    observer.observe(main);
    if (closing) observer.observe(closing);
    return () => observer.disconnect();
  }, [nf27]);

  // ClickableHero.tsx (rendered by the SERVER-component parent, a
  // separate client island with no shared parent state to prop-drill
  // through) dispatches this on tap — Clarity showed real taps on the
  // banner expecting the registration modal to open.
  // "?registrar=1" — the "Quiero mi entrada" button on a topic page
  // ([eventSlug]/[pageSlug]) lands here with the form already open. The
  // flag is dropped from the address bar so a reload doesn't reopen it;
  // any utm_* params stay, since RegistrationForm reads them for attribution.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("registrar") !== "1") return;
    url.searchParams.delete("registrar");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    openModal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    function handleOpenFromHero() {
      openModal();
    }
    window.addEventListener("nailfest:open-registration", handleOpenFromHero);
    return () => window.removeEventListener("nailfest:open-registration", handleOpenFromHero);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openModal() {
    setOpen(true);
    // Own Clarity funnel event — see the resumen step's own
    // "registro_exitoso" for the other half. Fires every open, not
    // gated by firedCheckoutStart below (that guard is about not
    // double-firing Meta's InitiateCheckout, unrelated to this).
    window.clarity?.("event", "abrir_registro");
    if (!firedCheckoutStart.current) {
      firedCheckoutStart.current = true;
      track("InitiateCheckout");
      // Our own top-of-funnel counter (see /api/funnel/open's own comment)
      // — Meta's own InitiateCheckout above lives in Meta's dashboard, not
      // ours, so there was no way to show "abrió vs. escribió correo vs.
      // confirmó" on one report page without this. Fire-and-forget, same
      // posture as track() itself.
      fetch("/api/funnel/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventSlug }),
        keepalive: true,
      }).catch(() => {});
    }
  }

  function closeModal() {
    setOpen(false);
  }

  const selectedType = ticketTypes.find((t) => t.id === selectedTicketTypeId) ?? null;
  const requiresTicketPick = hasTicketTypes && !selectedType;

  function setTypeQuantity(typeId: string, next: number) {
    const type = ticketTypes.find((t) => t.id === typeId);
    if (!type) return;
    if (next <= 0) {
      setSelectedTicketTypeId(null);
      setQuantity(0);
      return;
    }
    const clamped = Math.min(Math.max(next, type.minPerOrder), Math.min(type.maxPerOrder, type.remaining));
    // Only one ticket type per registration today (Registration has a
    // single ticketTypeId/ticketCount pair, not a cart of line items) —
    // picking a quantity on one type resets any other back to 0 instead
    // of silently only keeping the last one server-side.
    setSelectedTicketTypeId(typeId);
    setQuantity(clamped);
  }

  async function handleSubmitPayload(payload: RegisterPayload) {
    setSubmitting(true);
    setSubmitError(null);

    // Shared with the server-side CAPI Purchase call (see /api/register)
    // so Meta dedupes the Pixel + CAPI pair instead of double-counting —
    // same mechanism as track() in tracking.ts, see MetaPixelScript.tsx.
    // NOT fired here anymore for everyone: a paid ticket type isn't a real
    // purchase yet at this point, just a checkout attempt about to be sent
    // to Wompi — firing the pixel now would count people who never
    // actually pay. It fires below, only once the response confirms this
    // was an immediate (free) confirmation.
    const purchaseEventId = crypto.randomUUID();
    const bodyToSend: RegisterPayload = {
      ...payload,
      ticketTypeId: selectedType?.id,
      ticketCount: selectedType ? quantity : undefined,
      purchaseEventId,
    };

    // Clarity session recordings (in-app browsers on Instagram/Facebook,
    // mostly) traced real failed registrations to this fetch — or the
    // fbq() call below — throwing with nothing wrapping it. The
    // registration itself can already be saved server-side by the time
    // that happens (a webview bridge error firing on the RESPONSE, not
    // the request), so the person would see the button just... do
    // nothing, with no error and no success screen either, even though
    // they were already registered. Wrapped so a broken network or
    // in-app-browser bridge always resolves to ONE of: success screen,
    // or a clear retryable error — never silence.
    let res: Response;
    try {
      res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyToSend),
      });
    } catch {
      setSubmitting(false);
      setSubmitError("No pudimos completar tu registro, intenta de nuevo.");
      return;
    }

    setSubmitting(false);

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setSubmitError(
        body?.error === "event_not_found"
          ? "Este evento ya no está disponible."
          : body?.error === "not_permitted"
            ? "No podemos completar tu registro con este correo."
            : body?.error === "email_domain_invalid"
              ? "Ese correo no parece existir — revisa que el dominio (después de la @) esté bien escrito."
              : body?.error === "missing_required_fields"
              ? "Faltan campos obligatorios — revisa el formulario."
              : body?.error === "email_mismatch"
                ? "Los correos no coinciden — revísalos."
                : body?.error === "sold_out"
                  ? "Justo se agotaron las entradas de este tipo mientras llenabas el formulario."
                  : body?.error === "invalid_ticket_quantity"
                    ? "La cantidad elegida ya no es válida — ajústala arriba."
                    : body?.error === "ticket_window_closed"
                      ? "Este precio ya cerró. Recarga la página para ver el de hoy."
                      : body?.error === "no_ticket_on_sale"
                        ? "Ahora mismo no hay entradas a la venta."
                        : "Algo salió mal, intenta de nuevo."
      );
      return;
    }

    const body = await res.json().catch(() => ({}));
    if (body?.requiresPayment && body?.checkoutUrl) {
      // Paid ticket type — off to Wompi's own hosted checkout. Nothing
      // else to do here: Wompi redirects back to /[eventSlug]/pago,
      // which is what actually finishes this (see that page's own
      // comment) — this tab is about to navigate away regardless.
      window.location.href = body.checkoutUrl;
      return;
    }

    // Success screen FIRST — the registration already succeeded
    // server-side at this point, so nothing below this line may ever be
    // able to stop it from showing. fbq() specifically has thrown inside
    // some in-app-browser webviews (see this function's own comment
    // above) — wrapped so that can never again eat the success screen it
    // used to run before.
    setSubmittedEmail(payload.email);
    setSubmittedPhone(payload.phone);
    setWhatsappTicketLinkSent(Boolean(body?.whatsappTicketLinkSent));
    setSignup(body?.signup ?? null);
    setStep("resumen");
    window.clarity?.("event", "registro_exitoso");

    if (payload.consents.advertising) {
      try {
        window.fbq?.("track", "Purchase", {}, { eventID: purchaseEventId });
      } catch {
        // Swallowed on purpose — the person already saw the success
        // screen above; a broken pixel call here must never look like a
        // failed registration to them. The server-side CAPI Purchase
        // (registrationConfirmation.ts) already carries this same
        // eventID regardless of whether this client-side call worked.
      }
    }
  }

  return (
    <>
      {layout === "page" && (
        <>
          {/* Two-column body on desktop (see globals.css's .event-page-body) —
              content (inline CTA + description) on the left, a sticky info
              card repeating date/venue/CTA on the right, same shape as our
              previous ticketing platform's own event page reads. Below the ~900px breakpoint this
              collapses to a single column and the sidebar is hidden entirely
              (display:none) — the mobile experience is untouched, just the
              inline CTA below and the floating one further down. */}
          <div className="event-page-body">
            <div className="event-page-content">
              {/* Inline CTA — sits in normal page flow at the top of the
                  content column. The ref is what the floating CTA below
                  watches to know when to take over (mobile only). */}
              <div ref={inlineButtonRef} className="event-inline-cta">
                <button type="button" className="primary" onClick={openModal}>
                  {registerButtonLabel}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>
                {ctaNote && <p className="event-cta-note">{ctaNote}</p>}
              </div>

              {galleryImageUrls.length > 0 && (
                <>
                  {galleryTitle && (nf27 ? <Nf27SecHead title={galleryTitle} className="nf27-sechead--gallery" /> : <h2 className={`event-gallery-title ${fraunces.className}`}>{galleryTitle}</h2>)}
                  <EventGalleryCarousel imageUrls={galleryImageUrls} />
                </>
              )}

              {salesContent ? (
                <div className="event-description">{salesContent}</div>
              ) : landingBlocksContent ? (
                <div className="event-description">{landingBlocksContent}</div>
              ) : (
                descriptionHtml && (
                  // Sanitized server-side before it was ever stored
                  // (lib/sanitizeHtml.ts, used by lib/events.ts's
                  // createEvent/updateEvent) — this is the one place that
                  // sanitizing has to hold, since this renders on an
                  // unauthenticated public page.
                  <div className="event-description" dangerouslySetInnerHTML={{ __html: descriptionHtml }} />
                )
              )}
            </div>

            <aside className="event-page-sidebar">
              <div className="event-page-sidebar-card">
                <h2>{eventName}</h2>
                {/* Fecha/hora deliberadamente NO se repite aquí — ya está
                    arriba del todo, en el header de la página (ver
                    [eventSlug]/page.tsx), y quedaba redundante en esta
                    tarjeta. La tarjeta mantiene el lugar + el CTA. */}
                {eventVenue && (
                  <p className="event-page-sidebar-meta">
                    <PinIcon /> {eventVenue}
                  </p>
                )}
                <button type="button" className="primary" onClick={openModal} style={{ marginTop: 4 }}>
                  {registerButtonLabel}
                </button>
              </div>
            </aside>
          </div>

          {/* Closing band — one last CTA at the very end, after everything
              the person scrolled through. Full-bleed via CSS (see
              .event-closing). */}
          <section className="event-closing" ref={closingRef}>
            {nf27 && (
              <div className="nf27-closing-mosaic" aria-hidden="true">
                {["rayos", "ondas", "corazones", "aros", "estrellas", "flores"].map((t) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={t} src={`/nailfest2027/ficha-${t}.jpg`} alt="" />
                ))}
              </div>
            )}
            <div className="event-closing-inner">
              <h2 className={`event-closing-title ${fraunces.className}`}>{closingText}</h2>
              <button type="button" className="event-closing-button" onClick={openModal}>
                {registerButtonLabel}
              </button>
            </div>
            <div className="event-closing-footer" aria-hidden="true" />
          </section>
          <footer className="event-page-footer">
            {/* eslint-disable-next-line @next/next/no-img-element -- fixed logo mark, same as the homepage's */}
            <img src="/logo.png" alt={brandName} className="event-page-footer-logo" />
            <p className="event-page-footer-tagline">Donde se reúne el mundo de las uñas</p>
          </footer>

          {/* Floating CTA — mobile only (hidden ≥900px, see globals.css's
              .event-floating-cta — the sidebar card above is always visible
              on desktop, so a floating bar on top of it is redundant there).
              Only once the inline one above has scrolled out of view,
              centered within the page's own column instead of pinned to the
              raw viewport edge so it doesn't drift off on a wide screen. */}
          {!open && showFloating && (
            <div className="event-floating-cta">
              <div className={nf27 ? "nf27-floating-inner" : undefined} style={{ width: "100%", maxWidth: 440 }}>
                {nf27 && (
                  <div className="nf27-floating-info">
                    <strong>{eventName}</strong>
                    {shortWhen && <span>{shortWhen}</span>}
                  </div>
                )}
                <button
                  type="button"
                  className="primary"
                  onClick={openModal}
                  style={{ boxShadow: "0 8px 24px -6px rgba(0,0,0,0.35)" }}
                >
                  {registerButtonLabel}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {open && (
        <div
          className={nf27 ? "nf27-modal-overlay" : undefined}
          onClick={closeModal}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(28,19,16,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 100,
          }}
        >
          <div
            className={nf27 ? "nf27-modal" : undefined}
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff",
              borderRadius: 14,
              width: "100%",
              maxWidth: 720,
              maxHeight: "90vh",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div className={nf27 ? "nf27-modal-head" : undefined} style={{ padding: "20px 24px 16px", borderBottom: "1px solid #e3e1dc" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                {/* Fecha/lugar ya no se repiten aquí — quedan arriba del botón
                    flotante, en la página misma (ver [eventSlug]/page.tsx),
                    así que mostrarlos otra vez en el modal era redundante. */}
                <div>
                  <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>{eventName}</h2>
                </div>
                <button
                  type="button"
                  className={nf27 ? "nf27-modal-close" : undefined}
                  onClick={closeModal}
                  aria-label="Cerrar"
                  style={{ border: "none", background: "transparent", fontSize: 22, lineHeight: 1, cursor: "pointer", color: "#5b5f6b" }}
                >
                  ×
                </button>
              </div>
            </div>

            <div className={nf27 ? "nf27-modal-body" : undefined} style={{ padding: 24 }}>
              {step === "checkout" && (
                <>
                  {hasTicketTypes && (
                    <div className={nf27 ? "nf27-step nf27-step--ticket" : undefined} style={{ marginBottom: 24 }}>
                      <h3 className={nf27 ? "nf27-step-title" : undefined} style={{ fontSize: 15, marginTop: 0 }}>Seleccionar entradas</h3>
                      {ticketTypes.map((t) => {
                        const currentQty = selectedTicketTypeId === t.id ? quantity : 0;
                        const soldOut = t.remaining <= 0;
                        const effectiveMax = Math.min(t.maxPerOrder, t.remaining);
                        return (
                          <div
                            key={t.id}
                            className={nf27 ? "nf27-ticket" : undefined}
                            style={{
                              border: "1px solid #e3e1dc",
                              borderRadius: 10,
                              padding: "14px 16px",
                              marginBottom: 10,
                              opacity: soldOut ? 0.5 : 1,
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <div>
                                <div style={{ fontWeight: 600 }}>{t.name}</div>
                                <div style={{ fontSize: 13, color: "#5b5f6b", textTransform: "uppercase" }}>
                                  {soldOut ? "AGOTADO" : t.price > 0 ? `$${t.price.toLocaleString("es-CO")}` : "GRATUITO"}
                                </div>
                              </div>
                              {!soldOut && (
                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                  <StepperButton disabled={currentQty <= 0} onClick={() => setTypeQuantity(t.id, currentQty - 1)}>
                                    −
                                  </StepperButton>
                                  <span style={{ width: 24, textAlign: "center", fontWeight: 600 }}>{currentQty}</span>
                                  <StepperButton
                                    disabled={currentQty >= effectiveMax}
                                    onClick={() => setTypeQuantity(t.id, currentQty <= 0 ? t.minPerOrder : currentQty + 1)}
                                  >
                                    +
                                  </StepperButton>
                                </div>
                              )}
                            </div>
                            {/* Sutil, no un CTA — solo aclara el tope real (cupo restante
                                incluido) para que no toquen "+" esperando más de lo que hay. */}
                            {!soldOut && effectiveMax > 1 && (
                              <p style={{ fontSize: 12, color: "#8a8f9c", margin: "8px 0 0" }}>
                                Puedes seleccionar hasta {effectiveMax} entradas
                                {effectiveMax === 2 ? " (una para ti, una para tu acompañante)" : ""}.
                              </p>
                            )}
                          </div>
                        );
                      })}
                      {requiresTicketPick && (
                        <p style={{ fontSize: 13, color: "#5b5f6b", margin: "4px 0 0" }}>Elige una cantidad para continuar.</p>
                      )}
                      <hr style={{ border: "none", borderTop: "1px solid #e3e1dc", margin: "20px 0" }} />
                    </div>
                  )}

                  <fieldset disabled={requiresTicketPick} style={{ border: "none", padding: 0, margin: 0, opacity: requiresTicketPick ? 0.5 : 1 }}>
                    <RegistrationForm
                      eventSlug={eventSlug}
                      professionOptions={professionOptions}
                      questions={questions}
                      ticketTypeId={selectedType?.id}
                      ticketCount={selectedType ? quantity : undefined}
                      onSubmitPayload={handleSubmitPayload}
                      submitting={submitting}
                      submitLabel={registerButtonLabel}
                      nf27={nf27}
                    />
                  </fieldset>
                  {submitError && <p style={{ color: "#c2185b", fontSize: 13 }}>{submitError}</p>}
                </>
              )}

              {step === "resumen" && signupScreen && signup && (
                <NailFestSignedUp
                  screen={signupScreen}
                  result={signup}
                  brandName={brandName}
                  eventCity={eventCity}
                  whatsapp={whatsappTicketLinkSent && Boolean(submittedPhone)}
                  displayFont={fraunces.className}
                  inAppBrowser={inAppBrowser}
                  nf27={nf27}
                  onClose={closeModal}
                />
              )}

              {step === "resumen" && !(signupScreen && signup) && (
                <div style={{ position: "relative", textAlign: "center", padding: "8px 0 16px", overflow: "hidden" }}>
                  {/* A few brand-colored confetti dots, not a full animation —
                      the celebratory touch the plain "¡Listo!" was missing,
                      kept to the brand's own two colors (teal + peach) per
                      the ask to keep this turquesa, not a rainbow. */}
                  <span aria-hidden="true" style={{ position: "absolute", left: "8%", top: "2%", width: 7, height: 12, background: "var(--accent-secondary)", borderRadius: 2, transform: "rotate(16deg)", opacity: 0.85 }} />
                  <span aria-hidden="true" style={{ position: "absolute", left: "85%", top: 0, width: 6, height: 6, borderRadius: "50%", background: "var(--accent)" }} />
                  <span aria-hidden="true" style={{ position: "absolute", left: "20%", top: "16%", width: 5, height: 5, borderRadius: "50%", background: "var(--accent)" }} />
                  <span aria-hidden="true" style={{ position: "absolute", left: "76%", top: "10%", width: 6, height: 6, borderRadius: "50%", background: "var(--accent-secondary)", opacity: 0.9 }} />
                  <span aria-hidden="true" style={{ position: "absolute", left: "93%", top: "18%", width: 6, height: 10, background: "var(--accent)", borderRadius: 2, transform: "rotate(-20deg)", opacity: 0.8 }} />

                  <p style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--link)", margin: "0 0 10px", position: "relative" }}>
                    {brandName}
                  </p>

                  <div style={{ position: "relative", display: "flex", justifyContent: "center", margin: "0 0 14px" }}>
                    <div
                      style={{
                        width: 122,
                        height: 122,
                        borderRadius: "50%",
                        background: "#fff",
                        border: "2.5px dashed var(--accent)",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        transform: "rotate(-5deg)",
                        boxShadow: "0 12px 26px -12px rgba(0,190,181,0.5)",
                      }}
                    >
                      <span
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: "50%",
                          background: "var(--accent)",
                          color: "var(--accent-ink)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 16,
                          fontWeight: 900,
                          marginBottom: 5,
                        }}
                      >
                        ✓
                      </span>
                      <b className={fraunces.className} style={{ fontSize: 12.5, lineHeight: 1.2, textAlign: "center" }}>
                        YA ESTÁS
                        <br />
                        REGISTRADA
                      </b>
                    </div>
                  </div>

                  <h2 className={fraunces.className} style={{ fontSize: 21, fontWeight: 900, margin: "0 0 10px", position: "relative" }}>
                    ¡Nos vemos en {brandName} {eventCity}!
                  </h2>

                  <p style={{ fontSize: 13.5, color: "#5b5f6b", margin: "0 0 10px", position: "relative" }}>
                    <strong>Tu entrada</strong> ya va camino a tu correo{whatsappTicketLinkSent && submittedPhone ? " y WhatsApp" : ""}:
                  </p>

                  <div style={{ position: "relative", display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
                    {submittedEmail && (
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 7,
                          background: "#e6f9f7",
                          border: "1px solid #b7e8e3",
                          borderRadius: 10,
                          padding: "8px 12px",
                          maxWidth: "100%",
                        }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="var(--accent-ink)" strokeWidth="2" style={{ width: 15, height: 15, flex: "0 0 auto" }}>
                          <rect x="3" y="5" width="18" height="14" rx="2.5" />
                          <path d="M3.5 6.5l8.5 6.5 8.5-6.5" />
                        </svg>
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--accent-ink)", wordBreak: "break-all" }}>{submittedEmail}</span>
                      </div>
                    )}

                    {/* Only shown when sendTicketLinkViaWhatsApp actually
                        attempted a send (automation on + WHATSAPP consent +
                        phone present) — never claims the ticket went to
                        WhatsApp when it didn't. See EventRegistration's own
                        whatsappTicketLinkSent state and /api/register's
                        response field of the same name. */}
                    {whatsappTicketLinkSent && submittedPhone && (
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 7,
                          background: "#e6f9f7",
                          border: "1px solid #b7e8e3",
                          borderRadius: 10,
                          padding: "8px 12px",
                          maxWidth: "100%",
                        }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="var(--accent-ink)" strokeWidth="2" style={{ width: 15, height: 15, flex: "0 0 auto" }}>
                          <path d="M6.5 3h11a3.5 3.5 0 0 1 3.5 3.5v9a3.5 3.5 0 0 1-3.5 3.5H10l-4 3v-3H6.5A3.5 3.5 0 0 1 3 15.5v-9A3.5 3.5 0 0 1 6.5 3Z" />
                          <path d="M7.5 9.5h9M7.5 13h6" />
                        </svg>
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--accent-ink)", wordBreak: "break-all" }}>
                          {formatPhoneDisplay(submittedPhone)}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* The whole card is now ONE link — see inAppBrowser's own
                      comment above for why. Clarity had this as the single
                      most dead-clicked element on the page: the icon, the
                      @handle and the "Síguenos..." text all took real taps
                      that went nowhere, because only the small "Seguir"
                      pill at the end was ever actually clickable. */}
                  <a
                    href={INSTAGRAM_URL}
                    {...(inAppBrowser ? {} : { target: "_blank", rel: "noreferrer" })}
                    style={{
                      position: "relative",
                      marginTop: 18,
                      background: "#fff",
                      border: "1.5px solid var(--accent)",
                      borderRadius: 16,
                      padding: "12px 14px",
                      display: "flex",
                      alignItems: "center",
                      gap: 11,
                      textAlign: "left",
                      textDecoration: "none",
                      color: "inherit",
                    }}
                  >
                    <span
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 11,
                        flex: "0 0 auto",
                        background: "var(--accent)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="var(--accent-ink)" strokeWidth="1.8" style={{ width: 19, height: 19 }}>
                        <rect x="2" y="2" width="20" height="20" rx="6" />
                        <circle cx="12" cy="12" r="4.2" />
                        <circle cx="17.4" cy="6.6" r="1.1" fill="var(--accent-ink)" stroke="none" />
                      </svg>
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 12.5, fontWeight: 800, margin: 0 }}>{INSTAGRAM_HANDLE}</p>
                      <p style={{ fontSize: 11, color: "#5b5f6b", margin: "1px 0 0" }}>Síguenos para más noticias del evento</p>
                    </div>
                    <span
                      style={{
                        flex: "0 0 auto",
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: "var(--accent-ink)",
                        background: "var(--accent)",
                        borderRadius: 999,
                        padding: "7px 13px",
                        whiteSpace: "nowrap",
                      }}
                    >
                      Seguir
                    </span>
                  </a>

                  <button type="button" className="secondary" onClick={closeModal} style={{ maxWidth: 200, margin: "18px auto 0", position: "relative" }}>
                    Cerrar
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Small line icon for the sidebar info card's venue row — same inline-SVG
// style already used above for the resumen step's envelope and Instagram
// icons, not emoji, to match the app's established look there.
function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" style={{ width: 15, height: 15, flex: "0 0 auto" }}>
      <path d="M12 21s7-6.5 7-11.5A7 7 0 0 0 5 9.5C5 14.5 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.4" />
    </svg>
  );
}

function StepperButton({ children, disabled, onClick }: { children: React.ReactNode; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        width: 28,
        height: 28,
        borderRadius: 999,
        border: "1px solid #e3e1dc",
        background: disabled ? "#f6f5f2" : "#fff",
        color: disabled ? "#c8c4bb" : "#1c1310",
        cursor: disabled ? "default" : "pointer",
        fontSize: 16,
        lineHeight: 1,
      }}
    >
      {children}
    </button>
  );
}
