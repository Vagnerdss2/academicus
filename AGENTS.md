<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Academicus

## Projeto
Aplicativo web (pt-BR) para pesquisa de publicações acadêmicas por tema, com foco em resultados precisos para artigos de revista/periódicos e teses/dissertações. Artigos e teses são tipos distintos no modelo e nos filtros.

## Stack e comandos
Next.js 16.5 (App Router, Cache Components), React 19, TypeScript estrito, CSS global e Vitest.

- `npm run dev` / `npm run build` / `npm run start`
- `npm run check` → executa lint, depois typecheck, depois testes
- `npm test` / `npm run test:watch`; teste isolado: `npx vitest run tests/service.test.ts`
- `npm run typecheck` / `npm run lint`

## Fontes e integrações
- **BDTD** — ao vivo via API VuFind (`/vufind/api/v1/search`). Precisa enviar `field[]` explicitamente (`id`, `title`, `authors`, `formats`, `subjects`, `urls`, `languages`, `publicationDates`, `summary`); sem `id` os registros são descartados.
- **SciELO** — ao vivo via Crossref restrito a `prefix:10.1590` e `type:journal-article`. `search.scielo.org` tem desafio anti-bot e a ArticleMeta não tem busca por palavra-chave; não trocar por scraping.
- **CAPES** — ao vivo pela página pública de busca (`/index.php/acervo/buscador.html?q=...`), que embute os resultados em `const itens = [...]` (JSON5). Exige User-Agent de navegador (`BROWSER_USER_AGENT`) ou retorna 403. O adapter filtra apenas `type: article/review`; links usam DOI ou a busca do portal.
- **ANPEd** — ao vivo pela busca Drupal dos anais (`/search/node?keys=...`), lenta (~8–10 s; timeout 18 s). Parse por regex em `<li class="search-result">`, com allowlist de host `anais.anped.org.br`; ano derivado do número da reunião (`REUNION_YEARS`). O site não tem API e pode mudar o HTML. O catálogo `/anped` (dados em `src/lib/anped/meetings.ts`) lista as 41 reuniões nacionais e as 20 regionais com links oficiais, conferido em 28/12/2026; a busca de trabalhos ainda cobre os anais nacionais, e as regionais têm páginas próprias no portal de anais.
- **PPGE/UFES** — ao vivo pela página pública de dissertações defendidas (`/pt-br/pos-graduacao/PPGE/dissertações-defendidas`), sem chave. A listagem não tem busca por tema: o adapter baixa todas as páginas (`?page=N`) em paralelo com timeout de 15 s, faz cache em memória por 10 min (`clearUfesPpgeCache()` nos testes) e mantém apenas candidatos que casam pelo título; o detalhe de cada candidato traz o resumo e o link "Acesso ao documento" (`repositorio.ufes.br`). A listagem tem ~25 páginas/721 registros (nov/2026) e pode crescer; falha de detalhe não derruba o resultado da listagem.
- **Scopus** — removido do projeto a pedido do owner; não há fonte nem variável `SCOPUS_API_KEY`.
- **Google Acadêmico** — ao vivo via SerpAPI só com `SERPAPI_API_KEY`; sem chave retorna `needs-key`. O Google bloqueia scraping direto (desafio "Verifying...").

A chave do Google Acadêmico fica em `.env.local` (modelo em `.env.example`). Sem ela, o Google Acadêmico não retorna resultados automáticos. Não expor variáveis de ambiente no cliente.

## Pegadinhas do Next.js 16 neste projeto
- `next.config.ts` usa `cacheComponents: true` e `partialPrefetching: true`: não adicionar exports de segmento `runtime`/`dynamic` (não suportados).
- `/buscar` é Partial Prerender. O componente que lê `searchParams`/consulta fontes fica dentro de `<Suspense>` e chama `await io()` de `next/cache` antes de qualquer busca ou leitura de `Date.now()`. Sem isso o prerender corta os `fetch` e acusa `Date.now()` instável.
- Consulte `node_modules/next/dist/docs/` antes de mudar roteamento, Cache Components ou Route Handlers.
- O bloco `nextjs-agent-*` acima é mantido pelo CLI do Next; não apague ao editar este arquivo.

## Arquitetura
- `src/lib/search/`: pipeline puro — `params` → `query` (aspas, exclusão `-termo`) → `sources/*` (adapters com `definition` + `search`) → `scoring` (peso por campo, modo precisão) → `service` (paralelo, deduplicação por DOI/título, ordenação e relatórios de fonte).
- Adapters e links são registrados em `sources/index.ts`; metadados exibidos na UI ficam em `sources/definitions.ts`. Para nova fonte, atualizar `types.ts`, `definitions.ts`, adapter e `sources/index.ts`.
- `sources/http.ts` tem `fetchJson` e `fetchText` com timeout; `fetchText` é usado nos scrapers HTML de CAPES/ANPEd/PPGE/UFES. `json5` é a única dependência nova de parsing (não usar cheerio: a versão atual tem vulnerabilidades altas no audit).
- UI inteira em Server Components: `/` (vitrine), `/buscar` (formulário GET, filtros e resultados), `/anped` (catálogo de reuniões nacionais e regionais) e `GET /api/search` (JSON, `Cache-Control: no-store`). O filtro móvel usa `<details>` sem JS cliente; há sidebar desktop e detalhes móvel com `idPrefix` distinto.
- Testes em `tests/` usam fixtures e `fetch` falso; não fazem chamadas reais. Verificação ao vivo: subir o servidor e chamar `/api/search?q=educa%C3%A7%C3%A3o%20inclusiva` — CAPES/BDTD/ANPEd/SciELO/PPGE/UFES respondem ao vivo; o Google Acadêmico fica ao vivo com `SERPAPI_API_KEY` configurada e como busca externa sem ela.

## Convenções
- Interface e documentação em português (pt-BR); identificadores de código em inglês.
- A UI pública **não** menciona chave de API, Crossref, VuFind, SerpAPI, prefixos nem termos de integração. Esses detalhes ficam em README/AGENTS/código interno; para o usuário, fontes não automáticas aparecem apenas como "busca externa".
- Links externos sempre com `target="_blank"` e `rel="noopener noreferrer"`; URLs de fontes passam por validação `http(s)`.
- Evitar `any` e lógica de rede em componentes; manter a lógica de busca testável em `src/lib/search`.
