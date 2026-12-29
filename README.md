# Academicus

MVP de um aplicativo web para pesquisar publicações acadêmicas por tema, com foco em precisão para **artigos de revista** e **teses/dissertações**. A busca agrega fontes diferentes, mostra a origem de cada resultado e evidencia por que ele entrou no ranking.

## O que já funciona

- Busca por tema com frases entre aspas, exclusão de termos (`-termo`) e remoção de acentos/palavras vazias.
- Filtros por tipo de publicação (artigo ou tese/dissertação), intervalo de anos, fonte e **modo precisão** (exige todos os termos).
- Ranking por aderência: título tem mais peso que palavras-chave, resumo e metadados. A ordem pode ser trocada por **data** (mais recentes primeiro), **fonte** ou **tipo de publicação**.
- Deduplicação por DOI/título e indicação dos campos que casaram com a busca.
- Página de resultados renderizada no servidor (funciona sem JavaScript no cliente) e layout responsivo.
- API JSON em `/api/search`.
- Relatório por fonte: ao vivo, sem resultados, busca externa ou indisponível.
- Catálogo `/anped` com as 41 reuniões nacionais (1978–2023) e as 20 regionais (2018–2024) da ANPEd, com links para anais e sites oficiais.

## Fontes e integração

| Fonte | Como é consultada | Observação |
| --- | --- | --- |
| **BDTD** | Ao vivo — API pública VuFind | Teses e dissertações; inclui ano e resumo quando disponíveis |
| **SciELO** | Ao vivo — Crossref, prefixo `10.1590` | Artigos SciELO Brasil; não faz scraping do site |
| **CAPES (Periódicos)** | Ao vivo — página pública de busca do portal | Metadados dos artigos; texto completo conforme vínculo institucional |
| **ANPEd** | Ao vivo — busca dos anais | Trabalhos por GT; ano derivado da reunião; catálogo de reuniões nacionais e regionais em `/anped` |
| **PPGE/UFES** | Ao vivo — página pública de dissertações defendidas | Dissertações do Programa de Pós-Graduação em Educação da Ufes; sem chave |
| **Repositório UFES** | Ao vivo — API REST do DSpace 7 | Artigos, teses, dissertações e monografias de todos os cursos da UFES; sem chave |
| **Google Acadêmico** | Opcional — SerpAPI | Ativa com `SERPAPI_API_KEY`; sem chave vira link externo |

## Stack

- [Next.js 16](https://nextjs.org) (App Router, Cache Components / Partial Prerendering)
- React 19
- TypeScript estrito (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`)
- CSS global, sem framework de UI
- Vitest para testes unitários

## Rodando localmente

Requer Node.js 22+.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abra <http://localhost:3000>. A chave em `.env.local` é opcional; sem ela, o Google Acadêmico aparece como busca externa.

### Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run start` | Inicia o build de produção |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest em modo single-run |
| `npm run test:watch` | Vitest em modo watch |
| `npm run check` | `lint` → `typecheck` → `test` |

Para rodar um teste isolado:

```bash
npx vitest run tests/service.test.ts
```

## Variáveis de ambiente

Copie `.env.example` para `.env.local`:

| Variável | Uso |
| --- | --- |
| `SERPAPI_API_KEY` | Ativa a consulta ao vivo no Google Acadêmico via SerpAPI |

A fonte Scopus foi removida do projeto e não é mais consultada.

## API

`GET /api/search`

Parâmetros:

- `q` (obrigatório): tema da busca (máx. 200 caracteres)
- `type`: `all` (padrão), `article` ou `thesis`
- `source`: pode repetir ou usar vírgula; IDs: `capes`, `bdtd`, `anped`, `ufes-ppge`, `ufes-repositorio`, `scielo`, `google-scholar`. Omitir = todas
- `from` / `to`: ano mínimo/máximo
- `strict`: `1` (padrão) exige todos os termos; `0` aceita correspondência parcial
- `sort`: `relevance` (padrão), `date`, `source` ou `type`. Em `date`, publicações sem ano vão para o fim; em `source`, os resultados ficam agrupados na ordem das fontes e, dentro do grupo, por aderência; em `type`, artigos de revista vêm antes de teses/dissertações.

Exemplo:

```bash
curl "http://localhost:3000/api/search?q=educa%C3%A7%C3%A3o%20inclusiva&source=bdtd&source=scielo&sort=date"
```

A resposta inclui `query`, `parsed` (termos, frases e exclusões), `results`, `sources` (estado e mensagem de cada fonte), `meta` (com o `sort` aplicado) e `notice`.

## Como a precisão funciona

1. `src/lib/search/query.ts` normaliza a consulta, remove stop words, interpreta frases entre aspas e exclusões.
2. Os adapters em `src/lib/search/sources/` consultam cada fonte em paralelo; falhas ficam isoladas por fonte.
3. `src/lib/search/scoring.ts` pontua cada resultado por campo e aplica o modo precisão e os termos excluídos.
4. `src/lib/search/service.ts` deduplica por DOI ou título/ano, ordena conforme o `sort` escolhido (aderência por padrão, data, fonte ou tipo) e monta os relatórios de fonte.
5. A interface em `src/app/` é composta por Server Components; `/buscar` usa `Suspense` + `await io()` para manter o shell estático com Cache Components.

## Estrutura

```text
src/
  app/
    page.tsx              # página inicial
    buscar/page.tsx       # resultados (SSR/PPR)
    api/search/route.ts   # API JSON
    globals.css
  components/             # SearchBar, ResultCard, FilterPanel, SourceReports...
  lib/search/
    params.ts             # parsing dos parâmetros de busca
    query.ts              # parser da consulta
    scoring.ts            # ranking e modo precisão
    service.ts            # orquestração, dedupe e resposta
    types.ts
    sources/              # definições e adapters por fonte
tests/                    # testes unitários com fixtures e fetch falso
```

## Limitações do MVP

- Sem autenticação, histórico de buscas, favoritos ou exportação.
- A BDTD depende dos campos expostos pela API VuFind; nem todo registro traz resumo.
- A cobertura SciELO via Crossref cobre o prefixo `10.1590` (SciELO Brasil); periódicos SciELO com outros prefixos podem ficar de fora.
- O Google Acadêmico depende de chave própria e das cotas/termos de uso do SerpAPI; sem chave, não retorna resultados automáticos (o Google bloqueia scraping direto).
- CAPES, ANPEd e PPGE/UFES são consultadas por páginas públicas (HTML), que podem mudar de estrutura ou ficar lentas; a ANPEd costuma responder em ~8–10 s.
- O PPGE/UFES não tem busca por tema na listagem: o adapter baixa as 25 páginas de dissertações em paralelo, mantém o catálogo em cache de memória por 10 minutos e busca o detalhe (resumo e link do documento) só dos candidatos que casam pelo título.
- O Repositório UFES é consultado pela API pública do DSpace, que pode levar alguns segundos para responder; livros, relatórios técnicos e outros tipos fora de artigo e tese/dissertação são descartados.
- O catálogo de reuniões da ANPEd em `/anped` usa dados curados em `src/lib/anped/meetings.ts`, conferidos em 28/12/2026 nas páginas oficiais de reuniões nacionais e regionais e no portal `anais.anped.org.br/regionais/`. Ao atualizar, revisar também as contagens e os testes.
- Sem paginação: cada fonte retorna até 12 registros por consulta.

## Testes

Os testes em `tests/` cobrem parser de consulta, scoring, parâmetros, adapters (com respostas simuladas) e orquestração do serviço. Nenhum teste faz chamadas de rede reais.
