import { describe, expect, it } from "vitest";
import { FRANJA, FRANJA_LINEA, FRANJA_TITULO, boldParts } from "./esParaMi";

describe("the gold strip", () => {
  it("says the three words and «manicuristas» in bold", () => {
    expect(boldParts(FRANJA)).toEqual([
      { text: "Congreso virtual de ", bold: false },
      { text: "mentalidad, dinero y marketing", bold: true },
      { text: " para ", bold: false },
      { text: "manicuristas", bold: true },
    ]);
  });

  it("opens the page with «Primer congreso virtual» and the line with a capital, without «de»", () => {
    expect(FRANJA_TITULO).toBe("Primer congreso virtual");
    expect(boldParts(FRANJA_LINEA)).toEqual([
      { text: "Mentalidad, dinero y marketing para ", bold: false },
      { text: "manicuristas", bold: true },
    ]);
  });

  it("leaves text without marks as it is", () => {
    expect(boldParts("Congreso virtual")).toEqual([{ text: "Congreso virtual", bold: false }]);
    expect(boldParts("**todo**")).toEqual([{ text: "todo", bold: true }]);
  });
});
