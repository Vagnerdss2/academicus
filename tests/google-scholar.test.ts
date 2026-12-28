import { describe, expect, it } from "vitest";
import {
  googleScholarAdapter,
  parseGoogleScholarResponse,
} from "@/lib/search/sources/google-scholar";
import { fetchSpy, makeContext } from "./helpers";

const payload = {
  organic_results: [
    {
      title: "Educação inclusiva na escola pública",
      link: "https://exemplo.org/artigo",
      snippet: "O artigo discute a educação inclusiva na escola pública.",
      publication_info: {
        summary:
          "Ana Silva, Bruno Souza - Revista Brasileira de Educação, 2020 - scielo.br",
        authors: [{ name: "Ana Silva" }, { name: "Bruno Souza" }],
      },
    },
    {
      title: "Tese: Educação inclusiva e formação docente",
      link: "https://repositorio.ufx.br/tese",
      snippet: "Dissertação sobre formação docente e inclusão.",
      publication_info: {
        summary:
          "Maria Oliveira - Universidade Federal X, 2019 - repositorio.ufx.br",
      },
    },
    {
      title: "Link inválido",
      link: "javascript:alert(1)",
    },
  ],
};

describe("parseGoogleScholarResponse", () => {
  it("distingue artigo e tese e extrai metadados resumidos", () => {
    const publications = parseGoogleScholarResponse(payload);

    expect(publications).toHaveLength(2);
    expect(publications[0]).toMatchObject({
      source: "google-scholar",
      title: "Educação inclusiva na escola pública",
      authors: ["Ana Silva", "Bruno Souza"],
      venue: "Revista Brasileira de Educação",
      year: 2020,
      type: "article",
      url: "https://exemplo.org/artigo",
    });
    expect(publications[1]).toMatchObject({
      source: "google-scholar",
      title: "Tese: Educação inclusiva e formação docente",
      authors: ["Maria Oliveira"],
      venue: "Universidade Federal X",
      year: 2019,
      type: "thesis",
    });
  });
});

describe("googleScholarAdapter", () => {
  it("pede a chave quando SERPAPI_API_KEY não está configurada", async () => {
    const result = await googleScholarAdapter.search(
      makeContext("educação inclusiva"),
    );

    expect(result.state).toBe("needs-key");
    expect(result.publications).toEqual([]);
  });

  it("consulta o SerpAPI quando configurado", async () => {
    const spy = fetchSpy(payload);
    const result = await googleScholarAdapter.search(
      makeContext("educação inclusiva", {
        fetchImpl: spy.fetchImpl,
        env: { SERPAPI_API_KEY: "chave-teste" },
        limit: 6,
      }),
    );

    expect(spy.calls).toHaveLength(1);
    const url = new URL(spy.calls[0]?.url ?? "");
    expect(url.hostname).toBe("serpapi.com");
    expect(url.searchParams.get("engine")).toBe("google_scholar");
    expect(url.searchParams.get("q")).toBe("educação inclusiva");
    expect(url.searchParams.get("num")).toBe("6");
    expect(url.searchParams.get("api_key")).toBe("chave-teste");
    expect(result.state).toBe("live");
    expect(result.publications).toHaveLength(2);
  });
});
