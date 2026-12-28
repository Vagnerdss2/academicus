import { describe, expect, it } from "vitest";
import {
  parseScieloResponse,
  scieloAdapter,
} from "@/lib/search/sources/scielo";
import { fetchSpy, makeContext, makeCriteria } from "./helpers";

const payload = {
  status: "ok",
  "message-type": "work-list",
  message: {
    items: [
      {
        DOI: "10.1590/abc123",
        title: ["Educação inclusiva: um direito"],
        author: [
          { given: "Ana", family: "Silva" },
          { name: "Instituto de Pesquisa" },
        ],
        issued: { "date-parts": [[2019, 4]] },
        "container-title": ["Revista Brasileira de Educação"],
        type: "journal-article",
        URL: "https://doi.org/10.1590/abc123",
        abstract:
          "<jats:p>Discute a educação inclusiva &amp; a escola pública.</jats:p>",
        subject: ["Educação", "Educação"],
      },
      {
        DOI: "10.1590/sem-titulo",
        title: [],
      },
    ],
  },
};

describe("parseScieloResponse", () => {
  it("converte metadados do Crossref e limpa o resumo JATS", () => {
    const publications = parseScieloResponse(payload);

    expect(publications).toHaveLength(1);
    expect(publications[0]).toMatchObject({
      id: "scielo:10.1590/abc123",
      source: "scielo",
      title: "Educação inclusiva: um direito",
      authors: ["Ana Silva", "Instituto de Pesquisa"],
      year: 2019,
      venue: "Revista Brasileira de Educação",
      type: "article",
      abstract: "Discute a educação inclusiva & a escola pública.",
      keywords: ["Educação"],
      doi: "10.1590/abc123",
      url: "https://doi.org/10.1590/abc123",
    });
  });
});

describe("scieloAdapter", () => {
  it("restringe a busca ao prefixo SciELO Brasil e aplica o intervalo de anos", async () => {
    const spy = fetchSpy(payload);
    const criteria = makeCriteria({
      query: "educação inclusiva",
      yearFrom: 2015,
      yearTo: 2020,
      sources: ["scielo"],
    });
    const result = await scieloAdapter.search(
      makeContext("educação inclusiva", {
        fetchImpl: spy.fetchImpl,
        limit: 9,
        criteria,
      }),
    );

    expect(spy.calls).toHaveLength(1);
    const url = new URL(spy.calls[0]?.url ?? "");
    expect(url.hostname).toBe("api.crossref.org");
    expect(url.searchParams.get("query.bibliographic")).toBe(
      "educação inclusiva",
    );
    expect(url.searchParams.get("rows")).toBe("9");
    expect(url.searchParams.get("filter")).toBe(
      "prefix:10.1590,type:journal-article,from-pub-date:2015-01-01,until-pub-date:2020-12-31",
    );
    expect(result.state).toBe("live");
    expect(result.publications).toHaveLength(1);
  });

  it("informa estado vazio sem itens no Crossref", async () => {
    const spy = fetchSpy({ message: { items: [] } });
    const result = await scieloAdapter.search(
      makeContext("tema sem retorno", { fetchImpl: spy.fetchImpl }),
    );

    expect(result.state).toBe("empty");
    expect(result.publications).toEqual([]);
  });
});
