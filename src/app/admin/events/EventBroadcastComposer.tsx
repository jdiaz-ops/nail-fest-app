"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { EventFormat } from "@prisma/client";
import RichTextEditor, { type RichTextEditorHandle } from "@/components/RichTextEditor";
import SenderNameField from "./SenderNameField";

type ScheduleKind = "IMMEDIATE" | "AT_DATETIME" | "BEFORE_EVENT_START" | "AFTER_EVENT_END";

const UNIT_TO_MINUTES: Record<"minutos" | "horas" | "días", number> = { minutos: 1, horas: 60, días: 1440 };

// Everyone, only those already scanned at the door, or only those nobody
// has scanned yet — see lib/broadcastRecipients.ts (EventBroadcastCheckIn).
type CheckIn = "all" | "checkedIn" | "notCheckedIn";

const checkInFrom = (flags?: { onlyCheckedIn?: boolean; onlyNotCheckedIn?: boolean }): CheckIn =>
  flags?.onlyCheckedIn ? "checkedIn" : flags?.onlyNotCheckedIn ? "notCheckedIn" : "all";

type EditingBroadcast = {
  id: string;
  ticketTypeId: string | null;
  subject: string;
  bodyHtml: string;
  attachTicketPdf: boolean;
  designBand: string | null;
  designAsistire: boolean;
  designColega: boolean;
  designInvitado?: boolean;
  designKit?: boolean;
  onlyCheckedIn: boolean;
  onlyNotCheckedIn: boolean;
  scheduleKind: ScheduleKind;
  scheduledAt: string | null; // ISO, or null when scheduleKind isn't AT_DATETIME
  scheduleOffsetMinutes: number | null;
};

// Inverse of `new Date(scheduledAtLocal)` in handleSubmit below — that
// call treats a bare "YYYY-MM-DDTHH:mm" string as the BROWSER's own
// local time (no timezone in the string), so pre-filling from a stored
// UTC instant has to use the browser's local Date getters too, not
// OrgSettings' timezone (a different admin's browser, or a device set
// to a different zone than the org's, would otherwise see the wrong
// time — and re-saving without touching this field would silently
// shift it).
function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Inverse of `offsetValue * UNIT_TO_MINUTES[offsetUnit]` in handleSubmit
// — only the total minutes are persisted, so pre-filling the two-field
// value+unit picker has to pick back the largest whole unit that
// reconstructs it exactly (an admin who set "2 días" shouldn't see "2880
// minutos" when they come back to edit).
function minutesToOffset(totalMinutes: number): { value: number; unit: "minutos" | "horas" | "días" } {
  if (totalMinutes > 0 && totalMinutes % 1440 === 0) return { value: totalMinutes / 1440, unit: "días" };
  if (totalMinutes > 0 && totalMinutes % 60 === 0) return { value: totalMinutes / 60, unit: "horas" };
  return { value: totalMinutes, unit: "minutos" };
}

