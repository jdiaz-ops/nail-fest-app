import { describe, expect, it } from "vitest";
import { emptyAgendaRow, type AgendaRow, type LandingBlock } from "@/lib/landingBlocks/types";
import { addDays, congressTimes, dayWords, instagramUrl, peopleOf, readRecordings, talksOf, whoIs, youtubeId } from "./grabaciones";

describe("youtubeId", () => {
  it("reads the video in every way YouTube gives its link", () => {
    for (const url of [
      "https://youtu.be/dQw4w9WgXcQ",
      "https://youtu.be/dQw4w9WgXcQ?si=AbC123",
      "youtu.be/dQw4w9WgXcQ",
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s",
      "https://m.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://youtube.com/live/dQw4w9WgXcQ?feature=share",
      "https://www.youtube.com/embed/dQw4w9WgXcQ",
      "https://www.youtube.com/shorts/dQw4w9WgXcQ",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
      "  https://youtu.be/dQw4w9WgXcQ  ",
    ]) {
      expect(youtubeId(url), url).toBe("dQw4w9WgXcQ");
    }
  });

  it("refuses anything that isn't a video of YouTube", () => {
    for (const url of ["", "hola", "https://vimeo.com/123456789", "https://www.youtube.com/@nailfest", "https://youtu.be/corto", "https://www.youtube.com/watch?v=", "https://drive.google.com/file/d/abc/view"]) {
      expect(youtubeId(url), url).toBeNull();
    }
  });
});

describe("readRecordings", () => {
  it("keeps the list as saved, without empty rows, and nothing else", () => {
    expect(readRecordings(null)).toEqual({ until: null, items: [] });
    expect(readRecordings("x")).toEqual({ until: null, items: [] });
    expect(
      readRecordings({
        until: "2027-08-10",
        items: [{ title: " Cobra lo que vales ", speaker: "Jimena", url: "https://youtu.be/dQw4w9WgXcQ", handle: " @jimena " }, { title: "", speaker: "", url: "" }, null, { title: "Panel" }],
      })
    ).toEqual({
      until: "2027-08-10",
      items: [
        { title: "Cobra lo que vales", speaker: "Jimena", url: "https://youtu.be/dQw4w9WgXcQ", handle: "@jimena" },
        { title: "Panel", speaker: "", url: "", handle: "" },
      ],
    });
    expect(readRecordings({ until: "10 de agosto", items: [] }).until).toBeNull();
  });
});

describe("talksOf", () => {
  const row = (fields: Partial<AgendaRow>): AgendaRow => ({ ...emptyAgendaRow("session"), ...fields });
  it("takes each talk someone gives from the program — not the breaks, lunch, the welcome or the closing", () => {
    const blocks: LandingBlock[] = [
      { type: "heading", eyebrow: "Agenda", title: "", intro: "" },
      {
        type: "agenda",
        rows: [
          { ...emptyAgendaRow("day"), chip: "Mañana" },
          row({ chip: "8:00 a. m.", topic: "Bienvenida", text: "Con Heidy" }),
          row({ chip: "8:15 a. m.", topic: "Cobra lo que vales", instructor: "Jimena Montalban" }),
          row({ chip: "9:20 a. m.", topic: "Panel «El día que decidí cambiar»", instructor: "Maris" }),
          row({ chip: "10:20 a. m.", topic: "Pausa activa", instructor: "@ssanchezacademy · Manicurista y fisioterapeuta" }),
          row({ chip: "12:40 p. m.", topic: "1 hora de almuerzo" }),
          row({ chip: "6:45 p. m.", topic: "Cierre y sorteo", instructor: "Heidy" }),
        ],
      },
    ];
    expect(talksOf(blocks)).toEqual([
      { title: "Cobra lo que vales", speaker: "Jimena Montalban", url: "", handle: "" },
      { title: "Panel «El día que decidí cambiar»", speaker: "Maris", url: "", handle: "" },
    ]);
  });

  it("brings each one's Instagram: her row's, or else the one the page's people have for her", () => {
    const blocks: LandingBlock[] = [
      { type: "people", items: [{ name: "Jimena Montalban", handle: "@jimenamontalban", tag: "", photoUrl: "/imparables/jimena.jpg", tone: "pink" }] },
      {
        type: "agenda",
        rows: [
          row({ topic: "Cobra lo que vales", instructor: "Jimena Montalban" }),
          row({ topic: "Panel «El día que decidí cambiar»", instructor: "Maris", handles: "@maris_nails_oficial", photoUrl: "/imparables/maris.jpg" }),
        ],
      },
    ];
    expect(talksOf(blocks).map((talk) => talk.handle)).toEqual(["@jimenamontalban", "@maris_nails_oficial"]);
  });
});

