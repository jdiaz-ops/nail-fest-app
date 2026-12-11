// Nail Fest 2027's «Asistiré» image (2026-12-12, the approved proposal 1 with the short link): the fichas' mosaic on top, her
// photo in a plum frame with its hard shadow and the yellow «¡ASISTIRÉ!» sticker, the name, the big pink days as the
// event's page writes them, the place, «Inscríbete gratis en nailfest.lat» on a yellow pill and the motto. Drawn in her own
// browser like the other (her photo never leaves her phone); a story (1080×1920) and a publication (1080×1350).

import {
  baseline,
  blank,
  fitted,
  photoRect,
  roundedRect,
  spaced,
  type AsistireFonts,
  type AsistireFormat,
  type AsistireLayers,
  type Placement,
} from "../imparables/asistireArt";
import type { NailFestAsistireTexts } from "./asistireArt";

export const FICHAS_27 = ["rayos", "ondas", "corazones", "aros", "estrellas", "flores", "aros", "estrellas"].map((n) => `/nailfest2027/ficha-${n}.jpg`);
const MOTTO = "Donde se reúne el mundo de las uñas";
const SHOUT = "¡ASISTIRÉ!";
const C = { paper: "#faf9f7", plum: "#5c3c5c", pink: "#df6490", yellow: "#f3d946", turq: "#7adde2", sky: "#dff6f7", mint: "#b9e6e8", white: "#ffffff" };

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Layout27 {
  width: number;
  height: number;
  mosaic: { h: number; cols: number; rows: number };
  frame: Box & { round: number; border: number; offset: number };
  sticker: { cx: number; cy: number; size: number; h: number; padX: number };
  /** The text block: «centered» under the photo (story) or a column to its right (publication). */
  text: { kind: "centered" | "column"; x: number; width: number; top: number; nameSize: number; daysSize: number; monthSize: number; detailSize: number; placeSize: number };
  pill: { top: number; h: number; size: number };
  motto: { top: number; h: number; size: number };
}

export const LAYOUTS_27: Record<AsistireFormat, Layout27> = {
  historia: {
    width: 1080,
    height: 1920,
    mosaic: { h: 450, cols: 4, rows: 2 },
    frame: { x: 225, y: 330, w: 630, h: 770, round: 70, border: 12, offset: 18 },
    sticker: { cx: 330, cy: 1090, size: 66, h: 118, padX: 44 },
    text: { kind: "centered", x: 0, width: 960, top: 1180, nameSize: 92, daysSize: 210, monthSize: 52, detailSize: 30, placeSize: 32 },
    pill: { top: 1665, h: 104, size: 38 },
    motto: { top: 1810, h: 50, size: 32 },
  },
  publicacion: {
    width: 1080,
    height: 1350,
    mosaic: { h: 250, cols: 6, rows: 1 },
    frame: { x: 60, y: 215, w: 450, h: 660, round: 60, border: 11, offset: 14 },
    sticker: { cx: 220, cy: 860, size: 54, h: 96, padX: 34 },
    text: { kind: "column", x: 555, width: 470, top: 300, nameSize: 58, daysSize: 150, monthSize: 42, detailSize: 26, placeSize: 28 },
    pill: { top: 1060, h: 96, size: 36 },
    motto: { top: 1200, h: 50, size: 30 },
  },
};

export function photoBox27(format: AsistireFormat): Box & { round: number } {
  const f = LAYOUTS_27[format].frame;
  return { x: f.x + f.border, y: f.y + f.border, w: f.w - 2 * f.border, h: f.h - 2 * f.border, round: f.round - f.border };
}

export function asistireLayers27(format: AsistireFormat, texts: NailFestAsistireTexts, fonts: AsistireFonts, images: (HTMLImageElement | null)[]): AsistireLayers {
  const L = LAYOUTS_27[format];
  const under = blank(L.width, L.height);
  const over = blank(L.width, L.height);
  drawUnder(under.getContext("2d")!, L, texts, fonts, images);
  drawSticker(over.getContext("2d")!, L, fonts);
  return { format, under, over };
}

export function drawAsistire27(ctx: CanvasRenderingContext2D, layers: AsistireLayers, photo: HTMLCanvasElement | null, placement: Placement, fonts: AsistireFonts) {
  const L = LAYOUTS_27[layers.format];
  const box = photoBox27(layers.format);
  ctx.clearRect(0, 0, L.width, L.height);
  ctx.drawImage(layers.under, 0, 0);
  ctx.save();
  ctx.beginPath();
  roundedRect(ctx, box.x, box.y, box.w, box.h, [box.round, box.round, box.round, box.round]);
  ctx.clip();
  if (photo) {
    const r = photoRect(box, photo, placement);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(photo, r.x, r.y, r.w, r.h);
  } else {
    drawEmpty(ctx, box, fonts);
  }
  ctx.restore();
  ctx.drawImage(layers.over, 0, 0);
}

