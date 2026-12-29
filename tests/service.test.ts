import { describe, expect, it, vi } from "vitest";
import { searchPublications } from "@/lib/search/service";
import { SOURCE_DEFINITION_BY_ID } from "@/lib/search/sources/definitions";
import type {
  AdapterOutput,
  SourceAdapter,
} from "@/lib/search/sources/types";
import type { PublicationDraft, SourceId } from "@/lib/search/types";
import {
  jsonFetch,
  makeCriteria,
  publicationForSource,
} from "./helpers";

function fakeAdapter(
  id: SourceId,
  output: AdapterOutput | (() => Promise<AdapterOutput>),
): SourceAdapter {
  return {
    definition: SOURCE_DEFINITION_BY_ID[id],
    search:
      typeof output === "function"
        ? output
        : () => Promise.resolve(output),
  };
}

const scieloArticle = publicationForSource("scielo", {
  id: "scielo:10.1590/abc",
  doi: "10.1590/abc",
  title: "Educação inclusiva na escola pública",
  year: 2020,
  keywords: ["educação inclusiva"],
  authors: ["Ana Silva"],
});

const scholarDuplicate = publicationForSource("google-scholar", {
  id: "google-scholar:dup",
  doi: "https://doi.org/10.1590/abc",
  title: "Educação inclusiva na escola pública",
  year: 2020,
  keywords: ["educação inclusiva"],
  authors: ["Ana Silva"],
});

const scholarUnique = publicationForSource("google-scholar", {
  id: "google-scholar:unico",
  doi: "10.1016/j.unico",
  title: "Educação inclusiva e tecnologias digitais",
  year: 2022,
  keywords: [],
  authors: ["Bruno Souza"],
});

const partialArticle = publicationForSource("scielo", {
  id: "scielo:parcial",
  doi: "10.1590/parcial",
  title: "Educação básica no Brasil",
  year: 2021,
  abstract: "Políticas educacionais em debate.",
  keywords: ["educação"],
  authors: ["Bruno Souza"],
});

function twoSources(
  scieloPublications = [scieloArticle, partialArticle],
  scholarPublications = [scholarDuplicate, scholarUnique],
): SourceAdapter[] {
  return [
    fakeAdapter("scielo", {
      publications: scieloPublications,
      state: "live",
      message: "SciELO ao vivo.",
    }),
    fakeAdapter("google-scholar", {
      publications: scholarPublications,
      state: "live",
      message: "Google Acadêmico ao vivo.",
    }),
  ];
}

