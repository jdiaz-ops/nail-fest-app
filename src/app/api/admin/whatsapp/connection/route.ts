import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { requireUser } from "@/lib/auth/guard";
import { metaId, NOT_A_META_ID } from "@/lib/meta/ids";
import { subscribeAppToWaba } from "@/lib/whatsapp/meta";

// Same "history of rows, most recent wins" pattern as
// /api/admin/meta-connection — see lib/whatsapp/connection.ts.
// The token may come empty when a connection is on file: the new row keeps the stored one, so fixing an ID doesn't
// need the token again (Meta shows it only once). The two IDs are numbers — see lib/meta/ids.ts.
const bodySchema = z.object({
  accessToken: z.string().optional(),
  wabaId: z.string(),
  phoneNumberId: z.string(),
  displayPhoneNumber: z.string().optional(),
  webhookVerifyToken: z.string(),
});

export async function POST(req: NextRequest) {
  const auth = await requireUser(["ADMIN"]);
  if ("response" in auth) return auth.response;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body", issues: parsed.error.issues }, { status: 400 });
  }
  const body = parsed.data;
  const typedToken = (body.accessToken ?? "").trim();
  const wabaId = metaId(body.wabaId);
  const phoneNumberId = metaId(body.phoneNumberId);
  const webhookVerifyToken = body.webhookVerifyToken.trim();
  const current = await db.whatsAppConnection.findFirst({ orderBy: { createdAt: "desc" } });

  // Every field that's wrong at once, each under its own input.
  const fields: Record<string, string> = {};
  if (!typedToken && !current) fields.accessToken = "Pega el token.";
  if (typedToken && typedToken.length < 20) fields.accessToken = "Ese token está incompleto: cópialo entero.";
  if (!wabaId) fields.wabaId = NOT_A_META_ID;
  if (!phoneNumberId) fields.phoneNumberId = NOT_A_META_ID;
  if (webhookVerifyToken.length < 8) fields.webhookVerifyToken = "Mínimo 8 caracteres.";
  if (!wabaId || !phoneNumberId || Object.keys(fields).length > 0) {
    return NextResponse.json({ error: "invalid_fields", fields }, { status: 400 });
  }

  const accessTokenEnc = typedToken ? encryptSecret(typedToken) : current!.accessTokenEnc;
  const accessToken = typedToken || decryptSecret(current!.accessTokenEnc);

  await db.whatsAppConnection.create({
    data: {
      wabaId,
      phoneNumberId,
      displayPhoneNumber: body.displayPhoneNumber?.trim() || null,
      accessTokenEnc,
      webhookVerifyToken,
    },
  });

  // Best-effort — see subscribeAppToWaba's own comment ("shadow
  // delivery"). Never fails the save itself: the connection is real and
  // usable for sending either way, this only affects whether inbound
  // messages/status updates reach OUR webhook. Surfaced to the UI so a
  // failure here isn't silent — a retry button covers it.
  let subscribed = false;
  let subscribeError: string | null = null;
  try {
    await subscribeAppToWaba(wabaId, accessToken);
    subscribed = true;
  } catch (err) {
    subscribeError = err instanceof Error ? err.message : String(err);
    console.error("whatsapp connection: failed to subscribe app to WABA", err);
  }

  return NextResponse.json({ ok: true, subscribed, subscribeError });
}
