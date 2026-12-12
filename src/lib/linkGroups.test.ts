import { describe, expect, it } from "vitest";
import { groupLinks } from "./linkGroups";

const t = (title: string) => ({ title });

describe("groupLinks", () => {
  const links = [
    t("Formulario inscripción Visitantes - Nail Fest Bogotá - 27 & 28 Febrero"),
    t("Expositores Confirmados - Nail Fest Bogotá 2027"),
    t("Consulta el Cronograma de Demostraciones Gratis - Nail Fest Bogotá 2027"),
    t("El lugar - Nail Fest Bogotá 2027"),
    t("Horarios Nail Fest Bogotá 2027"),
    t("Embajadores - Nail Fest Bogotá 2027"),
    t("Lista de Espera Expositores Nail Fest"),
    t("🔥 Lo que nadie te cuenta del negocio de uñas (YouTube)"),
    t("💅 Más que uñas: negocio, mentalidad y crecimiento (Spotify)"),
  ];
  it("drops what the page already says, groups the event's links and leaves the rest", () => {
    const g = groupLinks(links);
    expect(g.visit.map((l) => l.title.split(" ")[0])).toEqual(["Expositores", "Consulta", "Embajadores"]);
    expect(g.more.map((l) => l.title.split(" ")[0])).toEqual(["Lista", "🔥", "💅"]);
  });
});
