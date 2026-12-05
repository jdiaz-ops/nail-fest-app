import { describe, it, expect } from "vitest";
import { metaId } from "./ids";

describe("metaId", () => {
  it("digits pass, spaces go", () => {
    expect(metaId("102938475610293")).toBe("102938475610293");
    expect(metaId(" 1029 3847 5610 293\n")).toBe("102938475610293");
  });

  it("«act_» goes only from an ad account", () => {
    expect(metaId("act_1234567890", { stripAct: true })).toBe("1234567890");
    expect(metaId("act_1234567890")).toBeNull();
  });

  it("a name, an empty field or a number too short is not an ID", () => {
    expect(metaId("Nailfest")).toBeNull();
    expect(metaId("")).toBeNull();
    expect(metaId("1234")).toBeNull();
    expect(metaId(undefined)).toBeNull();
  });
});
