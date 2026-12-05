"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// What's on file, shown in the fields so a save changes only what the team edits — the token stays empty: left
// that way, the stored one is kept (see the route).
export type MetaConnectionCurrent = { adAccountId: string; pixelId: string } | null;

const FIELD_ERROR = { color: "#c2185b", fontSize: 12, margin: "4px 0 0" } as const;

// The browser's autofill is kept out (autoComplete) — see lib/meta/ids.ts.
export default function MetaConnectionForm({ current }: { current: MetaConnectionCurrent }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("saving");
    setErrorMessage(null);
    setFieldErrors({});

    // Captured before the first await — e.currentTarget goes null once the
    // synchronous part of the handler finishes, so using it after the
    // fetch resolves throws instead of resetting the form.
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const res = await fetch("/api/admin/meta-connection", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemUserToken: String(form.get("systemUserToken") ?? ""),
        adAccountId: String(form.get("adAccountId") ?? ""),
        pixelId: String(form.get("pixelId") ?? ""),
      }),
    });

    if (res.ok) {
      setStatus("done");
      const tokenInput = formEl.elements.namedItem("systemUserToken");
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
        <label htmlFor="systemUserToken">System User Access Token</label>
        <input
          id="systemUserToken"
          name="systemUserToken"
          type="password"
          required={!current}
          autoComplete="new-password"
          placeholder={current ? "Déjalo vacío para seguir con el token guardado" : undefined}
        />
        {fieldErrors.systemUserToken && <p style={FIELD_ERROR}>{fieldErrors.systemUserToken}</p>}
      </div>
      {/* Paired side by side — both are short IDs, same reasoning as our
          previous ticketing platform's own Date format / Time format row. The token above stays
          full-width alone: it's long and sensitive, pairing it with
          anything would just make both columns look cramped. */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div className="field">
          <label htmlFor="adAccountId">Ad Account ID</label>
          <input
            id="adAccountId"
            name="adAccountId"
            placeholder="act_1234567890 o solo 1234567890"
            required
            defaultValue={current?.adAccountId}
            autoComplete="off"
            spellCheck={false}
          />
          {fieldErrors.adAccountId && <p style={FIELD_ERROR}>{fieldErrors.adAccountId}</p>}
        </div>
        <div className="field">
          <label htmlFor="pixelId">Pixel ID</label>
          <input id="pixelId" name="pixelId" required defaultValue={current?.pixelId} autoComplete="off" inputMode="numeric" spellCheck={false} />
          {fieldErrors.pixelId && <p style={FIELD_ERROR}>{fieldErrors.pixelId}</p>}
        </div>
      </div>

      <button className="primary" type="submit" disabled={status === "saving"}>
        {status === "saving" ? "Guardando..." : "Guardar conexión"}
      </button>

      {status === "done" && (
        <p style={{ color: "#2e7a57", marginTop: 12 }}>
          Guardado. El token queda cifrado en la base de datos — esta pantalla no lo vuelve a mostrar.
        </p>
      )}
      {status === "error" && errorMessage && (
        <p style={{ color: "#c2185b", marginTop: 12 }}>{errorMessage}</p>
      )}
    </form>
  );
}
