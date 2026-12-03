import { describe, expect, it } from "vitest";
import { costs, ctaLabel, IMPARABLES_CTA, PAID_CTA } from "./eventCta";

const now = new Date("2026-12-03T15:00:00Z");
const t = (price: number, extra: Partial<{ status: string; hideUntil: Date | null; hideAfter: Date | null }> = {}) => ({
  price,
  status: "ON_SALE",
  hideUntil: null,
  hideAfter: null,
  ...extra,
});

describe("whether getting in costs", () => {
  it("is free with a free ticket on sale, even beside paid ones", () => {
    expect(costs([t(0)], now)).toBe(false);
    expect(costs([t(0), t(50_000)], now)).toBe(false);
  });

  it("costs with only paid tickets on sale, or paid ones not on sale yet", () => {
    expect(costs([t(90_000)], now)).toBe(true);
    expect(costs([t(90_000, { hideUntil: new Date("2027-01-01T00:00:00Z") })], now)).toBe(true);
    expect(costs([t(0, { hideAfter: new Date("2026-11-01T00:00:00Z") }), t(120_000)], now)).toBe(true);
  });

  it("is free with no price anywhere", () => {
    expect(costs([], now)).toBe(false);
    expect(costs([t(0, { status: "SOLD_OUT" })], now)).toBe(false);
  });
});

describe("the button's words", () => {
  it("keeps the event's own, unless they promise «gratis» and it costs", () => {
    expect(ctaLabel({ registerButtonLabel: "Reservar mi cupo", theme: "IMPARABLES" }, true, "Conseguir entrada gratis")).toBe("Reservar mi cupo");
    expect(ctaLabel({ registerButtonLabel: "Registrarme GRATIS" }, false, "Conseguir entrada gratis")).toBe("Registrarme GRATIS");
    expect(ctaLabel({ registerButtonLabel: "Registrarme GRATIS" }, true, "Conseguir entrada gratis")).toBe(PAID_CTA);
  });

  it("by what it costs when it has none", () => {
    expect(ctaLabel({ registerButtonLabel: null }, false, "Conseguir entrada gratis")).toBe("Conseguir entrada gratis");
    expect(ctaLabel({ registerButtonLabel: "  " }, true, "Conseguir entrada gratis")).toBe(PAID_CTA);
    expect(ctaLabel({ theme: "IMPARABLES", registerButtonLabel: null }, true, "Conseguir entrada gratis")).toBe(IMPARABLES_CTA);
  });
});
