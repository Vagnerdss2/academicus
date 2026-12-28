import { describe, expect, it } from "vitest";
import {
  parseScopusResponse,
  scopusAdapter,
} from "@/lib/search/sources/scopus";
import { fetchSpy, makeContext } from "./helpers";

const payload = {
  "search-results": {
    entry: [
      {
        "dc:title": "Educação inclusiva e tecnologias digitais",
        author: [
          { authname: "Silva, Ana", "given-name": "Ana", surname: "Silva" },
          { authname: "Souza, Bruno" },
        ],
        "prism:publicationName": "Revista de Educação",
        "prism:coverDate": "2021-05-01",
        "prism:doi": "10.1016/j.exemplo.2021.01",
        eid: "2-s2.0-85100000001",
        "dc:language": "Portuguese",
        "dc:description": "<p>Resumo do artigo.</p>",
        authkeywords: {
          "author-keyword": [
            { $: "inclusive education" },
            { $: "technology" },
          ],
        },
        link: [{ "@href": "https://example.org/scopus" }],
      },
    ],
  },
};

describe("parseScopusResponse", () => {
  it("interpreta os campos da API Elsevier", () => {
    const publications = parseScopusResponse(payload);

    expect(publications).toHaveLength(1);
    expect(publications[0]).toMatchObject({
      id: "scopus:2-s2.0-85100000001",
      source: "scopus",
      title: "Educação inclusiva e tecnologias digitais",
      authors: ["Silva, Ana", "Souza, Bruno"],
      year: 2021,
      venue: "Revista de Educação",
      type: "article",
      abstract: "Resumo do artigo.",
      keywords: ["inclusive education", "technology"],
      doi: "10.1016/j.exemplo.2021.01",
      language: "Portuguese",
    });
    expect(publications[0]?.url).toContain("scopus.com/record/display.uri");
  });
});

describe("scopusAdapter", () => {
  it("pede a chave quando SCOPUS_API_KEY não está configurada", async () => {
    const result = await scopusAdapter.search(makeContext("educação inclusiva"));

    expect(result.state).toBe("needs-key");
    expect(result.publications).toEqual([]);
  });

  it("consulta a API com chave quando configurada", async () => {
    const spy = fetchSpy(payload);
    const result = await scopusAdapter.search(
      makeContext("educação inclusiva", {
        fetchImpl: spy.fetchImpl,
        env: { SCOPUS_API_KEY: "chave-teste" },
        limit: 4,
      }),
    );

    expect(spy.calls).toHaveLength(1);
    const url = new URL(spy.calls[0]?.url ?? "");
    expect(url.hostname).toBe("api.elsevier.com");
    expect(url.searchParams.get("query")).toBe(
      "TITLE-ABS-KEY(educação inclusiva)",
    );
    expect(url.searchParams.get("count")).toBe("4");
    expect(new Headers(spy.calls[0]?.init?.headers).get("X-ELS-APIKey")).toBe(
      "chave-teste",
    );
    expect(result.state).toBe("live");
    expect(result.publications).toHaveLength(1);
  });
});
