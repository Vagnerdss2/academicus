import { beforeEach, describe, expect, it } from "vitest";
import {
  SOURCE_DEFINITIONS,
} from "@/lib/search/sources/definitions";
import {
  clearUfesPpgeCache,
  parseUfesDetailPage,
  parseUfesListPage,
  parseUfesMaxPage,
  UFES_PPGE_LIST_URL,
  ufesPpgeAdapter,
} from "@/lib/search/sources/ufes-ppge";
import { makeContext } from "./helpers";

const page0Html = `
<html><body>
<table>
  <tbody>
    <tr class="odd">
      <td><a href="/pt-br/pos-graduacao/PPGE/detalhes-de-pessoal-discente?id=1">ANA SILVA</a></td>
      <td><i><a href="/pt-br/pos-graduacao/PPGE/detalhes-da-tese?id=101">EDUCAÇÃO INCLUSIVA<br />NA ESCOLA PÚBLICA</a></i></td>
      <td class="active">13/10/2026</td>
    </tr>
    <tr class="even">
      <td><a href="/pt-br/pos-graduacao/PPGE/detalhes-de-pessoal-discente?id=2">BRUNO SOUZA</a></td>
      <td><i><a href="/pt-br/pos-graduacao/PPGE/detalhes-da-tese?id=102">GESTÃO ESCOLAR E DEMOCRACIA</a></i></td>
      <td class="active">30/06/2025</td>
    </tr>
    <tr class="odd">
      <td>SEM LINK</td>
      <td>LINHA SEM TÍTULO</td>
      <td class="active">01/01/2020</td>
    </tr>
    <tr class="even">
      <td>EXTERNO</td>
      <td><i><a href="https://malicioso.example/detalhes-da-tese?id=999">FORA DO PPGE</a></i></td>
      <td class="active">01/01/2020</td>
    </tr>
  </tbody>
</table>
<div class="pager"><a href="?page=1">2</a></div>
</body></html>
`;

const page1Html = `
<html><body>
<table>
  <tbody>
    <tr class="odd">
      <td><a href="/pt-br/pos-graduacao/PPGE/detalhes-de-pessoal-discente?id=3">CARLA DIAS</a></td>
      <td><i><a href="/pt-br/pos-graduacao/PPGE/detalhes-da-tese?id=103">FORMAÇÃO DOCENTE E EDUCAÇÃO INCLUSIVA</a></i></td>
      <td class="active">29/05/2025</td>
    </tr>
  </tbody>
</table>
</body></html>
`;

const detail101Html = `
<html><body>
<h1 class="title token-title">EDUCAÇÃO INCLUSIVA NA ESCOLA PÚBLICA<br /></h1>
<p><span class="token-ufes continua">Nome:</span> <a href="/pt-br/pos-graduacao/PPGE/detalhes-de-pessoal-discente?id=1">ANA SILVA</a></p>
<p><span class="token-ufes continua">Data de publicação:</span> 13/10/2026</p>
<p><span class="token-ufes continua">Resumo:</span> Pesquisa sobre educação inclusiva<br />e formação de professores.</p>
<p><a href="https://repositorio.ufes.br/handle/10/12345">Acesso ao documento</a></p>
</body></html>
`;

const detail103Html = `
<html><body>
<p><span class="token-ufes continua">Resumo:</span> Formação docente e práticas inclusivas na escola.</p>
<p><a href="https://repositorio.ufes.br/handle/10/67890">Acesso ao documento</a></p>
</body></html>
`;

