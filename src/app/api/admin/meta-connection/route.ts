import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { encryptSecret } from "@/lib/crypto";
import { requireUser } from "@/lib/auth/guard";
import { metaId, NOT_A_META_ID } from "@/lib/meta/ids";

// A new row each save, the most recent wins (lib/meta/capi.ts, lib/meta/audiences.ts). The token may come empty
// when a connection is on file: the new row keeps the stored one, so fixing an ID doesn't need the token again
// (Meta shows it only once). The ad account and the pixel are numbers — see lib/meta/ids.ts.
const bodySchema = z.object({
  systemUserToken: z.string().optional(),
  adAccountId: z.string(),
  pixelId: z.string(),
});

export async function POST(req: NextRequest) {
  const auth = await requireUser(["ADMIN"]);
  if ("response" in auth) return auth.response;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body", issues: parsed.error.issues }, { status: 400 });
  }
  const typedToken = (parsed.data.systemUserToken ?? "").trim();
  const adAccountId = metaId(parsed.data.adAccountId, { stripAct: true });
  const pixelId = metaId(parsed.data.pixelId);
  const current = await db.metaConnection.findFirst({ orderBy: { createdAt: "desc" } });

  const fields: Record<string, string> = {};
  if (!typedToken && !current) fields.systemUserToken = "Pega el token.";
  if (typedToken && typedToken.length < 20) fields.systemUserToken = "Ese token está incompleto: cópialo entero.";
  if (!adAccountId) fields.adAccountId = NOT_A_META_ID;
  if (!pixelId) fields.pixelId = NOT_A_META_ID;
  if (!adAccountId || !pixelId || Object.keys(fields).length > 0) {
    return NextResponse.json({ error: "invalid_fields", fields }, { status: 400 });
  }

  await db.metaConnection.create({
    data: {
      adAccountId,
      pixelId,
      systemUserTokenEnc: typedToken ? encryptSecret(typedToken) : current!.systemUserTokenEnc,
    },
  });

  return NextResponse.json({ ok: true });
}
