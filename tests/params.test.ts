import { describe, expect, it } from "vitest";
import {
  MAX_QUERY_LENGTH,
  criteriaToSearchParams,
  parseSearchCriteria,
  recordToSearchParams,
} from "@/lib/search/params";
import { SOURCE_IDS } from "@/lib/search/types";
import { makeCriteria } from "./helpers";

describe("parseSearchCriteria", () => {
  it("usa padrões seguros: todas as fontes, todos os tipos e modo precisão", () => {
    const criteria = parseSearchCriteria(
      new URLSearchParams("q=educa%C3%A7%C3%A3o+inclusiva"),
    );

    expect(criteria.query).toBe("educação inclusiva");
    expect(criteria.type).toBe("all");
    expect(criteria.sources).toEqual([...SOURCE_IDS]);
    expect(criteria.strict).toBe(true);
    expect(criteria.yearFrom).toBeNull();
    expect(criteria.yearTo).toBeNull();
    expect(criteria.sort).toBe("relevance");
  });

  it("lê a ordenação escolhida e cai na relevância para valor inválido", () => {
    for (const sort of ["relevance", "date", "source", "type"] as const) {
      expect(
        parseSearchCriteria(new URLSearchParams(`q=tema&sort=${sort}`)).sort,
      ).toBe(sort);
    }
    expect(
      parseSearchCriteria(new URLSearchParams("q=tema&sort=nada")).sort,
    ).toBe("relevance");
  });

  it("lê fontes explícitas e distingue seleção vazia", () => {
    const explicit = parseSearchCriteria(
      new URLSearchParams("q=tema&source=bdtd&source=scielo"),
    );
    const empty = parseSearchCriteria(
      new URLSearchParams("q=tema&filtered=1"),
    );

    expect(explicit.sources).toEqual(["bdtd", "scielo"]);
    expect(empty.sources).toEqual([]);
  });

  it("considera o último valor de strict enviado pelo formulário", () => {
    expect(
      parseSearchCriteria(new URLSearchParams("q=tema&strict=0&strict=1"))
        .strict,
    ).toBe(true);
    expect(
      parseSearchCriteria(new URLSearchParams("q=tema&strict=0")).strict,
    ).toBe(false);
    expect(parseSearchCriteria(new URLSearchParams("q=tema")).strict).toBe(
      true,
    );
  });

  it("inverte anos fora de ordem e ignora anos inválidos", () => {
    const swapped = parseSearchCriteria(
      new URLSearchParams("q=tema&from=2022&to=2018"),
    );
    const invalid = parseSearchCriteria(
      new URLSearchParams("q=tema&from=9999&to=abc"),
    );

    expect(swapped.yearFrom).toBe(2018);
    expect(swapped.yearTo).toBe(2022);
    expect(invalid.yearFrom).toBeNull();
    expect(invalid.yearTo).toBeNull();
  });

  it("limita o tamanho da consulta", () => {
    const longQuery = "a".repeat(MAX_QUERY_LENGTH + 40);
    const criteria = parseSearchCriteria(
      new URLSearchParams({ q: longQuery }),
    );

    expect(criteria.query).toHaveLength(MAX_QUERY_LENGTH);
  });
});

describe("criteriaToSearchParams", () => {
  it("faz ida e volta com fontes padrão sem parâmetros desnecessários", () => {
    const criteria = makeCriteria({ query: "letramento" });
    const params = criteriaToSearchParams(criteria);
    const roundTrip = parseSearchCriteria(params);

    expect(params.get("q")).toBe("letramento");
    expect(params.get("strict")).toBe("1");
    expect(params.getAll("source")).toEqual([]);
    expect(params.get("filtered")).toBeNull();
    expect(roundTrip).toEqual(criteria);
  });

  it("preserva filtros, fontes vazias e modo precisão desligado", () => {
    const criteria = makeCriteria({
      query: "formação docente",
      type: "thesis",
      sources: [],
      yearFrom: 2015,
      yearTo: 2024,
      strict: false,
    });
    const params = criteriaToSearchParams(criteria);
    const roundTrip = parseSearchCriteria(params);

    expect(params.get("filtered")).toBe("1");
    expect(params.get("strict")).toBe("0");
    expect(roundTrip).toEqual(criteria);
  });

  it("só inclui sort na URL quando não é a ordenação padrão", () => {
    const defaultParams = criteriaToSearchParams(makeCriteria({ query: "tema" }));
    expect(defaultParams.get("sort")).toBeNull();

    const byDate = makeCriteria({
      query: "tema",
      sort: "date",
      sources: ["scielo"],
      strict: false,
    });
    const params = criteriaToSearchParams(byDate);
    expect(params.get("sort")).toBe("date");
    expect(parseSearchCriteria(params)).toEqual(byDate);
  });
});

describe("recordToSearchParams", () => {
  it("converte arrays de searchParams do Next", () => {
    const params = recordToSearchParams({
      q: "tema",
      source: ["bdtd", "scielo"],
      ignored: undefined,
    });

    expect(params.get("q")).toBe("tema");
    expect(params.getAll("source")).toEqual(["bdtd", "scielo"]);
    expect(params.has("ignored")).toBe(false);
  });
});
