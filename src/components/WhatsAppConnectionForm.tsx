"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// What's on file, shown in the fields so a save changes only what the team edits — the token stays empty: left
// that way, the stored one is kept (see the route).
export type WhatsAppConnectionCurrent = {
  wabaId: string;
  phoneNumberId: string;
  displayPhoneNumber: string | null;
  webhookVerifyToken: string;
} | null;

const FIELD_ERROR = { color: "#c2185b", fontSize: 12, margin: "4px 0 0" } as const;

// Same shape/pattern as MetaConnectionForm.tsx. The browser's autofill is kept out (autoComplete): on 2026-12-05 it
// put «Nailfest» in the WABA ID field — see lib/meta/ids.ts.
export default function WhatsAppConnectionForm({ webhookUrl, current }: { webhookUrl: string; current: WhatsAppConnectionCurrent }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [subscribeWarning, setSubscribeWarning] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("saving");
    setErrorMessage(null);
    setFieldErrors({});
    setSubscribeWarning(null);

    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const res = await fetch("/api/admin/whatsapp/connection", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accessToken: String(form.get("accessToken") ?? ""),
        wabaId: String(form.get("wabaId") ?? ""),
        phoneNumberId: String(form.get("phoneNumberId") ?? ""),
        displayPhoneNumber: String(form.get("displayPhoneNumber") ?? ""),
        webhookVerifyToken: String(form.get("webhookVerifyToken") ?? ""),
      }),
    });

    if (res.ok) {
      const body = await res.json().catch(() => ({}));
      setStatus("done");
      setSubscribeWarning(
        body?.subscribed ? null : `Guardado, pero no se pudo suscribir esta app al WABA automáticamente${body?.subscribeError ? ` (${body.subscribeError})` : ""} — usa el botón de reintentar abajo.`
      );
      const tokenInput = formEl.elements.namedItem("accessToken");
      if (tokenInput instanceof HTMLInputElement) tokenInput.value = "";
      router.refresh();
    } else {
      const body = await res.json().catch(() => ({}));
      setStatus("error");
      setFieldErrors(body?.fields ?? {});
      setErrorMessage(body?.fields ? "Revisa los campos marcados en rojo." : "Algo salió mal guardando la conexión.");
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 700 }}>
      <div className="field">
        <label htmlFor="accessToken">Token de acceso (System User, permanente)</label>
        <input
          id="accessToken"
          name="accessToken"
          type="password"
          required={!current}
          autoComplete="new-password"
          placeholder={current ? "Déjalo vacío para seguir con el token guardado" : undefined}
        />
        {fieldErrors.accessToken && <p style={FIELD_ERROR}>{fieldErrors.accessToken}</p>}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div className="field">
          <label htmlFor="wabaId">WhatsApp Business Account ID</label>
          <input id="wabaId" name="wabaId" required defaultValue={current?.wabaId} autoComplete="off" inputMode="numeric" spellCheck={false} />
          {fieldErrors.wabaId && <p style={FIELD_ERROR}>{fieldErrors.wabaId}</p>}
        </div>
        <div className="field">
          <label htmlFor="phoneNumberId">Phone number ID</label>
          <input id="phoneNumberId" name="phoneNumberId" required defaultValue={current?.phoneNumberId} autoComplete="off" inputMode="numeric" spellCheck={false} />
          {fieldErrors.phoneNumberId && <p style={FIELD_ERROR}>{fieldErrors.phoneNumberId}</p>}
        </div>
      </div>
      {/* Not just for this screen: the pages and the emails take their «escríbenos por WhatsApp» link from it
          (lib/nailfest/confirmation.ts, eventEmailFrame.ts, the Imparables pages…). On 2026-12-05 it was left empty
          — the old label said «solo para mostrar aquí, opcional» — and those links went away. */}
      <div className="field">
        <label htmlFor="displayPhoneNumber">Número de WhatsApp</label>
        <input id="displayPhoneNumber" name="displayPhoneNumber" placeholder="+57 3xx xxx xxxx" defaultValue={current?.displayPhoneNumber ?? undefined} autoComplete="off" />
        <p style={{ fontSize: 12, color: "#5b5f6b", margin: "4px 0 0" }}>
          Sale en los botones de WhatsApp de las páginas y de los correos. Si queda vacío, esos botones no aparecen.
        </p>
      </div>
      <div className="field">
        <label htmlFor="webhookVerifyToken">Verify token del webhook</label>
        <input
          id="webhookVerifyToken"
          name="webhookVerifyToken"
          required
          placeholder="Invéntate una clave larga"
          defaultValue={current?.webhookVerifyToken}
          autoComplete="off"
          spellCheck={false}
        />
        {fieldErrors.webhookVerifyToken && <p style={FIELD_ERROR}>{fieldErrors.webhookVerifyToken}</p>}
        <p style={{ fontSize: 12, color: "#5b5f6b", margin: "4px 0 0" }}>
          Pega este mismo valor en Meta App Dashboard → WhatsApp → Configuration → Webhook, junto con esta URL:{" "}
          <code style={{ background: "#f6f5f2", padding: "2px 6px", borderRadius: 4 }}>{webhookUrl}</code>
        </p>
      </div>

      <button className="primary" type="submit" disabled={status === "saving"}>
        {status === "saving" ? "Guardando..." : "Guardar conexión"}
      </button>

      {status === "done" && (
        <p style={{ color: "#2e7a57", marginTop: 12 }}>
          Guardado. El token queda cifrado en la base de datos — esta pantalla no lo vuelve a mostrar.
        </p>
      )}
      {subscribeWarning && <p style={{ color: "#b8791a", marginTop: 4, fontSize: 13 }}>{subscribeWarning}</p>}
      {status === "error" && errorMessage && <p style={{ color: "#c2185b", marginTop: 12 }}>{errorMessage}</p>}
    </form>
  );
}
