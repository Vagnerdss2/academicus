import { describe, expect, it } from "vitest";
import { parseQuery } from "@/lib/search/query";

describe("parseQuery", () => {
  it("normaliza acentos e remove palavras vazias dos termos", () => {
    const parsed = parseQuery("Educação inclusiva no Brasil");

    expect(parsed.terms).toEqual(["educacao", "inclusiva", "brasil"]);
    expect(parsed.phrases).toEqual([]);
    expect(parsed.excluded).toEqual([]);
    expect(parsed.isEmpty).toBe(false);
    expect(parsed.remoteQuery).toBe("Educação inclusiva no Brasil");
  });

  it("reconhece frases entre aspas e termos excluídos", () => {
    const parsed = parseQuery('"educação inclusiva" -exclusão');

    expect(parsed.terms).toEqual([]);
    expect(parsed.phrases).toEqual(["educacao inclusiva"]);
    expect(parsed.excluded).toEqual(["exclusao"]);
    expect(parsed.positiveUnits).toEqual(["educacao inclusiva"]);
    expect(parsed.remoteQuery).toBe("educação inclusiva");
    expect(parsed.isEmpty).toBe(false);
  });

  it("mantém frases excluídas fora da consulta remota", () => {
    const parsed = parseQuery(
      '"formação docente" -"educação a distância"',
    );

    expect(parsed.phrases).toEqual(["formacao docente"]);
    expect(parsed.excluded).toEqual(["educacao a distancia"]);
    expect(parsed.remoteQuery).toBe("formação docente");
  });

  it("usa palavras vazias como termos quando a busca só tem stop words", () => {
    const parsed = parseQuery("de para");

    expect(parsed.terms).toEqual(["de", "para"]);
    expect(parsed.isEmpty).toBe(false);
  });

  it("considera vazia uma consulta sem termos positivos", () => {
    const parsed = parseQuery('"!!!"');

    expect(parsed.isEmpty).toBe(true);
    expect(parsed.terms).toEqual([]);
    expect(parsed.phrases).toEqual([]);
  });
});