function ufesStory(detailFailure = false): {
  fetchImpl: typeof fetch;
  calls: string[];
} {
  const calls: string[] = [];
  const fetchImpl: typeof fetch = async (input) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    calls.push(url);

    let body = "";
    let status = 200;
    if (url === UFES_PPGE_LIST_URL) {
      body = page0Html;
    } else if (url === `${UFES_PPGE_LIST_URL}?page=1`) {
      body = page1Html;
    } else if (url.includes("detalhes-da-tese?id=101")) {
      if (detailFailure) {
        status = 500;
      } else {
        body = detail101Html;
      }
    } else if (url.includes("detalhes-da-tese?id=103")) {
      body = detail103Html;
    } else {
      status = 404;
    }

    return new Response(body, {
      status,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  };
  return { fetchImpl, calls };
}

describe("parseUfesListPage", () => {
  it("extrai autoria, título, ano e link do detalhe só do PPGE/UFES", () => {
    const entries = parseUfesListPage(page0Html);

    expect(entries).toHaveLength(2);
    expect(entries[0]).toEqual({
      id: "101",
      title: "EDUCAÇÃO INCLUSIVA NA ESCOLA PÚBLICA",
      author: "ANA SILVA",
      year: 2026,
      detailUrl:
        "https://educacao.ufes.br/pt-br/pos-graduacao/PPGE/detalhes-da-tese?id=101",
    });
    expect(entries[1]).toMatchObject({
      id: "102",
      title: "GESTÃO ESCOLAR E DEMOCRACIA",
      year: 2025,
    });
  });

  it("lê a última página da paginação e devolve zero sem paginação", () => {
    expect(
      parseUfesMaxPage(
        '<a href="?page=1">2</a><a href="?page=4">5</a>',
      ),
    ).toBe(4);
    expect(parseUfesMaxPage(page1Html)).toBe(0);
  });
});

describe("parseUfesDetailPage", () => {
  it("extrai resumo e link do documento no repositório da UFES", () => {
    expect(parseUfesDetailPage(detail101Html, "https://educacao.ufes.br/detalhe")).toEqual({
      abstract:
        "Pesquisa sobre educação inclusiva e formação de professores.",
      documentUrl: "https://repositorio.ufes.br/handle/10/12345",
    });
  });

  it("ignora link de documento fora da UFES e resumo ausente", () => {
    const html =
      '<p><a href="https://exemplo.org/doc">Acesso ao documento</a></p>';
    expect(parseUfesDetailPage(html, "https://educacao.ufes.br/detalhe")).toEqual({
      abstract: null,
      documentUrl: null,
    });
  });
});

describe("registro de fontes", () => {
  it("expõe PPGE/UFES para teses/dissertações e não expõe Scopus", () => {
    const ids = SOURCE_DEFINITIONS.map((source) => source.id);
    expect(ids).toContain("ufes-ppge");
    expect(ids).not.toContain("scopus");
    expect(SOURCE_DEFINITIONS).toHaveLength(6);
    expect(
      SOURCE_DEFINITIONS.find((source) => source.id === "ufes-ppge"),
    ).toMatchObject({
      name: "PPGE/UFES",
      integration: "api",
      supportedTypes: ["thesis"],
    });
  });
});

describe("ufesPpgeAdapter", () => {
  beforeEach(() => {
    clearUfesPpgeCache();
  });

  it("baixa as páginas, casa pelo título e busca resumo só dos candidatos", async () => {
    const story = ufesStory();
    const result = await ufesPpgeAdapter.search(
      makeContext("educação inclusiva", {
        fetchImpl: story.fetchImpl,
        limit: 5,
      }),
    );

    expect(story.calls).toContain(UFES_PPGE_LIST_URL);
    expect(story.calls).toContain(`${UFES_PPGE_LIST_URL}?page=1`);
    expect(story.calls.filter((url) => url.includes("detalhes-da-tese"))).toHaveLength(2);
    expect(result.state).toBe("live");
    expect(result.publications).toHaveLength(2);
    expect(result.publications[0]).toMatchObject({
      id: "ufes-ppge:101",
      source: "ufes-ppge",
      title: "EDUCAÇÃO INCLUSIVA NA ESCOLA PÚBLICA",
      authors: ["ANA SILVA"],
      year: 2026,
      venue: "PPGE/UFES",
      type: "thesis",
      abstract:
        "Pesquisa sobre educação inclusiva e formação de professores.",
      keywords: [],
      doi: null,
      url: "https://repositorio.ufes.br/handle/10/12345",
      language: "pt",
    });
    expect(result.publications[1]).toMatchObject({
      id: "ufes-ppge:103",
      title: "FORMAÇÃO DOCENTE E EDUCAÇÃO INCLUSIVA",
      authors: ["CARLA DIAS"],
      year: 2025,
    });
  });

  it("reutiliza o catálogo em cache e limpa o cache sob demanda", async () => {
    const story = ufesStory();
    const context = makeContext("educação inclusiva", {
      fetchImpl: story.fetchImpl,
      limit: 5,
    });

    await ufesPpgeAdapter.search(context);
    const callsAfterFirst = story.calls.length;
    await ufesPpgeAdapter.search(context);
    expect(story.calls.length).toBe(callsAfterFirst);

    clearUfesPpgeCache();
    await ufesPpgeAdapter.search(makeContext("gestão escolar", {
      fetchImpl: story.fetchImpl,
      limit: 5,
    }));
    expect(story.calls.length).toBeGreaterThan(callsAfterFirst);
  });

  it("devolve vazio quando nenhum título casa com a busca", async () => {
    const story = ufesStory();
    const result = await ufesPpgeAdapter.search(
      makeContext("astronomia", { fetchImpl: story.fetchImpl, limit: 5 }),
    );

    expect(result.state).toBe("empty");
    expect(result.publications).toEqual([]);
    expect(story.calls.some((url) => url.includes("detalhes-da-tese"))).toBe(false);
  });

  it("mantém o resultado da listagem quando a página de detalhe falha", async () => {
    const story = ufesStory(true);
    const result = await ufesPpgeAdapter.search(
      makeContext("educação inclusiva", { fetchImpl: story.fetchImpl, limit: 5 }),
    );

    expect(result.state).toBe("live");
    expect(
      result.publications.find(
        (publication) => publication.id === "ufes-ppge:101",
      ),
    ).toMatchObject({
      id: "ufes-ppge:101",
      abstract: null,
      url: "https://educacao.ufes.br/pt-br/pos-graduacao/PPGE/detalhes-da-tese?id=101",
    });
  });

  it("quando o modo precisão não casa todos os termos, devolve os parciais para o serviço filtrar", async () => {
    const story = ufesStory();
    const result = await ufesPpgeAdapter.search(
      makeContext("educação astronomia", {
        fetchImpl: story.fetchImpl,
        limit: 5,
      }),
    );

    expect(result.publications.map((publication) => publication.id)).toEqual([
      "ufes-ppge:101",
      "ufes-ppge:103",
    ]);
  });
});
