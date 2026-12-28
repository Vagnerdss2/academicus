import { describe, expect, it } from "vitest";
import {
  bdtdAdapter,
  parseBdtdResponse,
} from "@/lib/search/sources/bdtd";
import { fetchSpy, makeContext } from "./helpers";

const payload = {
  resultCount: 2,
  records: [
    {
      id: "USP_123",
      title: "Educação inclusiva : um estudo de caso",
      authors: {
        primary: {
          "Silva, Ana Paula": { profile: [] },
        },
        secondary: [{ "Souza, Bruno": { profile: [] } }],
        corporate: [],
      },
      formats: ["masterThesis"],
      subjects: [
        ["CNPQ::CIENCIAS_HUMANAS::EDUCACAO"],
        ["Educação inclusiva"],
        ["Políticas públicas"],
      ],
      urls: [{ url: "https://teses.usp.br/exemplo", desc: "exemplo" }],
      languages: ["por"],
      publicationDates: ["2022"],
      summary: ["<jats:p>Resumo sobre educação inclusiva.</jats:p>"],
    },
    {
      id: "UNICAMP_456",
      title: "Formação docente e inclusão",
      authors: { primary: {}, secondary: [], corporate: [] },
      formats: ["doctoralThesis"],
      subjects: [],
      urls: [],
      languages: ["por"],
      publicationDates: [],
      summary: [],
    },
    { id: "", title: "Registro inválido" },
  ],
  status: "OK",
};

describe("parseBdtdResponse", () => {
  it("normaliza registros da BDTD para o modelo de publicação", () => {
    const publications = parseBdtdResponse(payload);

    expect(publications).toHaveLength(2);
    expect(publications[0]).toMatchObject({
      id: "bdtd:USP_123",
      source: "bdtd",
      title: "Educação inclusiva: um estudo de caso",
      authors: ["Silva, Ana Paula", "Souza, Bruno"],
      type: "thesis",
      year: 2022,
      abstract: "Resumo sobre educação inclusiva.",
      keywords: ["Educação inclusiva", "Políticas públicas"],
      url: "https://teses.usp.br/exemplo",
      language: "por",
    });
    expect(publications[1]).toMatchObject({
      url: "https://bdtd.ibict.br/vufind/Record/UNICAMP_456",
      year: null,
      abstract: null,
    });
  });
});

describe("bdtdAdapter", () => {
  it("consulta a API VuFind com o termo e o limite recebidos", async () => {
    const spy = fetchSpy(payload);
    const result = await bdtdAdapter.search(
      makeContext("educação inclusiva", {
        fetchImpl: spy.fetchImpl,
        limit: 7,
      }),
    );

    expect(spy.calls).toHaveLength(1);
    const url = new URL(spy.calls[0]?.url ?? "");
    expect(url.hostname).toBe("bdtd.ibict.br");
    expect(url.pathname).toBe("/vufind/api/v1/search");
    expect(url.searchParams.get("lookfor")).toBe("educação inclusiva");
    expect(url.searchParams.get("limit")).toBe("7");
    expect(url.searchParams.getAll("field[]")).toEqual(
      expect.arrayContaining(["id", "publicationDates", "summary"]),
    );
    expect(result.state).toBe("live");
    expect(result.publications).toHaveLength(2);
  });

  it("informa estado vazio quando a BDTD não retorna registros", async () => {
    const spy = fetchSpy({ resultCount: 0, records: [], status: "OK" });
    const result = await bdtdAdapter.search(
      makeContext("tema sem resultados", { fetchImpl: spy.fetchImpl }),
    );

    expect(result.state).toBe("empty");
    expect(result.publications).toEqual([]);
  });
});
