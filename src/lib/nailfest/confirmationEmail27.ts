import type { NailFestConfirmation, NailFestTicket } from "./confirmationEmail";

// Nail Fest 2027's confirmation email (2026-12-12, approved mockups: the big-QR ticket with the first variation's body and
// the header as the event's page writes it). Tables and inline styles like the other one; the header's words are one
// picture (header27.ts), the fichas strip, the tiles and the wave are pictures in /public/nailfest2027.

/** The color around the email in the inbox (Nail Fest 2027): the very light yellow; change it here for both its emails. */
export const MAIL_BG_27 = "#fff4c9";
const PL = "#5c3c5c";
const PINK = "#df6490";
const YELLOW = "#f3d946";
const TURQ = "#7adde2";
const FONT = "Amaranth, 'Trebuchet MS', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const FONTS = `<link href="https://fonts.googleapis.com/css2?family=Amaranth:wght@400;700&amp;display=swap" rel="stylesheet">`;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f = (size: number, weight = 400, color = PL, extra = "") => `font-family:${FONT};font-size:${size}px;font-weight:${weight};color:${color};${extra}`;
const tbl = (inner: string, style = "") => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;${style}">${inner}</table>`;
// Gmail and Apple Mail link a place or an address on their own (blue, underlined). Text inside an anchor of ours isn't linked
// again, so the place goes in one with no destination, the ink's own color and no underline.
const plain = (text: string) => `<a style="color:${PL} !important;text-decoration:none !important;cursor:default;pointer-events:none;">${esc(text)}</a>`;
const pill = (href: string, label: string, bg = YELLOW) =>
  `<a href="${esc(href)}" style="display:inline-block;padding:13px 22px;border-radius:999px;background:${bg};color:${PL};border:3px solid ${PL};box-shadow:0 4px 0 ${PL};text-decoration:none;white-space:nowrap;${f(16, 700)}">${label}</a>`;

function dayRow(label: string, hours: string, tint: string): string {
  const m = /^(\S+)\s+(\d{1,2})\b/.exec(label.trim());
  const dow = (m?.[1] ?? label).slice(0, 3).toUpperCase();
  const num = m?.[2] ?? "";
  return `<tr><td style="padding:0 0 10px;">${tbl(
    `<tr><td width="82" valign="middle" style="width:82px;padding:12px 0 12px 16px;">
<table role="presentation" width="54" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;width:54px;background:${YELLOW};border:3px solid ${PL};border-radius:15px;box-shadow:3px 3px 0 ${PL};"><tr><td align="center" style="padding:6px 0 5px;${f(22, 700, PL, "line-height:1;")}">${esc(num)}<div style="${f(10, 700, PL, "letter-spacing:0.06em;line-height:1.3;")}">${esc(dow)}</div></td></tr></table>
</td><td valign="middle" style="padding:12px 16px 12px 6px;"><div style="${f(19, 700, PL, "line-height:1.2;")}">${esc(label)}</div><div style="${f(15, 400, PL, "line-height:1.3;")}">${esc(hours)}</div></td></tr>`,
    `background:${tint};border:3px solid ${PL};border-radius:18px;`
  )}</td></tr>`;
}

export function ticketCube(t: NailFestTicket, pdfUrl: string | null): string {
  return tbl(
    `<tr><td align="center" style="padding:22px 20px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;background:#ffffff;border:3px solid ${PL};border-radius:16px;"><tr><td style="padding:10px;line-height:0;"><img src="${esc(t.qrImageUrl)}" width="180" height="180" alt="Código QR de tu entrada" style="display:block;width:180px;height:180px;border:0;"></td></tr></table>
<div style="margin-top:14px;${f(12, 700, PINK, "letter-spacing:0.16em;")}">TU ENTRADA</div>
<div style="${f(26, 700, PL, "line-height:1.15;")}">${esc(t.holder)} · ${esc(t.label)}</div>
<div style="margin:4px 0 ${pdfUrl ? 16 : 0}px;${f(14, 400, PL, "letter-spacing:0.06em;")}">CÓDIGO ${esc(t.code)}</div>
${pdfUrl ? pill(pdfUrl, "&#11015; Descargar mi entrada (PDF)") : ""}
</td></tr>`,
    `background:#fbf1fa;border:3px solid ${PL};border-radius:22px;box-shadow:5px 5px 0 ${PL};`
  );
}

