import { describe, expect, it } from "vitest";
import { SOURCE_DEFINITIONS } from "@/lib/search/sources/definitions";
import {
  UFES_REPOSITORIO_API_URL,
  parseUfesRepositorioObject,
  parseUfesRepositorioResponse,
  ufesRepositorioAdapter,
} from "@/lib/search/sources/ufes-repositorio";
import { fetchSpy, makeContext, makeCriteria } from "./helpers";

function entry(value: string, language = "pt_BR") {
  return { value, language, authority: null, confidence: -1, place: 0 };
}

function item(
  uuid: string,
  handle: string,
  metadata: Record<string, unknown>,
  type = "item",
) {
  return {
    hitHighlights: {},
    type,
    _embedded: {
      indexableObject: {
        uuid,
        handle,
        name: "Registro",
        type: "item",
        metadata,
      },
    },
  };
}

const thesisMetadata = {
  "dc.title": [entry("Práticas educativas inclusivas de ensino-aprendizagem")],
  "dc.creator": [entry("Moreira, Eliene Guimarães")],
  "dc.date.issued": [entry("2024-12-19")],
  "dc.description.resumo": [
    entry(
      "O tema da pesquisa é práticas educativas inclusivas por meio de tecnologia assistiva.",
    ),
  ],
  "dc.description.abstract": [
    entry("The central theme of the research is inclusive educational practices."),
  ],
  "dc.subject": [
    entry("Práticas inclusivas"),
    entry("Tecnologia assistiva"),
    entry("Educação especial"),
  ],
  "dc.publisher.program": [
    entry("Programa de Pós-Graduação de Mestrado Profissional em Educação"),
  ],
  "dc.identifier.uri": [entry("http://repositorio.ufes.br/handle/10/18342")],
  "dc.language.iso": [entry("por")],
  "dc.type": [entry("masterThesis")],
};

const articleMetadata = {
  "dc.title": [entry("Risco de infecção tuberculosa em agentes comunitários")],
  "dcterms.creator": [
    entry("Moreira, Tiago Ricardo"),
    entry("Zandonade, Eliana"),
  ],
  "dcterms.issued": [entry("2010-04")],
  "dcterms.abstract": [
    entry("Objetivo: estimar o risco de infecção tuberculosa.", "pt_BR"),
    entry("ABSTRACT: Objective: estimate the risk of tuberculosis infection.", "eng"),
  ],
  "dcterms.subject": [
    entry("Tuberculose"),
    entry("Agentes comunitários de saúde"),
  ],
  "bibo.journal": [entry("Revista de Saúde Pública")],
  "dc.publisher": [entry("Faculdade de Saúde Pública da Universidade de São Paulo")],
  "dc.identifier.doi": [entry("https://doi.org/10.1590/S0034-89102010000200014")],
  "dc.identifier.uri": [entry("http://repositorio.ufes.br/handle/10/748")],
  "dc.language.iso": [entry("por")],
  "dc.type": [entry("article")],
};

const payload = {
  _embedded: {
    searchResult: {
      page: { number: 0, size: 24, totalPages: 1, totalElements: 4 },
      _embedded: {
        objects: [
          item("uuid-tese", "10/18342", thesisMetadata),
          item("uuid-artigo", "10/748", articleMetadata),
          item("uuid-livro", "10/999", {
            "dc.title": [entry("Livro sem tipo suportado")],
            "dc.type": [entry("book")],
          }),
          item("uuid-sem-titulo", "10/1000", {
            "dc.type": [entry("doctoralThesis")],
          }),
        ],
      },
    },
  },
};

describe("parseUfesRepositorioObject", () => {
  it("mapeia tese com resumo em português, programa e link do handle", () => {
    const publication = parseUfesRepositorioObject(payload._embedded.searchResult._embedded.objects[0]);

    expect(publication).toEqual({
      id: "ufes-repositorio:uuid-tese",
      source: "ufes-repositorio",
      title: "Práticas educativas inclusivas de ensino-aprendizagem",
      authors: ["Moreira, Eliene Guimarães"],
      year: 2024,
      venue: "Programa de Pós-Graduação de Mestrado Profissional em Educação",
      type: "thesis",
      abstract:
        "O tema da pesquisa é práticas educativas inclusivas por meio de tecnologia assistiva.",
      keywords: ["Práticas inclusivas", "Tecnologia assistiva", "Educação especial"],
      doi: null,
      url: "https://repositorio.ufes.br/handle/10/18342",
      language: "pt",
    });
  });

  it("mapeia artigo com metadados dcterms, DOI normalizado e periódico", () => {
    const publication = parseUfesRepositorioObject(payload._embedded.searchResult._embedded.objects[1]);

    expect(publication).toMatchObject({
      id: "ufes-repositorio:uuid-artigo",
      source: "ufes-repositorio",
      title: "Risco de infecção tuberculosa em agentes comunitários",
      authors: ["Moreira, Tiago Ricardo", "Zandonade, Eliana"],
      year: 2010,
      venue: "Revista de Saúde Pública",
      type: "article",
      abstract: "Objetivo: estimar o risco de infecção tuberculosa.",
      keywords: ["Tuberculose", "Agentes comunitários de saúde"],
      doi: "10.1590/s0034-89102010000200014",
      url: "https://repositorio.ufes.br/handle/10/748",
      language: "pt",
    });
  });

  it("ignora tipos não suportados e registros incompletos", () => {
    const objects = payload._embedded.searchResult._embedded.objects;

    expect(parseUfesRepositorioObject(objects[2])).toBeNull();
    expect(parseUfesRepositorioObject(objects[3])).toBeNull();
    expect(parseUfesRepositorioObject({})).toBeNull();
    expect(parseUfesRepositorioResponse(payload)).toHaveLength(2);
  });

  it("usa URL de item por uuid quando não há handle e aceita monografia como tese", () => {
    const publication = parseUfesRepositorioObject(
      item("uuid-tcc", "", {
        "dc.title": [entry("História da educação inclusiva")],
        "dc.date.issued": [entry("2024")],
        "dc.type": [entry("bachelorThesis")],
      }),
    );

    expect(publication).toMatchObject({
      id: "ufes-repositorio:uuid-tcc",
      type: "thesis",
      year: 2024,
      venue: null,
      url: "https://repositorio.ufes.br/items/uuid-tcc",
    });
  });
});