export default function EventBroadcastComposer({
  eventId,
  eventFormat,
  designOn = false,
  hasGuest = false,
  design = null,
  ticketTypes,
  allBuyers,
  initial,
  editing,
  sender,
}: {
  eventId: string;
  // Who its emails come from (Event.emailSenderName, 2026-11-04): shown and changeable right above the subject — the
  // event's, for all its emails. None: not shown.
  sender?: { name: string; fallback: string; address: string | null };
  // Only VIRTUAL/HYBRID events have a Zoom link to insert — see the
  // "Insertar link de Zoom" button below. Optional so an older/other
  // caller without it just never shows that button (same as before it
  // existed).
  eventFormat?: EventFormat;
  // The event's emails go in Nail Fest's design (Event.broadcastDesign,
  // 2026-10-30): a band to write, and how it looks, as it's written.
  designOn?: boolean;
  // Nail Fest 2027 event with an «Invitado Especial» block on its page: its card can go in the email (lib/nailfest/guest.ts).
  hasGuest?: boolean;
  // Which design: Nail Fest's, or Manicuristas Imparables' (2026-11-04),
  // which adds her kit to the modules and says them its own way.
  design?: "NAIL_FEST" | "IMPARABLES" | null;
  // count = confirmed registrations; checkedIn = how many of them were
  // already scanned at the door (the ones not scanned yet are the rest).
  ticketTypes: { id: string; name: string; count: number; checkedIn: number }[];
  allBuyers: { count: number; checkedIn: number };
  // Set when this composer opened from "Duplicar" on an existing
  // broadcast (see the [id]/broadcasts list's own comment) — pre-fills
  // the form with that broadcast's content so the admin only has to
  // review/tweak it, not retype it. scheduleKind/scheduledAt are
  // deliberately NOT copied — this is always a brand-new send the admin
  // configures fresh (a stale scheduled date from the original wouldn't
  // make sense to inherit silently), same as the plain "new" case.
  initial?: {
    ticketTypeId: string | null;
    subject: string;
    bodyHtml: string;
    attachTicketPdf: boolean;
    designBand?: string | null;
    designAsistire?: boolean;
    designColega?: boolean;
    designInvitado?: boolean;
    designKit?: boolean;
    onlyCheckedIn?: boolean;
    onlyNotCheckedIn?: boolean;
  };
  // Set when this composer opened from "Editar" on an existing QUEUED
  // broadcast (see the list's own "Editar" link, shown only for QUEUED
  // rows). Unlike `initial`, this ALSO pre-fills the existing schedule
  // — a queued send's whole point is that its schedule might need
  // changing, e.g. the event's date moved — and switches submit to a
  // PATCH against that broadcast instead of creating a new one.
  // Mutually exclusive with `initial` — a composer is either plain-new,
  // a duplicate, or an edit, never two of those at once.
  editing?: EditingBroadcast;
}) {
  const router = useRouter();
  const editorRef = useRef<RichTextEditorHandle>(null);
  const [ticketTypeId, setTicketTypeId] = useState(editing?.ticketTypeId ?? initial?.ticketTypeId ?? "");
  const [subject, setSubject] = useState(editing?.subject ?? initial?.subject ?? "");
  const [bodyHtml, setBodyHtml] = useState(editing?.bodyHtml ?? initial?.bodyHtml ?? "");
  const [attachTicketPdf, setAttachTicketPdf] = useState(editing?.attachTicketPdf ?? initial?.attachTicketPdf ?? false);
  const [designBand, setDesignBand] = useState(editing?.designBand ?? initial?.designBand ?? "");
  // Its modules in the design: her «Asistiré» card and «¿Vas con una colega?» (2026-10-30, on by default).
  const [designAsistire, setDesignAsistire] = useState(editing?.designAsistire ?? initial?.designAsistire ?? true);
  const [designColega, setDesignColega] = useState(editing?.designColega ?? initial?.designColega ?? true);
  const [designInvitado, setDesignInvitado] = useState(editing?.designInvitado ?? initial?.designInvitado ?? hasGuest);
  // Manicuristas Imparables' design: her kit, on by default too (2026-11-04).
  const [designKit, setDesignKit] = useState(editing?.designKit ?? initial?.designKit ?? true);
  const imparables = design === "IMPARABLES";
  // «Así se ve»: the email in the design, a moment after each change.
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  useEffect(() => {
    if (!designOn) return;
    const timer = setTimeout(() => {
      fetch(`/api/admin/events/${eventId}/broadcasts/preview`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, bodyHtml, band: designBand, asistire: designAsistire, colega: designColega, invitado: hasGuest && designInvitado, kit: designKit, pdf: attachTicketPdf }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((body) => body?.html && setPreviewHtml(body.html))
        .catch(() => {});
    }, 900);
    return () => clearTimeout(timer);
  }, [designOn, eventId, subject, bodyHtml, designBand, designAsistire, designColega, designInvitado, hasGuest, designKit, attachTicketPdf]);
  const [checkIn, setCheckIn] = useState<CheckIn>(checkInFrom(editing ?? initial));
  const [scheduleKind, setScheduleKind] = useState<ScheduleKind>(editing?.scheduleKind ?? "IMMEDIATE");
  const [scheduledAtLocal, setScheduledAtLocal] = useState(
    editing?.scheduledAt ? toLocalInputValue(new Date(editing.scheduledAt)) : ""
  );
  const initialOffset = editing?.scheduleOffsetMinutes != null ? minutesToOffset(editing.scheduleOffsetMinutes) : null;
  const [offsetValue, setOffsetValue] = useState(initialOffset?.value ?? 2);
  const [offsetUnit, setOffsetUnit] = useState<"minutos" | "horas" | "días">(initialOffset?.unit ?? "horas");
  const [testTo, setTestTo] = useState("");
  const [testSending, setTestSending] = useState(false);
  const [testMessage, setTestMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audience = ticketTypeId ? ticketTypes.find((t) => t.id === ticketTypeId) ?? { count: 0, checkedIn: 0 } : allBuyers;
  const notCheckedInCount = Math.max(0, audience.count - audience.checkedIn);
  const recipientCount = checkIn === "checkedIn" ? audience.checkedIn : checkIn === "notCheckedIn" ? notCheckedInCount : audience.count;

  // «Enviar prueba» says what's missing or what went wrong — it used to do nothing without a subject (the team,
  // 2026-11-04: «le doy clic a enviar prueba y nada»).
  async function handleSendTest() {
    const to = testTo.split(",").map((s) => s.trim()).filter(Boolean);
    const missing = [!subject.trim() && "el asunto", !bodyHtml.trim() && "el mensaje"].filter(Boolean);
    if (!to.length) {
      setTestMessage({ ok: false, text: "Escribe el correo al que te enviamos la prueba." });
      return;
    }
    if (missing.length) {
      setTestMessage({ ok: false, text: `Para enviar la prueba, escribe ${missing.join(" y ")}.` });
      return;
    }
    setTestSending(true);
    setTestMessage(null);
    try {
      const res = await fetch(`/api/admin/events/${eventId}/broadcasts/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, bodyHtml, band: designBand, asistire: designAsistire, colega: designColega, invitado: hasGuest && designInvitado, kit: designKit, attachTicketPdf, to }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) setTestMessage({ ok: true, text: `Correo de prueba enviado a ${to.join(", ")}.` });
      else if (res.status === 400) setTestMessage({ ok: false, text: "Revisa los correos: alguno no es válido (hasta 10, separados por coma)." });
      else setTestMessage({ ok: false, text: `No se pudo enviar la prueba${body.error ? `: ${body.error}` : "."}` });
    } catch {
      setTestMessage({ ok: false, text: "No se pudo enviar la prueba: revisa tu conexión e intenta de nuevo." });
    } finally {
      setTestSending(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!subject.trim() || !bodyHtml.trim()) {
      setError("Falta el asunto o el mensaje.");
      return;
    }
    setSending(true);
    const payload: Record<string, unknown> = {
      ticketTypeId: ticketTypeId || null,
      subject,
      bodyHtml,
      attachTicketPdf,
      designBand: designBand.trim() || null,
      designAsistire,
      designColega,
      designInvitado: hasGuest && designInvitado,
      designKit,
      onlyCheckedIn: checkIn === "checkedIn",
      onlyNotCheckedIn: checkIn === "notCheckedIn",
      scheduleKind,
    };
    if (scheduleKind === "AT_DATETIME") {
      if (!scheduledAtLocal) {
        setError("Elige una fecha y hora.");
        setSending(false);
        return;
      }
      payload.scheduledAt = new Date(scheduledAtLocal).toISOString();
    }
    if (scheduleKind === "BEFORE_EVENT_START" || scheduleKind === "AFTER_EVENT_END") {
      payload.scheduleOffsetMinutes = offsetValue * UNIT_TO_MINUTES[offsetUnit];
    }

    const url = editing ? `/api/admin/events/${eventId}/broadcasts/${editing.id}` : `/api/admin/events/${eventId}/broadcasts`;
    const res = await fetch(url, {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    setSending(false);
    if (res.ok) {
      router.push(`/admin/events/${eventId}/broadcasts`);
      router.refresh();
    } else {
      setError(body.message || (editing ? "No se pudo guardar el correo — revisa los datos." : "No se pudo crear el broadcast — revisa los datos."));
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 700 }}>
      <div className="field">
        <label>Destinatarios</label>
        <select value={ticketTypeId} onChange={(e) => setTicketTypeId(e.target.value)}>
          <option value="">Todos los que compraron entrada ({allBuyers.count})</option>
          {ticketTypes.map((t) => (
            <option key={t.id} value={t.id}>
              Solo {t.name} ({t.count})
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="eb-check-in">Check-in</label>
        <select id="eb-check-in" value={checkIn} onChange={(e) => setCheckIn(e.target.value as CheckIn)}>
          <option value="all">Todos, hayan hecho check-in o no ({audience.count})</option>
          <option value="notCheckedIn">Solo quienes aún no han hecho check-in ({notCheckedInCount})</option>
          <option value="checkedIn">Solo quienes ya hicieron check-in ({audience.checkedIn})</option>
        </select>
        <p style={{ fontSize: 12, color: "#5b5f6b", margin: "4px 0 0" }}>
          Se enviará a {recipientCount} {recipientCount === 1 ? "persona" : "personas"} (a hoy) — es correo
          operativo del evento (mismo canal que la entrada), no requiere consentimiento de marketing.
          {checkIn !== "all" &&
            " El check-in se revisa en el momento del envío: un correo programado solo le llega a quien siga en ese grupo cuando salga."}
        </p>
      </div>

      {sender && <SenderNameField eventId={eventId} {...sender} />}

      <div className="field">
        <label>Asunto</label>
        <input value={subject} onChange={(e) => setSubject(e.target.value)} required />
      </div>

      {designOn && (
        <div className="field">
          <label htmlFor="eb-band">Franja (opcional)</label>
          <input id="eb-band" value={designBand} maxLength={60} onChange={(e) => setDesignBand(e.target.value)} placeholder="Falta 1 semana" />
          <p style={{ fontSize: 12, color: "#5b5f6b", margin: "4px 0 0" }}>
            {imparables
              ? "La franja dorada bajo la portada del diseño Imparables, en mayúsculas. Vacía, no sale."
              : "La franja turquesa bajo el encabezado del diseño Nail Fest, tal como la escribas. Vacía, no sale."}
          </p>
        </div>
      )}

      {designOn && (
        <div className="field">
          <label>Módulos después del mensaje</label>
          {hasGuest && (
            <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6, fontWeight: 400, color: "var(--ink)" }}>
              <input type="checkbox" checked={designInvitado} onChange={(e) => setDesignInvitado(e.target.checked)} style={{ width: "auto", margin: 0, flex: "none" }} />
              <span>«Invitado especial» — su foto y nombre, tomados de la página del evento</span>
            </label>
          )}
          <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6, fontWeight: 400, color: "var(--ink)" }}>
            <input type="checkbox" checked={designAsistire} onChange={(e) => setDesignAsistire(e.target.checked)} style={{ width: "auto", margin: 0, flex: "none" }} />
            <span>«¡Cuéntale a todos que vas!» — su imagen «Asistiré»</span>
          </label>
          {imparables && (
            <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6, fontWeight: 400, color: "var(--ink)" }}>
              <input type="checkbox" checked={designKit} onChange={(e) => setDesignKit(e.target.checked)} style={{ width: "auto", margin: 0, flex: "none" }} />
              <span>«Tu kit Imparable» — fondos de pantalla y su foto de perfil</span>
            </label>
          )}
          <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6, fontWeight: 400, color: "var(--ink)" }}>
            <input type="checkbox" checked={designColega} onChange={(e) => setDesignColega(e.target.checked)} style={{ width: "auto", margin: 0, flex: "none" }} />
            <span>{imparables ? "«¿Conoces a una colega que lo necesita?» — compartir por WhatsApp" : "«¿Vas con una colega?» — compartir por WhatsApp"}</span>
          </label>
        </div>
      )}

      <div className="field">
        <label>Mensaje</label>
        {eventFormat && eventFormat !== "IN_PERSON" && (
          <div style={{ marginBottom: 6 }}>
            <button
              type="button"
              onClick={() => editorRef.current?.insertAtCursor("{{ZOOM_LINK}} ")}
              style={{ fontSize: 12, padding: "4px 10px", borderRadius: 999, border: "1px solid #e3e1dc", background: "#fff", cursor: "pointer" }}
            >
              + Insertar link personal de Zoom
            </button>
            <p style={{ fontSize: 11, color: "#8a8478", margin: "4px 0 0" }}>
              Cada destinatario recibe SU propio link — pero úsalo solo en un correo que envíes cerca del evento (el
              mismo día, o programado "antes de que empiece"): mandarlo con mucha anticipación es justo lo que el
              recordatorio automático por WhatsApp evita.
            </p>
          </div>
        )}
        <div style={{ marginBottom: 6 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => editorRef.current?.insertAtCursor("{{LINK_RESENA}} ")}
              style={{ fontSize: 12, padding: "4px 10px", borderRadius: 999, border: "1px solid #e3e1dc", background: "#fff", cursor: "pointer" }}
            >
              + Insertar enlace de reseña
            </button>
            {!imparables && (
              <button
                type="button"
                onClick={() => editorRef.current?.insertAtCursor("{{BOLETA}}")}
                style={{ fontSize: 12, padding: "4px 10px", borderRadius: 999, border: "1px solid #e3e1dc", background: "#fff", cursor: "pointer" }}
              >
                + Insertar boleta
              </button>
            )}
            {!imparables && (
              <button
                type="button"
                onClick={() => editorRef.current?.insertAtCursor("{{CUANDO_Y_DONDE}}")}
                style={{ fontSize: 12, padding: "4px 10px", borderRadius: 999, border: "1px solid #e3e1dc", background: "#fff", cursor: "pointer" }}
              >
                + Insertar cuándo y dónde
              </button>
            )}
          </div>
          <p style={{ fontSize: 11, color: "#8a8478", margin: "4px 0 0" }}>
            {imparables
              ? "Cada destinataria recibe su propio enlace para calificar el congreso: se abre al terminar, para toda compradora con su pago confirmado."
              : "Cada destinataria recibe su propio enlace para calificar el evento (solo abre para quien fue escaneada en puerta). Combínalo con «Solo quienes ya hicieron check-in»."}
          </p>
          {!imparables && (
            <p style={{ fontSize: 11, color: "#8a8478", margin: "2px 0 0" }}>
              {"{{BOLETA}}"}: en ese lugar, cada persona ve su boleta con su código QR, y la de su acompañante si tiene. Ponla en una línea sola.
              <br />
              {"{{CUANDO_Y_DONDE}}"}: en ese lugar salen los días del evento con sus horarios y la sede, tal como están en el evento (si cambian allá, cambian aquí). Ponla en una línea sola; funciona con el diseño Nail Fest encendido.
            </p>
          )}
        </div>
        <RichTextEditor ref={editorRef} value={bodyHtml} onChange={setBodyHtml} />
      </div>

      {designOn && (
        <div className="field">
          <label>Así se ve, con el diseño {imparables ? "Imparables" : "Nail Fest"}</label>
          <p style={{ fontSize: 12, color: "#5b5f6b", margin: "0 0 6px" }}>
            {imparables
              ? "Se actualiza mientras escribes. Los títulos van con la letra del congreso, las líneas que empiezan con emoji quedan alineadas, las cortas que terminan en «:» como subtítulos, los ⚠️ en un recuadro y un enlace solo en su línea, como botón dorado."
              : "Se actualiza mientras escribes. Las líneas que empiezan con emoji quedan alineadas, las cortas que terminan en «:» como subtítulos, los ⚠️ en un recuadro, y lo que va después de una línea horizontal, en su propia tarjeta."}
          </p>
          {previewHtml ? (
            <iframe
              title="Así se ve el correo"
              srcDoc={previewHtml}
              sandbox=""
              style={{ display: "block", width: "100%", height: 900, border: "1px solid #e3e1dc", borderRadius: 12, background: "#efede8" }}
            />
          ) : (
            <p style={{ fontSize: 13, color: "#8a8478" }}>Armando la vista previa…</p>
          )}
        </div>
      )}

      <div className="field">
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input type="checkbox" checked={attachTicketPdf} onChange={(e) => setAttachTicketPdf(e.target.checked)} style={{ width: "auto", margin: 0, flex: "none" }} />
          <span>Adjuntar la entrada en PDF</span>
        </label>
        <p style={{ fontSize: 12, color: "#5b5f6b", margin: "4px 0 0" }}>
          Cada destinatario recibe su propia entrada (con su código QR real), no un ejemplo genérico.
        </p>
        <a
          href="/api/admin/preview-ticket-pdf"
          target="_blank"
          rel="noreferrer"
          style={{ display: "inline-block", fontSize: 13, marginTop: 6 }}
        >
          Ver ejemplo del PDF ↗
        </a>
      </div>

      <div className="field">
        <label>Enviar correo de prueba (separa varios con coma)</label>
        <div style={{ display: "flex", gap: 8 }}>
          <input value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="tucorreo@ejemplo.com" style={{ flex: 1 }} />
          <button type="button" className="secondary" disabled={testSending} onClick={handleSendTest} style={{ padding: "8px 14px", whiteSpace: "nowrap" }}>
            {testSending ? "Enviando…" : "Enviar prueba"}
          </button>
        </div>
        {testMessage && (
          <p role="status" style={{ fontSize: 13, fontWeight: 600, color: testMessage.ok ? "#1f7a4d" : "#c2185b", margin: "6px 0 0" }}>
            {testMessage.text}
          </p>
        )}
      </div>

      <div className="field">
        <label>Enviar</label>
        <select value={scheduleKind} onChange={(e) => setScheduleKind(e.target.value as ScheduleKind)}>
          <option value="IMMEDIATE">Inmediatamente</option>
          <option value="AT_DATETIME">A una fecha y hora programada</option>
          <option value="BEFORE_EVENT_START">A un intervalo antes de que empiece el evento</option>
          <option value="AFTER_EVENT_END">A un intervalo después de que termine el evento</option>
        </select>
      </div>

      {scheduleKind === "AT_DATETIME" && (
        <div className="field">
          <label>Fecha y hora</label>
          <input type="datetime-local" value={scheduledAtLocal} onChange={(e) => setScheduledAtLocal(e.target.value)} required />
        </div>
      )}

      {(scheduleKind === "BEFORE_EVENT_START" || scheduleKind === "AFTER_EVENT_END") && (
        <div className="field">
          <label>{scheduleKind === "BEFORE_EVENT_START" ? "Cuánto antes" : "Cuánto después"}</label>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              type="number"
              min={1}
              value={offsetValue}
              onChange={(e) => setOffsetValue(Math.max(1, Number(e.target.value) || 1))}
              style={{ width: 100 }}
            />
            <select value={offsetUnit} onChange={(e) => setOffsetUnit(e.target.value as typeof offsetUnit)}>
              <option value="minutos">minutos</option>
              <option value="horas">horas</option>
              <option value="días">días</option>
            </select>
          </div>
        </div>
      )}

      {error && <p style={{ color: "#a3212b", fontSize: 13 }}>{error}</p>}

      <button className="primary" type="submit" disabled={sending} style={{ padding: "10px 24px", marginTop: 8 }}>
        {sending
          ? editing
            ? "Guardando…"
            : "Enviando…"
          : scheduleKind === "IMMEDIATE"
            ? "Enviar ahora"
            : editing
              ? "Guardar cambios"
              : "Programar envío"}
      </button>
    </form>
  );
}
