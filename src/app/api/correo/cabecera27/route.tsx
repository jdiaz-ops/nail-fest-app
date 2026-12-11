import { readFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { ImageResponse } from "next/og";
import { HEADER27_HEIGHT, HEADER27_WIDTH, header27Signed } from "@/lib/nailfest/header27";

// Nail Fest 2027's email header (lib/nailfest/header27.ts): the event's name and big days in Amaranth, a PNG at 2×,
// transparent. Only what we signed; the same text is the same picture, cached for good (next/og's own headers).

let font: Promise<Buffer> | null = null;

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const h = { name: q.get("n") ?? "", days: q.get("d") ?? "", month: q.get("m") ?? "", detail: q.get("t") ?? "" };
  if (!h.name || !h.days || [h.name, h.days, h.month, h.detail].some((s) => s.length > 48) || !header27Signed(h, q.get("s") ?? "")) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  font ??= readFile(path.join(process.cwd(), "src/lib/nailfest/fonts/Amaranth-Bold.ttf"));
  let data: Buffer;
  try {
    data = await font;
  } catch (err) {
    font = null;
    throw err;
  }
  const x2 = (n: number) => n * 2;
  const base = { fontFamily: "Amaranth", fontWeight: 700, display: "flex", whiteSpace: "nowrap" as const };
  return new ImageResponse(
    (
      <div style={{ width: x2(HEADER27_WIDTH), height: x2(HEADER27_HEIGHT), display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ ...base, fontSize: x2(40), lineHeight: 1.1, color: "#5c3c5c" }}>{h.name}</div>
        <div style={{ display: "flex", alignItems: "flex-end", marginTop: x2(2) }}>
          <div style={{ ...base, fontSize: x2(92), lineHeight: 0.95, color: "#df6490", letterSpacing: x2(-1) }}>{h.days}</div>
          <div style={{ display: "flex", flexDirection: "column", marginLeft: x2(14), marginBottom: x2(8) }}>
            <div style={{ ...base, fontSize: x2(28), lineHeight: 1.1, color: "#5c3c5c" }}>{h.month}</div>
            <div style={{ ...base, fontSize: x2(17), lineHeight: 1.3, color: "#5c3c5c" }}>{h.detail}</div>
          </div>
        </div>
      </div>
    ),
    { width: x2(HEADER27_WIDTH), height: x2(HEADER27_HEIGHT), fonts: [{ name: "Amaranth", data, weight: 700, style: "normal" }] }
  );
}
