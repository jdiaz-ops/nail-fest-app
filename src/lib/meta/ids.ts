// The numbers Meta gives a WhatsApp Business account, a phone number, an ad account or a pixel: digits only. Spaces
// are forgiven, and an ad account's «act_». On 2026-12-05, while the team saved a new token, the browser filled the
// WhatsApp Business Account ID field with «Nailfest» — a name, not an ID — and it was saved: the app then asked Meta
// about «Nailfest». The two connection screens (and their routes) now refuse anything that isn't a number.
export function metaId(raw: unknown, opts: { stripAct?: boolean } = {}): string | null {
  if (typeof raw !== "string") return null;
  let id = raw.replace(/\s+/g, "");
  if (opts.stripAct) id = id.replace(/^act_/i, "");
  return /^\d{5,25}$/.test(id) ? id : null;
}

// What the screens say under a field that isn't a number.
export const NOT_A_META_ID = "Son solo números: cópialo de Meta. Si ves un nombre, lo llenó el navegador; bórralo.";
