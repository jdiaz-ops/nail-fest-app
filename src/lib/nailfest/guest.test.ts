import { describe, expect, it } from "vitest";
import { eventGuest, guestName } from "./guest";

const blocks = (extra: object[] = []) => [
  { type: "heading", eyebrow: "", title: "Invitado Especial", intro: "" },
  { type: "image", url: "https://blob.example/o.jpg", caption: "" },
  { type: "text", html: "<p><strong>Oskar Iván Qué Belleza</strong></p><p>Humor, inspiración y mucho amor por nuestra industria.</p>" },
  ...extra,
];

describe("the event page's guest", () => {
  it("reads photo and name from the guest block of a 2027 event", () => {
    expect(eventGuest({ theme: "NAIL_FEST_2027", landingBlocks: blocks() } as never, "https://x.co")).toEqual({ name: "Oskar Iván Qué Belleza", photo: "https://blob.example/o.jpg" });
  });
  it("is none for other themes, without a photo, or when the block is hidden", () => {
    expect(eventGuest({ theme: "NAIL_FEST", landingBlocks: blocks() } as never, "")).toBeNull();
    expect(eventGuest({ theme: "NAIL_FEST_2027", landingBlocks: [] } as never, "")).toBeNull();
    expect(eventGuest({ theme: "NAIL_FEST_2027", landingBlocks: blocks().map((b) => ({ ...b, hidden: true })) } as never, "")).toBeNull();
  });
  it("prefers the caption, then the first bold text, and gives no name for a long paragraph", () => {
    expect(guestName("Ana Gómez", "<p>x</p>")).toBe("Ana Gómez");
    expect(guestName("", "<p>Hola <b>Ana Gómez</b></p>")).toBe("Ana Gómez");
    expect(guestName("", "<p>" + "texto largo ".repeat(10) + "</p>")).toBe("");
  });
});
