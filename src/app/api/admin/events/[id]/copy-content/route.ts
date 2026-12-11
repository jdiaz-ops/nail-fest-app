import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { copyEventContent } from "@/lib/events";
import { requireUser } from "@/lib/auth/guard";

// «Copiar todo desde otro evento»: overwrites this event's design and content with another's (see lib/events.ts).
// Answers with a backup of what was overwritten so the admin keeps it.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireUser(["ADMIN"]);
  if ("response" in auth) return auth.response;
  const body = z.object({ sourceId: z.string().min(1) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  try {
    const { backup } = await copyEventContent(body.data.sourceId, params.id);
    return NextResponse.json({ ok: true, backup });
  } catch {
    return NextResponse.json({ error: "not_found_or_same_event" }, { status: 404 });
  }
}