describe("who gives each talk", () => {
  const blocks: LandingBlock[] = [
    {
      type: "people",
      items: [
        { name: "Jimena Montalban", handle: "jimenamontalban", tag: "", photoUrl: "/imparables/jimena.jpg", tone: "pink" },
        { name: "Paula Chacón", handle: "@pau.chacon", tag: "", photoUrl: "/imparables/pau.jpg", tone: "teal" },
        { name: "Paula Ríos", handle: "@paurios", tag: "", photoUrl: "", tone: "peach" },
      ],
    },
    { type: "agenda", rows: [{ ...emptyAgendaRow("session"), topic: "Panel", instructor: "Maris", handles: "@maris_nails_oficial", photoUrl: "/imparables/maris.jpg" }] },
  ];
  const people = peopleOf(blocks);

  it("finds her by her whole name, with or without accents, or by her first name when only one has it", () => {
    expect(whoIs(people, "Jimena Montalban")).toEqual({ handle: "@jimenamontalban", photoUrl: "/imparables/jimena.jpg" });
    expect(whoIs(people, "paula chacon")).toEqual({ handle: "@pau.chacon", photoUrl: "/imparables/pau.jpg" });
    expect(whoIs(people, "Jimena")).toEqual({ handle: "@jimenamontalban", photoUrl: "/imparables/jimena.jpg" });
    expect(whoIs(people, "Maris")).toEqual({ handle: "@maris_nails_oficial", photoUrl: "/imparables/maris.jpg" });
    // Two Paulas: not by her first name.
    expect(whoIs(people, "Paula")).toBeNull();
    expect(whoIs(people, "Nadie")).toBeNull();
    expect(whoIs(people, "")).toBeNull();
  });

  it("opens her Instagram from her handle", () => {
    expect(instagramUrl("@jimenamontalban")).toBe("https://www.instagram.com/jimenamontalban/");
    expect(instagramUrl("pau.chacon")).toBe("https://www.instagram.com/pau.chacon/");
    expect(instagramUrl("")).toBe("");
    expect(instagramUrl(undefined)).toBe("");
  });
});

describe("the days", () => {
  it("counts days and says them", () => {
    expect(addDays("2027-06-27", 30)).toBe("2027-07-27");
    expect(addDays("2027-12-31", 1)).toBe("2028-01-01");
    expect(dayWords("2027-07-27")).toBe("martes 27 de julio");
    expect(dayWords("2027-06-27")).toBe("domingo 27 de junio");
  });

  it("opens the recordings when the congress ends, for 30 days, or until the day the team picks", () => {
    const event = { startsAt: new Date("2027-06-27T13:00:00Z"), endsAt: new Date("2027-06-27T23:30:00Z"), scheduleDays: null };
    expect(congressTimes(event, { until: null, items: [] }, "America/Bogota")).toEqual({
      ends: new Date("2027-06-27T23:30:00Z"),
      lastDay: "2027-06-27",
      recordingsUntil: "2027-07-27",
      recordingsClose: new Date("2027-07-28T05:00:00Z"),
    });
    expect(congressTimes(event, { until: "2027-08-10", items: [] }, "America/Bogota").recordingsClose).toEqual(new Date("2027-08-11T05:00:00Z"));
  });
});