describe("searchPublications", () => {
  it("agrega fontes, aplica precisão, deduplica por DOI e ordena por aderência", async () => {
    const response = await searchPublications(
      makeCriteria({ sources: ["scielo", "google-scholar"] }),
      {
        adapters: twoSources(),
        fetchImpl: jsonFetch({}),
        env: {},
        now: () => 1000,
      },
    );

    expect(response.results).toHaveLength(2);
    expect(response.results[0]?.id).toBe("scielo:10.1590/abc");
    expect(response.results[0]?.sources).toEqual(["scielo", "google-scholar"]);
    expect(response.results[1]?.id).toBe("google-scholar:unico");

    const scieloReport = response.sources.find((source) => source.id === "scielo");
    const scholarReport = response.sources.find(
      (source) => source.id === "google-scholar",
    );
    expect(scieloReport).toMatchObject({ state: "live", count: 1 });
    expect(scholarReport).toMatchObject({ state: "live", count: 2 });
    expect(response.meta.fetchedCount).toBe(4);
    expect(response.meta.returnedCount).toBe(2);
    expect(response.meta.elapsedMs).toBe(0);
    expect(response.notice).toBeNull();
  });

  it("sem modo precisão, mantém resultados com correspondência parcial", async () => {
    const response = await searchPublications(
      makeCriteria({ sources: ["scielo", "google-scholar"], strict: false }),
      {
        adapters: twoSources(),
        fetchImpl: jsonFetch({}),
        env: {},
      },
    );

    expect(response.results).toHaveLength(3);
    const partial = response.results.find(
      (publication) => publication.id === "scielo:parcial",
    );
    expect(partial?.matchedTerms).toEqual(["educacao"]);
    expect(response.meta.returnedCount).toBe(3);
  });

  it("avisa quando o modo precisão elimina todos os resultados", async () => {
    const response = await searchPublications(
      makeCriteria({ sources: ["scielo"] }),
      {
        adapters: [fakeAdapter("scielo", {
          publications: [partialArticle],
          state: "live",
          message: "SciELO ao vivo.",
        })],
        fetchImpl: jsonFetch({}),
        env: {},
      },
    );

    expect(response.results).toEqual([]);
    expect(response.notice).toContain("Desative o modo precisão");
    expect(response.sources[0]).toMatchObject({
      id: "scielo",
      state: "empty",
      count: 0,
      message:
        "Há resultados na fonte, mas nenhum atendeu aos filtros de precisão.",
    });
  });

  it("pula fontes que não cobrem o tipo e aplica o filtro de ano", async () => {
    const scieloSearch = vi.fn(() =>
      Promise.resolve<AdapterOutput>({
        publications: [scieloArticle],
        state: "live",
        message: "SciELO ao vivo.",
      }),
    );
    const bdtdAdapter = fakeAdapter("bdtd", {
      publications: [
        publicationForSource("bdtd", {
          id: "bdtd:2020",
          title: "Educação inclusiva e formação docente",
          type: "thesis",
          year: 2020,
          venue: null,
          doi: null,
          url: "https://bdtd.ibict.br/vufind/Record/2020",
        }),
        publicationForSource("bdtd", {
          id: "bdtd:2018",
          title: "Educação inclusiva em 2018",
          type: "thesis",
          year: 2018,
          venue: null,
          doi: null,
          url: "https://bdtd.ibict.br/vufind/Record/2018",
        }),
        publicationForSource("bdtd", {
          id: "bdtd:sem-ano",
          title: "Educação inclusiva sem ano informado",
          type: "thesis",
          year: null,
          venue: null,
          doi: null,
          url: "https://bdtd.ibict.br/vufind/Record/sem-ano",
        }),
      ],
      state: "live",
      message: "BDTD ao vivo.",
    });

    const response = await searchPublications(
      makeCriteria({
        sources: ["scielo", "bdtd"],
        type: "thesis",
        yearFrom: 2019,
        yearTo: 2021,
      }),
      {
        adapters: [
          {
            definition: SOURCE_DEFINITION_BY_ID.scielo,
            search: scieloSearch,
          },
          bdtdAdapter,
        ],
        fetchImpl: jsonFetch({}),
        env: {},
      },
    );

    expect(scieloSearch).not.toHaveBeenCalled();
    expect(response.results).toHaveLength(1);
    expect(response.results[0]?.id).toBe("bdtd:2020");
    expect(response.sources.find((source) => source.id === "scielo")).toMatchObject({
      state: "skipped",
      count: 0,
    });
    expect(response.sources.find((source) => source.id === "bdtd")).toMatchObject({
      state: "live",
      count: 1,
    });
    expect(response.meta.fetchedCount).toBe(3);
  });

  it("isola falhas de uma fonte sem derrubar as demais", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await searchPublications(
      makeCriteria({ sources: ["scielo", "google-scholar"] }),
      {
        adapters: [
          fakeAdapter("scielo", () => Promise.reject(new Error("timeout"))),
          fakeAdapter("google-scholar", {
            publications: [scholarUnique],
            state: "live",
            message: "Google Acadêmico ao vivo.",
          }),
        ],
        fetchImpl: jsonFetch({}),
        env: {},
      },
    );

    expect(response.results).toHaveLength(1);
    expect(response.sources.find((source) => source.id === "scielo")).toMatchObject({
      state: "error",
      count: 0,
    });
    expect(
      response.sources.find((source) => source.id === "google-scholar"),
    ).toMatchObject({
      state: "live",
      count: 1,
    });
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it("preserva fontes externas e fontes que exigem chave", async () => {
    const response = await searchPublications(
      makeCriteria({ sources: ["capes", "google-scholar"] }),
      {
        adapters: [
          fakeAdapter("capes", {
            publications: [],
            state: "external",
            message: "Portal CAPES.",
          }),
          fakeAdapter("google-scholar", {
            publications: [],
            state: "needs-key",
            message: "Configure SERPAPI_API_KEY.",
          }),
        ],
        fetchImpl: jsonFetch({}),
        env: {},
        now: () => 500,
      },
    );

    expect(response.results).toEqual([]);
    expect(response.sources.map(({ id, state, count }) => ({ id, state, count }))).toEqual([
      { id: "capes", state: "external", count: 0 },
      { id: "google-scholar", state: "needs-key", count: 0 },
    ]);
    expect(response.notice).toBeNull();
  });

  it("orienta quando nenhuma fonte foi selecionada", async () => {
    const response = await searchPublications(
      makeCriteria({ sources: [] }),
      { adapters: [], fetchImpl: jsonFetch({}), env: {} },
    );

    expect(response.results).toEqual([]);
    expect(response.sources).toEqual([]);
    expect(response.notice).toContain("Selecione ao menos uma fonte");
    expect(response.meta.sourcesRequested).toEqual([]);
    expect(response.meta.sort).toBe("relevance");
  });

  it("mantém as fontes do resultado na ordem canônica mesmo com pedido invertido", async () => {
    const response = await searchPublications(
      makeCriteria({
        sources: ["google-scholar", "scielo"],
        sort: "source",
      }),
      {
        adapters: twoSources(),
        fetchImpl: jsonFetch({}),
        env: {},
      },
    );

    expect(response.results).toHaveLength(2);
    const merged = response.results.find((publication) =>
      publication.doi?.endsWith("10.1590/abc"),
    );
    expect(merged?.sources).toEqual(["scielo", "google-scholar"]);
    expect(response.results[0]?.sources[0]).toBe("scielo");
    expect(response.results[1]?.sources[0]).toBe("google-scholar");
  });
});

function sortingSources(): SourceAdapter[] {
  const live = (publications: PublicationDraft[]): AdapterOutput => ({
    publications,
    state: "live",
    message: "Ao vivo.",
  });

  return [
    fakeAdapter(
      "bdtd",
      live([
        publicationForSource("bdtd", {
          id: "bdtd:2022",
          doi: null,
          title: "Educação inclusiva: dissertação de 2022",
          year: 2022,
          venue: null,
          abstract: null,
          url: "https://bdtd.ibict.br/vufind/Record/2022",
          keywords: ["educação inclusiva"],
          type: "thesis",
        }),
        publicationForSource("bdtd", {
          id: "bdtd:sem-ano",
          doi: null,
          title: "Educação inclusiva: dissertação sem ano",
          year: null,
          venue: null,
          abstract: null,
          url: "https://bdtd.ibict.br/vufind/Record/sem-ano",
          keywords: [],
          type: "thesis",
        }),
      ]),
    ),
    fakeAdapter(
      "anped",
      live([
        publicationForSource("anped", {
          id: "anped:2021",
          doi: null,
          title: "Educação inclusiva: trabalho da ANPEd de 2021",
          year: 2021,
          venue: "Anais da ANPEd",
          abstract: null,
          url: "https://anais.anped.org.br/node/2021",
          keywords: [],
          type: "article",
        }),
      ]),
    ),
    fakeAdapter(
      "scielo",
      live([
        publicationForSource("scielo", {
          id: "scielo:2019",
          doi: "10.1590/2019",
          title: "Educação inclusiva: artigo de 2019",
          year: 2019,
          venue: null,
          abstract: null,
          keywords: ["educação inclusiva"],
          type: "article",
        }),
        publicationForSource("scielo", {
          id: "scielo:2024",
          doi: "10.1590/2024",
          title: "Educação inclusiva: artigo de 2024",
          year: 2024,
          venue: null,
          abstract: null,
          keywords: [],
          type: "article",
        }),
      ]),
    ),
  ];
}

async function sortedIds(sort: "relevance" | "date" | "source" | "type") {
  const response = await searchPublications(
    makeCriteria({
      query: "educação inclusiva",
      sources: ["bdtd", "anped", "scielo"],
      sort,
    }),
    {
      adapters: sortingSources(),
      fetchImpl: jsonFetch({}),
      env: {},
    },
  );
  return {
    ids: response.results.map((publication) => publication.id),
    metaSort: response.meta.sort,
  };
}

describe("ordenação dos resultados", () => {
  it("data coloca as publicações mais recentes primeiro e as sem ano no fim", async () => {
    const { ids, metaSort } = await sortedIds("date");
    expect(metaSort).toBe("date");
    expect(ids).toEqual([
      "scielo:2024",
      "bdtd:2022",
      "anped:2021",
      "scielo:2019",
      "bdtd:sem-ano",
    ]);
  });

  it("fonte agrupa na ordem das fontes e mantém a aderência dentro do grupo", async () => {
    const { ids, metaSort } = await sortedIds("source");
    expect(metaSort).toBe("source");
    expect(ids).toEqual([
      "bdtd:2022",
      "bdtd:sem-ano",
      "anped:2021",
      "scielo:2019",
      "scielo:2024",
    ]);
  });

  it("tipo coloca artigos de revista antes de teses e dissertações", async () => {
    const { ids, metaSort } = await sortedIds("type");
    expect(metaSort).toBe("type");
    expect(ids).toEqual([
      "scielo:2019",
      "scielo:2024",
      "anped:2021",
      "bdtd:2022",
      "bdtd:sem-ano",
    ]);
  });

  it("relevância continua sendo o padrão", async () => {
    const { ids, metaSort } = await sortedIds("relevance");
    expect(metaSort).toBe("relevance");
    expect(ids).toEqual([
      "bdtd:2022",
      "scielo:2019",
      "scielo:2024",
      "anped:2021",
      "bdtd:sem-ano",
    ]);
  });
});
