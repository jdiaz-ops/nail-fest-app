import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { requireUser } = vi.hoisted(() => ({ requireUser: vi.fn() }));
vi.mock("@/lib/auth/guard", () => ({ requireUser }));
const db = vi.hoisted(() => ({ whatsAppConnection: { findFirst: vi.fn(), create: vi.fn() } }));
vi.mock("@/lib/db", () => ({ db }));
vi.mock("@/lib/crypto", () => ({
  encryptSecret: (s: string) => `enc(${s})`,
  decryptSecret: (s: string) => s.replace(/^enc\((.*)\)$/, "$1"),
}));
const { subscribeAppToWaba } = vi.hoisted(() => ({ subscribeAppToWaba: vi.fn() }));
vi.mock("@/lib/whatsapp/meta", () => ({ subscribeAppToWaba }));

import { POST } from "./route";

const TOKEN = "EAAG-nuevo-token-de-prueba-1234567890";
const ON_FILE = {
  wabaId: "102938475610293",
  phoneNumberId: "109876543210987",
  displayPhoneNumber: "+57 300 000 0000",
  accessTokenEnc: "enc(EAAG-token-guardado-0987654321)",
  webhookVerifyToken: "clave-del-webhook",
};
const save = (body: Record<string, string>) =>
  POST(new NextRequest("http://localhost/api/admin/whatsapp/connection", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  requireUser.mockReset().mockResolvedValue({ user: { id: "u1", role: "ADMIN" } });
  db.whatsAppConnection.findFirst.mockReset().mockResolvedValue(ON_FILE);
  db.whatsAppConnection.create.mockReset();
  subscribeAppToWaba.mockReset().mockResolvedValue(undefined);
});

describe("POST /api/admin/whatsapp/connection", () => {
  it("«Nailfest» in the WABA ID (the browser's autofill) is refused under that field, and nothing is saved or asked", async () => {
    const res = await save({ accessToken: TOKEN, wabaId: "Nailfest", phoneNumberId: "109876543210987", webhookVerifyToken: "clave-del-webhook" });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(Object.keys(body.fields)).toEqual(["wabaId"]);
    expect(body.fields.wabaId).toMatch(/solo números/);
    expect(db.whatsAppConnection.create).not.toHaveBeenCalled();
    expect(subscribeAppToWaba).not.toHaveBeenCalled();
  });

  it("an empty token keeps the one on file: the IDs change, the app subscribes with the stored token", async () => {
    const res = await save({ accessToken: "", wabaId: " 1029 3847 5610 293 ", phoneNumberId: "109876543210987", displayPhoneNumber: "", webhookVerifyToken: "clave-del-webhook" });
    expect(await res.json()).toEqual({ ok: true, subscribed: true, subscribeError: null });
    expect(db.whatsAppConnection.create).toHaveBeenCalledWith({
      data: {
        wabaId: "102938475610293",
        phoneNumberId: "109876543210987",
        displayPhoneNumber: null,
        accessTokenEnc: "enc(EAAG-token-guardado-0987654321)",
        webhookVerifyToken: "clave-del-webhook",
      },
    });
    expect(subscribeAppToWaba).toHaveBeenCalledWith("102938475610293", "EAAG-token-guardado-0987654321");
  });

  it("a new token is encrypted and used", async () => {
    await save({ accessToken: ` ${TOKEN} `, wabaId: "102938475610293", phoneNumberId: "109876543210987", displayPhoneNumber: "+57 300 000 0000", webhookVerifyToken: "clave-del-webhook" });
    expect(db.whatsAppConnection.create).toHaveBeenCalledWith({ data: expect.objectContaining({ accessTokenEnc: `enc(${TOKEN})`, displayPhoneNumber: "+57 300 000 0000" }) });
    expect(subscribeAppToWaba).toHaveBeenCalledWith("102938475610293", TOKEN);
  });

  it("with no connection on file the token is needed; a short one is refused", async () => {
    db.whatsAppConnection.findFirst.mockResolvedValue(null);
    const none = await save({ accessToken: "", wabaId: "102938475610293", phoneNumberId: "109876543210987", webhookVerifyToken: "clave-del-webhook" });
    expect((await none.json()).fields).toEqual({ accessToken: "Pega el token." });
    const short = await save({ accessToken: "EAAG123", wabaId: "102938475610293", phoneNumberId: "abc", webhookVerifyToken: "corta" });
    expect(Object.keys((await short.json()).fields).sort()).toEqual(["accessToken", "phoneNumberId", "webhookVerifyToken"]);
    expect(db.whatsAppConnection.create).not.toHaveBeenCalled();
  });

  it("a subscription that fails still saves, and says why", async () => {
    subscribeAppToWaba.mockRejectedValue(new Error("WhatsApp Cloud API 400"));
    const res = await save({ accessToken: "", wabaId: "102938475610293", phoneNumberId: "109876543210987", webhookVerifyToken: "clave-del-webhook" });
    expect(await res.json()).toEqual({ ok: true, subscribed: false, subscribeError: "WhatsApp Cloud API 400" });
    expect(db.whatsAppConnection.create).toHaveBeenCalled();
  });
});