const rr = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  roundedRect(ctx, x, y, w, h, [r, r, r, r]);
};

function drawUnder(ctx: CanvasRenderingContext2D, L: Layout27, t: NailFestAsistireTexts, f: AsistireFonts, images: (HTMLImageElement | null)[]) {
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, L.width, L.height);

  // The mosaic: the fichas, cropped to cover each cell.
  const { h, cols, rows } = L.mosaic;
  const cw = L.width / cols;
  const ch = h / rows;
  const palette = [C.turq, C.yellow, C.pink, "#9576d3"];
  for (let i = 0; i < cols * rows; i++) {
    const x = (i % cols) * cw;
    const y = Math.floor(i / cols) * ch;
    const img = images[i % images.length];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, cw, ch);
    ctx.clip();
    if (img && img.naturalWidth) {
      const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      ctx.drawImage(img, x + (cw - img.naturalWidth * s) / 2, y + (ch - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
    } else {
      ctx.fillStyle = palette[i % palette.length]!;
      ctx.fillRect(x, y, cw, ch);
    }
    ctx.restore();
  }
  ctx.fillStyle = C.plum;
  ctx.fillRect(0, h - 3, L.width, 8);

  // The frame: plum shadow, then the plum border around the photo's box (the photo goes in between layers).
  const fr = L.frame;
  ctx.fillStyle = C.plum;
  rr(ctx, fr.x + fr.offset, fr.y + fr.offset, fr.w, fr.h, fr.round);
  ctx.fill();
  rr(ctx, fr.x, fr.y, fr.w, fr.h, fr.round);
  ctx.fill();

  // The words.
  const T = L.text;
  const full = t.name.filter(Boolean).join(" ");
  const days = t.hero?.days ?? "";
  const month = t.hero?.month ?? "";
  const detail = t.hero?.detail ?? "";
  if (T.kind === "centered") {
    const cx = L.width / 2;
    ctx.textAlign = "center";
    ctx.fillStyle = C.plum;
    const ns = fitted(ctx, 700, T.nameSize, f.display, full, T.width);
    ctx.fillText(full, cx, baseline(ctx, T.top, T.nameSize * 1.2, ns));
    // The big days with the month and the rest beside them, as the page writes them.
    const dTop = T.top + T.nameSize * 1.15;
    ctx.font = `700 ${T.daysSize}px ${f.display}`;
    const dW = ctx.measureText(days).width;
    ctx.font = `700 ${T.monthSize}px ${f.display}`;
    const mW = ctx.measureText(month).width;
    ctx.font = `700 ${T.detailSize}px ${f.display}`;
    const sW = ctx.measureText(detail).width;
    const side = Math.max(mW, sW);
    const total = dW + 26 + side;
    const left = cx - total / 2;
    ctx.textAlign = "left";
    ctx.fillStyle = C.pink;
    ctx.font = `700 ${T.daysSize}px ${f.display}`;
    const dBase = baseline(ctx, dTop, T.daysSize * 1.15, T.daysSize);
    ctx.fillText(days, left, dBase);
    ctx.fillStyle = C.plum;
    ctx.font = `700 ${T.monthSize}px ${f.display}`;
    ctx.fillText(month, left + dW + 26, dBase - T.detailSize * 1.5 - 6);
    ctx.font = `700 ${T.detailSize}px ${f.display}`;
    ctx.fillText(detail, left + dW + 26, dBase - 6);
    if (t.place) {
      ctx.textAlign = "center";
      ctx.fillStyle = C.plum;
      const ps = fitted(ctx, 700, T.placeSize, f.body, t.place, L.width - 120);
      ctx.fillText(t.place, cx, baseline(ctx, dTop + T.daysSize * 1.2 + 12, T.placeSize * 1.4, ps));
    }
  } else {
    ctx.textAlign = "left";
    ctx.fillStyle = C.plum;
    const room = T.width;
    const ns = fitted(ctx, 700, T.nameSize, f.display, full, room);
    let y = T.top;
    ctx.fillText(full, T.x, baseline(ctx, y, T.nameSize * 1.2, ns));
    y += T.nameSize * 1.2 + 6;
    ctx.fillStyle = C.pink;
    const ds = fitted(ctx, 700, T.daysSize, f.display, days, room);
    ctx.fillText(days, T.x, baseline(ctx, y, T.daysSize * 1.1, ds));
    y += T.daysSize * 1.05;
    ctx.fillStyle = C.plum;
    ctx.font = `700 ${T.monthSize}px ${f.display}`;
    ctx.fillText(month, T.x, baseline(ctx, y, T.monthSize * 1.3, T.monthSize));
    y += T.monthSize * 1.3;
    const dsz = fitted(ctx, 700, T.detailSize, f.display, detail, room);
    ctx.fillText(detail, T.x, baseline(ctx, y, T.detailSize * 1.4, dsz));
    y += T.detailSize * 1.4 + 16;
    if (t.place) {
      const ps = fitted(ctx, 700, T.placeSize, f.body, t.place, room);
      ctx.fillText(t.place, T.x, baseline(ctx, y, T.placeSize * 1.4, ps));
    }
  }

  // The pill: «Inscríbete gratis en nailfest.lat», yellow with its plum border.
  const p = L.pill;
  const cx = L.width / 2;
  let size = p.size;
  const measure = (): [number, number] => {
    ctx.font = `700 ${size}px ${f.body}`;
    const a = ctx.measureText(t.invite).width;
    ctx.font = `700 ${Math.round(size * 1.12)}px ${f.body}`;
    return [a, ctx.measureText(t.link).width];
  };
  let [iw, lw] = measure();
  const padX = 46;
  const room = L.width - 120 - 2 * padX;
  if (iw + lw > room) {
    size = Math.floor((size * room) / (iw + lw));
    [iw, lw] = measure();
  }
  const w = iw + lw + 2 * padX;
  ctx.fillStyle = C.plum;
  rr(ctx, cx - w / 2 + 8, p.top + 8, w, p.h, p.h / 2);
  ctx.fill();
  ctx.fillStyle = C.yellow;
  rr(ctx, cx - w / 2, p.top, w, p.h, p.h / 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = C.plum;
  ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = C.plum;
  const x0 = cx - (iw + lw) / 2;
  ctx.font = `700 ${size}px ${f.body}`;
  const by = baseline(ctx, p.top, p.h, size);
  ctx.fillText(t.invite, x0, by);
  ctx.font = `700 ${Math.round(size * 1.12)}px ${f.body}`;
  ctx.fillText(t.link, x0 + iw, by);

  ctx.textAlign = "center";
  ctx.fillStyle = C.plum;
  const ms = fitted(ctx, 700, L.motto.size, f.body, MOTTO, L.width - 120);
  ctx.fillText(MOTTO, cx, baseline(ctx, L.motto.top, L.motto.h, ms));
}

/** «¡ASISTIRÉ!» on the yellow sticker, tilted, over the photo's foot. */
function drawSticker(ctx: CanvasRenderingContext2D, L: Layout27, f: AsistireFonts) {
  const s = L.sticker;
  const spacing = s.size * 0.02;
  ctx.font = `700 ${s.size}px ${f.display}`;
  const w = spaced(ctx, SHOUT, 0, 0, spacing, false) + spacing + 2 * s.padX;
  ctx.save();
  ctx.translate(s.cx, s.cy);
  ctx.rotate((-5 * Math.PI) / 180);
  ctx.fillStyle = C.plum;
  rr(ctx, -w / 2 + 9, -s.h / 2 + 9, w, s.h, 30);
  ctx.fill();
  ctx.fillStyle = C.yellow;
  rr(ctx, -w / 2, -s.h / 2, w, s.h, 30);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = C.plum;
  ctx.stroke();
  ctx.fillStyle = C.plum;
  ctx.font = `700 ${s.size}px ${f.display}`;
  spaced(ctx, SHOUT, 0, baseline(ctx, -s.h / 2, s.h, s.size), spacing);
  ctx.restore();
}

/** The frame before her photo: a silhouette, a camera and «Tu foto aquí». */
function drawEmpty(ctx: CanvasRenderingContext2D, box: Box, f: AsistireFonts) {
  ctx.fillStyle = C.sky;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  const s = box.w / 600;
  const top = box.y + box.h - 760 * s;
  ctx.save();
  ctx.translate(box.x, top);
  ctx.scale(s, s);
  ctx.fillStyle = C.mint;
  ctx.beginPath();
  ctx.arc(300, 300, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(84, 760);
  ctx.bezierCurveTo(96, 540, 196, 470, 300, 470);
  ctx.bezierCurveTo(404, 470, 504, 540, 516, 760);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const cx = box.x + box.w / 2;
  ctx.fillStyle = C.plum;
  ctx.textAlign = "center";
  const size = 38 * s;
  ctx.font = `700 ${size}px ${f.body}`;
  ctx.fillText("Tu foto aquí", cx, baseline(ctx, top + 215 * s, 49 * s, size));
}