export function nailFestConfirmationEmail27(c: NailFestConfirmation): { html: string; text: string } {
  const n = c.nf27!;
  const hello = c.firstName ? `¡Te esperamos, ${c.firstName}!` : "¡Te esperamos!";
  const manyDays = c.days.length > 1;
  const intro = `Ya tienes tu entrada para <b>${esc(c.eventName)}</b>. Muestra ${c.tickets.length > 1 ? "estos códigos" : "este código"} en la entrada${
    manyDays ? ": sirve todos los días, y puedes entrar y salir las veces que quieras" : ", y puedes entrar y salir las veces que quieras"
  }.`;
  const preheader = `Tu entrada para ${c.eventName}: ${c.dates.charAt(0).toLowerCase()}${c.dates.slice(1)}.`;
  const tints = ["#dff6f7", "#fbf1fa", "#fff4c9"];
  const days = c.days.map(([d, h], i) => dayRow(d, h, tints[i % tints.length]!)).join("");
  const hasVenue = Boolean(c.venue.name || c.venue.address);
  const venue = hasVenue
    ? `<tr><td>${tbl(
        `<tr><td width="62" valign="middle" style="width:62px;padding:14px 0 14px 16px;"><table role="presentation" width="46" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;width:46px;background:${TURQ};border:3px solid ${PL};border-radius:23px;"><tr><td align="center" style="padding:9px 0;font-size:18px;line-height:1;">&#128205;</td></tr></table></td><td valign="middle" style="padding:14px 16px 14px 8px;"><div style="${f(18, 700, PL, "line-height:1.25;")}">${plain(c.venue.name ?? c.venue.address ?? "")}</div>${
          c.venue.name && c.venue.address ? `<div style="${f(15, 400, PL, "line-height:1.3;")}">${plain(c.venue.address)}</div>` : ""
        }</td></tr>`,
        `background:#ffffff;border:3px solid ${PL};border-radius:18px;`
      )}</td></tr>`
    : "";

  const card = (bg: string, title: string, body: string, extra: string) =>
    `<tr><td class="px" style="padding:26px 30px 0;">${tbl(
      `<tr><td align="center" style="padding:22px 20px;"><div style="${f(24, 700, PL, "line-height:1.2;")}">${title}</div><div style="margin:8px auto 14px;max-width:420px;${f(15.5, 400, PL, "line-height:1.5;")}">${body}</div>${extra}</td></tr>`,
      `background:${bg};border:3px solid ${PL};border-radius:22px;`
    )}</td></tr>`;

  const asistire = c.asistire
    ? card(
        "#fbf1fa",
        "¡Cuéntale a todos que vas!",
        "Sube una foto tuya y te armamos tu imagen «Asistiré» para historias y publicaciones.",
        `<a href="${esc(c.asistire.url)}" style="display:block;text-decoration:none;"><img src="${esc(c.asistire.image)}" width="100" alt="Tu imagen «Asistiré»" style="display:block;margin:0 auto 14px;width:100px;height:auto;border:3px solid ${PL};border-radius:14px;"></a>${pill(c.asistire.url, "Crear mi imagen")}`
      )
    : "";
  const colega = card("#fff4c9", "¿Vas con una colega?", "La entrada es gratis: compártele el enlace para que se inscriba y tenga la suya.", pill(c.share.url, "Compartir por WhatsApp", "#ffffff"));

  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${esc(hello)}</title>
${FONTS}
<style>
body{margin:0;padding:0;background:${MAIL_BG_27};-webkit-text-size-adjust:100%;}
a{color:inherit;}
a[x-apple-data-detectors]{color:inherit !important;text-decoration:none !important;font-size:inherit !important;font-family:inherit !important;font-weight:inherit !important;line-height:inherit !important;}
@media (max-width:620px){.px{padding-left:18px!important;padding-right:18px!important;}}
</style>
</head>
<body style="margin:0;padding:0;background:${MAIL_BG_27};">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${MAIL_BG_27};">${esc(preheader)}${"&#847;&zwnj;&nbsp;".repeat(60)}</div>
${tbl(
  `<tr><td align="center" style="padding:16px 6px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border:3px solid ${PL};border-radius:26px;overflow:hidden;border-collapse:separate;">
