import { describe, expect, it } from "vitest";
import {
  anpedAdapter,
  parseAnpedResponse,
} from "@/lib/search/sources/anped";
import { makeContext, textFetchSpy } from "./helpers";

const html = `
<html><body>
<ul class="search-results node-results">
  <li class="search-result">
    <h3 class="title">
      <a href="https://anais.anped.org.br/41reuniao/trabalhos/atualidade-dos-estudos-comparados-em-educacao-inclusiva">A ATUALIDADE DOS ESTUDOS COMPARADOS EM EDUCAÇÃO INCLUSIVA</a>
    </h3>
    <div class="search-snippet-info">
      <p class="search-snippet">Grupo de Trabalho: GT15 - <strong>Educação</strong> Especial. Resumo sobre <strong>educação inclusiva</strong>.</p>
      <p class="search-info"><span class="username">anapaula</span> - 02/15/2024 - 10:08</p>
    </div>
  </li>
  <li class="search-result">
    <h3 class="title">
      <a href="https://anais.anped.org.br/39reuniao/trabalhos/formacao-cultural">FORMAÇÃO CULTURAL E EDUCAÇÃO INCLUSIVA</a>
    </h3>
    <div class="search-snippet-info">
      <p class="search-snippet">Resumo do trabalho.</p>
    </div>
  </li>
  <li class="search-result">
    <h3 class="title">
      <a href="https://exemplo-externo.org/spam">Link externo suspeito</a>
    </h3>
    <div class="search-snippet-info">
      <p class="search-snippet">educação inclusiva</p>
    </div>
  </li>
</ul>
</body></html>
`;

describe("parseAnpedResponse", () => {
  it("extrai títulos e resumos dos anais, ignorando links externos", () => {
    const publications = parseAnpedResponse(html);

    expect(publications).toHaveLength(2);
    expect(publications[0]).toMatchObject({
      source: "anped",
      title: "A ATUALIDADE DOS ESTUDOS COMPARADOS EM EDUCAÇÃO INCLUSIVA",
      type: "article",
      year: 2023,
      venue: "Anais da 41ª Reunião Nacional da ANPEd",
      abstract:
        "Grupo de Trabalho: GT15 - Educação Especial. Resumo sobre educação inclusiva.",
      language: "pt",
      url: "https://anais.anped.org.br/41reuniao/trabalhos/atualidade-dos-estudos-comparados-em-educacao-inclusiva",
    });
    expect(publications[0]?.id).toMatch(/^anped:/);
    expect(publications[1]).toMatchObject({
      year: 2019,
      venue: "Anais da 39ª Reunião Nacional da ANPEd",
    });
  });

  it("retorna vazio quando a página não tem resultados", () => {
    expect(parseAnpedResponse("<html><body>Nada</body></html>")).toEqual([]);
  });
});

describe("anpedAdapter", () => {
  it("consulta a busca dos anais e respeita o limite", async () => {
    const spy = textFetchSpy(html);
    const result = await anpedAdapter.search(
      makeContext("educação inclusiva", {
        fetchImpl: spy.fetchImpl,
        limit: 1,
      }),
    );

    expect(spy.calls).toHaveLength(1);
    const url = new URL(spy.calls[0]?.url ?? "");
    expect(url.hostname).toBe("anais.anped.org.br");
    expect(url.pathname).toBe("/search/node");
    expect(url.searchParams.get("keys")).toBe("educação inclusiva");
    expect(result.state).toBe("live");
    expect(result.publications).toHaveLength(1);
  });

  it("informa estado vazio quando a busca não retorna trabalhos", async () => {
    const spy = textFetchSpy("<html><body>Sem resultados</body></html>");
    const result = await anpedAdapter.search(
      makeContext("tema sem resultados", { fetchImpl: spy.fetchImpl }),
    );

    expect(result.state).toBe("empty");
    expect(result.publications).toEqual([]);
  });
});
