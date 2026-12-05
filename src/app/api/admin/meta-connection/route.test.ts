import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { requireUser } = vi.hoisted(() => ({ requireUser: vi.fn() }));
vi.mock("@/lib/auth/guard", () => ({ requireUser }));
const db = vi.hoisted(() => ({ metaConnection: { findFirst: vi.fn(), create: vi.fn() } }));
vi.mock("@/lib/db", () => ({ db }));
vi.mock("@/lib/crypto", () => ({ encryptSecret: (s: string) => `enc(${s})` }));

import { POST } from "./route";

const TOKEN = "EAAG-nuevo-token-de-prueba-1234567890";
const ON_FILE = { adAccountId: "1234567890", pixelId: "987654321012345", systemUserTokenEnc: "enc(EAAG-token-guardado-0987654321)" };
const save = (body: Record<string, string>) =>
  POST(new NextRequest("http://localhost/api/admin/meta-connection", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  requireUser.mockReset().mockResolvedValue({ user: { id: "u1", role: "ADMIN" } });
  db.metaConnection.findFirst.mockReset().mockResolvedValue(ON_FILE);
  db.metaConnection.create.mockReset();
});

describe("POST /api/admin/meta-connection", () => {
  it("the ad account goes without «act_» or spaces; a new token is encrypted", async () => {
    const res = await save({ systemUserToken: TOKEN, adAccountId: "act_1234 567 890", pixelId: "987654321012345" });
    expect(await res.json()).toEqual({ ok: true });
    expect(db.metaConnection.create).toHaveBeenCalledWith({
      data: { adAccountId: "1234567890", pixelId: "987654321012345", systemUserTokenEnc: `enc(${TOKEN})` },
    });
  });

  it("an empty token keeps the one on file", async () => {
    await save({ systemUserToken: "", adAccountId: "1234567890", pixelId: "111222333444555" });
    expect(db.metaConnection.create).toHaveBeenCalledWith({
      data: { adAccountId: "1234567890", pixelId: "111222333444555", systemUserTokenEnc: "enc(EAAG-token-guardado-0987654321)" },
    });
  });

  it("a name where a number goes is refused under its field, and nothing is saved", async () => {
    const res = await save({ systemUserToken: TOKEN, adAccountId: "Nailfest", pixelId: "Nail Fest pixel" });
    expect(res.status).toBe(400);
    expect(Object.keys((await res.json()).fields).sort()).toEqual(["adAccountId", "pixelId"]);
    expect(db.metaConnection.create).not.toHaveBeenCalled();
  });

  it("with no connection on file the token is needed", async () => {
    db.metaConnection.findFirst.mockResolvedValue(null);
    const res = await save({ systemUserToken: "", adAccountId: "1234567890", pixelId: "987654321012345" });
    expect((await res.json()).fields).toEqual({ systemUserToken: "Pega el token." });
    expect(db.metaConnection.create).not.toHaveBeenCalled();
  });
});