<tr><td style="line-height:0;font-size:0;border-bottom:3px solid ${PL};"><img src="${esc(n.assets.strip)}" width="594" alt="" style="display:block;width:100%;max-width:594px;height:auto;border:0;"></td></tr>
<tr><td class="px" style="padding:26px 34px 22px;background:#ffffff;">${
    n.header
      ? `<img src="${esc(n.header.url)}" width="${n.header.width}" height="${n.header.height}" alt="${esc(c.heading.name)} · ${esc(c.heading.days)} ${esc(c.heading.month)} · ${esc(c.heading.detail)}" style="display:block;width:${n.header.width}px;max-width:100%;height:auto;border:0;${f(30, 700)}">`
      : `<div style="${f(40, 700)}">${esc(c.heading.name)}</div><div style="${f(54, 700, PINK, "line-height:1;")}">${esc(c.heading.days)} <span style="${f(26, 700)}">${esc(c.heading.month)}</span></div><div style="${f(17)}">${esc(c.heading.detail)}</div>`
  }</td></tr>
<tr><td align="center" style="padding:12px 18px;background:${TURQ};border-top:3px solid ${PL};border-bottom:3px solid ${PL};${f(21, 700, PL)}">&#10003;&nbsp; Entrada confirmada</td></tr>
<tr><td class="px" style="padding:30px 30px 0;"><div style="${f(36, 700, PL, "line-height:1.1;")}">${esc(hello)}</div><div style="margin-top:10px;${f(17, 400, PL, "line-height:1.55;")}">${intro}</div></td></tr>
${c.tickets.map((t, i) => `<tr><td class="px" style="padding:${i ? 14 : 22}px 30px 0;">${ticketCube(t, n.pdfUrls[i] ?? null)}</td></tr>`).join("")}
<tr><td class="px" style="padding:28px 30px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="top"><div style="${f(32, 700, PL, "line-height:1.1;")}">Cuándo y dónde</div><img src="${esc(n.assets.wave)}" width="160" height="14" alt="" style="display:block;margin-top:6px;width:160px;height:14px;border:0;"></td>
<td valign="top" align="right" width="170" style="width:170px;"><img src="${esc(n.assets.tiles)}" width="170" height="62" alt="" style="display:block;width:170px;height:62px;border:0;"></td>
</tr></table>
<div style="height:14px;line-height:14px;font-size:0;">&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${days}${venue}</table>
</td></tr>
${asistire}
${colega}
<tr><td class="px" align="center" style="padding:30px 30px 28px;${f(14, 400, PL, "line-height:1.7;")}">Donde se reúne el mundo de las uñas<br><span style="font-size:12px;">Recibes este correo porque te inscribiste a ${esc(c.eventName)} · <a href="${esc(c.site.url)}" style="color:${PL};">${esc(c.site.host)}</a></span></td></tr>
</table>
</td></tr>`,
  `background:${MAIL_BG_27};`
)}
</body>
</html>`;

  const text = [
    hello.toUpperCase(),
    intro.replace(/<[^>]+>/g, ""),
    ...c.tickets.map((t, i) => [`TU ENTRADA`, `${t.holder} · ${t.label}`, `Código: ${t.code}`, `Tu código QR: ${t.qrImageUrl}`, ...(n.pdfUrls[i] ? [`Descargar mi entrada (PDF): ${n.pdfUrls[i]}`] : [])].join("\n")),
    ["CUÁNDO Y DÓNDE", ...c.days.map(([d, h]) => `${d}: ${h}`), ...(hasVenue ? [`Lugar: ${[c.venue.name, c.venue.address].filter(Boolean).join(", ")}`] : [])].join("\n"),
    ...(c.asistire ? [`¡CUÉNTALE A TODOS QUE VAS!\nSube una foto tuya y te armamos tu imagen «Asistiré»: ${c.asistire.url}`] : []),
    `¿VAS CON UNA COLEGA?\nLa entrada es gratis: compártele el enlace para que se inscriba.\n${c.share.url}`,
    `Recibes este correo porque te inscribiste a ${c.eventName}. ${c.site.host}`,
  ].join("\n\n");
  return { html, text };
}
