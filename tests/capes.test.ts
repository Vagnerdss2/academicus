import { describe, expect, it } from "vitest";
import {
  capesAdapter,
  parseCapesResponse,
} from "@/lib/search/sources/capes";
import { makeContext, textFetchSpy } from "./helpers";

const html = `
<html><body>
<script>
const itens = [
  {
    type: "article",
    vse_key: "https://periodicos.capes:80/W3112187883/",
    id: "W3112187883",
    title: "Limites e desafios da educação inclusiva no campo",
    autor: "Ana Silva, Bruno Souza",
    resource_title: "Revista Brasileira de Educação do Campo",
    publish_year: "2020",
    doi: "10.20873/uft.rbec.e10660",
    publisher: "Fundação Universidade Federal do Tocantins"
  },
  {
    type: "article",
    id: "W456",
    title: "Práticas inclusivas na escola pública",
    autor: "Carla Dias",
    resource_title: "Cadernos de Pesquisa",
    publish_year: "2018",
    doi: ""
  },
  {
    type: "book",
    id: "B1",
    title: "Livro fora do escopo",
    publish_year: "2021"
  }
];
</script>
</body></html>
`;

describe("parseCapesResponse", () => {
  it("extrai artigos do Portal de Periódicos da CAPES", () => {
    const publications = parseCapesResponse(html);

    expect(publications).toHaveLength(2);
    expect(publications[0]).toMatchObject({
      id: "capes:W3112187883",
      source: "capes",
      title: "Limites e desafios da educação inclusiva no campo",
      authors: ["Ana Silva", "Bruno Souza"],
      year: 2020,
      venue: "Revista Brasileira de Educação do Campo",
      type: "article",
      doi: "10.20873/uft.rbec.e10660",
      url: "https://doi.org/10.20873/uft.rbec.e10660",
    });
  });

  it("usa a busca do portal como link quando não há DOI", () => {
    const publications = parseCapesResponse(html);

    expect(publications[1]?.doi).toBeNull();
    expect(publications[1]?.url).toBe(
      `https://www.periodicos.capes.gov.br/index.php/acervo/buscador.html?q=${encodeURIComponent("Práticas inclusivas na escola pública")}`,
    );
  });

  it("retorna vazio quando o bloco de itens não existe", () => {
    expect(parseCapesResponse("<html><body>Sem resultados</body></html>")).toEqual(
      [],
    );
  });
});

describe("capesAdapter", () => {
  it("consulta a busca do portal com user-agent de navegador e respeita o limite", async () => {
    const spy = textFetchSpy(html);
    const result = await capesAdapter.search(
      makeContext("educação inclusiva", {
        fetchImpl: spy.fetchImpl,
        limit: 1,
      }),
    );

    expect(spy.calls).toHaveLength(1);
    const url = new URL(spy.calls[0]?.url ?? "");
    expect(url.hostname).toBe("www.periodicos.capes.gov.br");
    expect(url.searchParams.get("q")).toBe("educação inclusiva");
    expect(
      new Headers(spy.calls[0]?.init?.headers).get("User-Agent"),
    ).toContain("Mozilla/5.0");
    expect(result.state).toBe("live");
    expect(result.publications).toHaveLength(1);
  });

  it("informa estado vazio quando não há itens", async () => {
    const spy = textFetchSpy("<html><script>const itens = [];</script></html>");
    const result = await capesAdapter.search(
      makeContext("tema sem resultados", { fetchImpl: spy.fetchImpl }),
    );

    expect(result.state).toBe("empty");
    expect(result.publications).toEqual([]);
  });
});
