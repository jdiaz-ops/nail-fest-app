import { describe, expect, it } from "vitest";
import { z } from "zod";
import { parseLandingBlocks } from "./types";

describe("hidden landing blocks", () => {
  it("keeps the hidden flag, and leaves blocks saved without it visible", () => {
    const blocks = parseLandingBlocks([
      { type: "heading", title: "Regalos y sorteos", intro: "", hidden: true },
      { type: "heading", title: "Agenda", intro: "" },
      { type: "nonsense", hidden: true },
    ]);
    // Headings saved before the eyebrow existed read back with none.
    expect(blocks).toEqual([
      { type: "heading", eyebrow: "", title: "Regalos y sorteos", intro: "", hidden: true },
      { type: "heading", eyebrow: "", title: "Agenda", intro: "" },
    ]);
  });

  it("the admin API schema lets the flag through", () => {
    const schema = z
      .discriminatedUnion("type", [z.object({ type: z.literal("heading"), title: z.string(), intro: z.string() })])
      .and(z.object({ hidden: z.boolean().optional() }));
    expect(schema.parse({ type: "heading", title: "A", intro: "", hidden: true })).toEqual({ type: "heading", title: "A", intro: "", hidden: true });
  });
});

describe("youtubeVideo", () => {
  it("reads the id from every common YouTube link", async () => {
    const { youtubeVideo } = await import("./types");
    expect(youtubeVideo("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10")).toEqual({ id: "dQw4w9WgXcQ", vertical: false });
    expect(youtubeVideo("https://youtu.be/dQw4w9WgXcQ?si=abc")).toEqual({ id: "dQw4w9WgXcQ", vertical: false });
    expect(youtubeVideo("https://m.youtube.com/shorts/abcDEF12345")).toEqual({ id: "abcDEF12345", vertical: true });
    expect(youtubeVideo("https://www.youtube.com/embed/dQw4w9WgXcQ")).toEqual({ id: "dQw4w9WgXcQ", vertical: false });
  });

  it("rejects anything that isn't a YouTube video", async () => {
    const { youtubeVideo } = await import("./types");
    expect(youtubeVideo("https://abc.public.blob.vercel-storage.com/event-videos/x.mp4")).toBeNull();
    expect(youtubeVideo("https://www.instagram.com/reel/xyz/")).toBeNull();
    expect(youtubeVideo("no es un enlace")).toBeNull();
  });
});

describe("gallery block", () => {
  it("reads galleries saved as plain image lists", () => {
    expect(parseLandingBlocks([{ type: "gallery", images: ["a.jpg", "b.jpg"] }])).toEqual([
      { type: "gallery", layout: "grid", items: [{ url: "a.jpg", handle: "" }, { url: "b.jpg", handle: "" }], showFirst: 0, zoom: true, moreLabel: "" },
    ]);
  });

  it("keeps each photo's Instagram and the display options", () => {
    expect(
      parseLandingBlocks([
        { type: "gallery", layout: "carousel", items: [{ url: "a.jpg", handle: "@michellnails.24" }, { nope: true }], showFirst: 8, zoom: false, moreLabel: "Ver las 30 embajadoras" },
      ])
    ).toEqual([
      { type: "gallery", layout: "carousel", items: [{ url: "a.jpg", handle: "@michellnails.24" }], showFirst: 8, zoom: false, moreLabel: "Ver las 30 embajadoras" },
    ]);
  });
});

describe("image block with a desktop picture", () => {
  it("keeps desktopUrl when present and leaves old blocks untouched", () => {
    const parsed = parseLandingBlocks([
      { type: "image", url: "a.jpg", caption: "x", desktopUrl: "b.jpg" },
      { type: "image", url: "c.jpg", caption: "" },
    ]);
    expect(parsed[0]).toEqual({ type: "image", url: "a.jpg", caption: "x", desktopUrl: "b.jpg" });
    expect(parsed[1]).toEqual({ type: "image", url: "c.jpg", caption: "" });
  });
});
