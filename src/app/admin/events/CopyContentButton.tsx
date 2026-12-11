"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// «Copiar todo desde otro evento» — overwrites THIS event's design and content with another event's (lib/events.ts's
// copyEventContent). Keeps this event's name, URL, status, dates, capacity, tickets and registrations. Downloads a backup first.
export default function CopyContentButton({ eventId, eventName, others }: { eventId: string; eventName: string; others: { id: string; name: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [sourceId, setSourceId] = useState("");
  const [busy, setBusy] = useState(false);

  async function run() {
    const src = others.find((o) => o.id === sourceId);
    if (!src) return;
    if (!confirm(`Esto SOBRESCRIBE el diseño y el contenido de «${eventName}» con los de «${src.name}»: textos, bloques de la landing, imágenes, galería, botones, cierre y correos.\n\nSe conservan el nombre, la URL, el estado, las fechas, los cupos, las entradas y las inscripciones. Se descarga un respaldo de lo que había.\n\n¿Continuar?`)) return;
    setBusy(true);
    const res = await fetch(`/api/admin/events/${eventId}/copy-content`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sourceId }) });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok || !body.backup) {
      alert("No se pudo copiar. No se cambió nada.");
      return;
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(body.backup, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `respaldo-${body.backup.slug}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setOpen(false);
    router.refresh();
    alert("Listo: el evento ya tiene el diseño y el contenido copiados. Se descargó un respaldo de lo anterior.");
  }

  const btn = { display: "block", width: "100%", textAlign: "left" as const, padding: "8px 12px", borderRadius: 8, fontSize: 14, border: "none", background: "transparent", color: "#1c1310", cursor: "pointer" };
  if (!open) return <button type="button" style={btn} onClick={() => setOpen(true)}>Copiar todo desde otro evento</button>;
  return (
    <div style={{ padding: "8px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
      <select value={sourceId} onChange={(e) => setSourceId(e.target.value)} style={{ fontSize: 14, padding: 6 }}>
        <option value="">Elige el evento de origen…</option>
        {others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
      <button type="button" style={{ ...btn, background: "#f3d946", textAlign: "center", fontWeight: 600, opacity: !sourceId || busy ? 0.5 : 1 }} disabled={!sourceId || busy} onClick={run}>
        {busy ? "Copiando…" : "Copiar aquí"}
      </button>
    </div>
  );
}