describe("registro de fontes", () => {
  it("expõe o Repositório UFES para artigos e teses", () => {
    expect(SOURCE_DEFINITIONS).toHaveLength(7);
    const source = SOURCE_DEFINITIONS.find(
      (definition) => definition.id === "ufes-repositorio",
    );
    expect(source).toMatchObject({
      name: "Repositório UFES",
      integration: "api",
      supportedTypes: ["article", "thesis"],
    });
    expect(source?.searchUrl("educação inclusiva")).toBe(
      "https://repositorio.ufes.br/search?query=educa%C3%A7%C3%A3o%20inclusiva",
    );
  });
});

describe("ufesRepositorioAdapter", () => {
  it("consulta a API do DSpace e devolve os registros suportados", async () => {
    const story = fetchSpy(payload);
    const result = await ufesRepositorioAdapter.search(
      makeContext("educação inclusiva", {
        fetchImpl: story.fetchImpl,
        limit: 12,
        criteria: makeCriteria({
          query: "educação inclusiva",
          sources: ["ufes-repositorio"],
        }),
      }),
    );

    expect(story.calls).toHaveLength(1);
    const called = new URL(story.calls[0]?.url ?? "");
    expect(`${called.origin}${called.pathname}`).toBe(UFES_REPOSITORIO_API_URL);
    expect(called.searchParams.get("query")).toBe("educação inclusiva");
    expect(called.searchParams.get("size")).toBe("24");
    expect(result.state).toBe("live");
    expect(result.message).toContain("Repositório Institucional da UFES");
    expect(result.publications.map((publication) => publication.id)).toEqual([
      "ufes-repositorio:uuid-tese",
      "ufes-repositorio:uuid-artigo",
    ]);
  });

  it("pede o filtro de tipo na consulta ao DSpace e ainda filtra o resultado", async () => {
    const story = fetchSpy(payload);
    const result = await ufesRepositorioAdapter.search(
      makeContext("educação inclusiva", {
        fetchImpl: story.fetchImpl,
        limit: 12,
        criteria: makeCriteria({
          query: "educação inclusiva",
          type: "article",
          sources: ["ufes-repositorio"],
        }),
      }),
    );

    const called = new URL(story.calls[0]?.url ?? "");
    expect(called.searchParams.get("query")).toBe(
      "(educação inclusiva) AND dc.type:article",
    );
    expect(called.searchParams.get("size")).toBe("24");
    expect(result.publications.map((publication) => publication.id)).toEqual([
      "ufes-repositorio:uuid-artigo",
    ]);
  });

  it("restringe a busca a teses e dissertações quando esse tipo é pedido", async () => {
    const story = fetchSpy(payload);
    const result = await ufesRepositorioAdapter.search(
      makeContext("educação inclusiva", {
        fetchImpl: story.fetchImpl,
        limit: 12,
        criteria: makeCriteria({
          query: "educação inclusiva",
          type: "thesis",
          sources: ["ufes-repositorio"],
        }),
      }),
    );

    const called = new URL(story.calls[0]?.url ?? "");
    expect(called.searchParams.get("query")).toBe(
      "(educação inclusiva) AND (dc.type:masterThesis OR dc.type:doctoralThesis OR dc.type:bachelorThesis)",
    );
    expect(result.publications.map((publication) => publication.id)).toEqual([
      "ufes-repositorio:uuid-tese",
    ]);
  });

  it("devolve vazio quando não há registros suportados", async () => {
    const story = fetchSpy({
      _embedded: { searchResult: { _embedded: { objects: [] } } },
    });
    const result = await ufesRepositorioAdapter.search(
      makeContext("tema sem retorno", { fetchImpl: story.fetchImpl }),
    );

    expect(result.state).toBe("empty");
    expect(result.publications).toEqual([]);
    expect(result.message).toContain("Nenhuma publicação encontrada");
  });

  it("propaga falha de HTTP para o serviço isolar a fonte", async () => {
    const story = fetchSpy({}, 500);
    await expect(
      ufesRepositorioAdapter.search(
        makeContext("educação inclusiva", { fetchImpl: story.fetchImpl }),
      ),
    ).rejects.toThrow("HTTP 500");
  });
});
