import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { FilterPanel } from "@/components/FilterPanel";
import { ResultCard } from "@/components/ResultCard";
import { ResultsSkeleton } from "@/components/ResultsSkeleton";
import { SearchBar } from "@/components/SearchBar";
import { SourceReports } from "@/components/SourceReports";
import { SORT_LABELS } from "@/lib/search/labels";
import {
  criteriaToSearchParams,
  parseSearchCriteria,
  recordToSearchParams,
} from "@/lib/search/params";
import { parseQuery } from "@/lib/search/query";
import { searchPublications } from "@/lib/search/service";
import { SOURCE_IDS, SORT_KEYS, type SortKey } from "@/lib/search/types";
import { POPULAR_THEMES } from "@/lib/themes";

export const metadata: Metadata = {
  title: "Busca",
  description:
    "Resultados de artigos de revista e teses/dissertações com filtros de precisão.",
};

interface SearchPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const ORDER_NOTES: Record<SortKey, { title: string; detail: string }> = {
  relevance: {
    title: "Ordenado por aderência ao tema.",
    detail: "Título, palavras-chave e resumo têm pesos diferentes.",
  },
  date: {
    title: "Ordenado por data.",
    detail: "Publicações mais recentes primeiro; sem ano vão para o fim.",
  },
  source: {
    title: "Ordenado por fonte.",
    detail:
      "Resultados da mesma fonte ficam juntos; dentro do grupo, maior aderência ao tema.",
  },
  type: {
    title: "Ordenado por tipo de publicação.",
    detail:
      "Artigos de revista primeiro, depois teses e dissertações; dentro de cada tipo, maior aderência ao tema.",
  },
};

function formatElapsed(milliseconds: number): string {
  if (milliseconds < 1000) {
    return `${Math.max(1, Math.round(milliseconds))} ms`;
  }
  return `${(milliseconds / 1000).toLocaleString("pt-BR", {
    maximumFractionDigits: 1,
  })} s`;
}

export default function SearchPage({ searchParams }: SearchPageProps) {
  return (
    <Suspense fallback={<ResultsSkeleton />}>
      <SearchResults searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchResults({ searchParams }: SearchPageProps) {
  // Excludes the query execution from the static prerender (Cache Components).
  await io();
  const record = await searchParams;
  const criteria = parseSearchCriteria(recordToSearchParams(record));
  const parsed = parseQuery(criteria.query);

  if (criteria.query.length === 0 || parsed.isEmpty) {
    return (
      <div className="container results-shell">
        <section className="empty-search">
          <p className="eyebrow">Caderno de busca</p>
          <h1>Qual tema você quer investigar?</h1>
          <p className="empty-search__lead">
            Digite um assunto, frase ou combinação de termos. Você pode refinar
            por tipo de publicação, ano, fonte e nível de precisão.
          </p>
          <SearchBar query="" variant="hero" inputId="empty-search-q" />
          <div className="theme-chips">
            <span className="theme-chips__label">Sugestões:</span>
            {POPULAR_THEMES.map((theme) => (
              <Link
                className="theme-chip"
                href={`/buscar?q=${encodeURIComponent(theme)}`}
                key={theme}
              >
                {theme}
              </Link>
            ))}
          </div>
        </section>
      </div>
    );
  }

  const response = await searchPublications(criteria);
  const strictOffHref = `/buscar?${criteriaToSearchParams({
    ...criteria,
    strict: false,
  }).toString()}`;
  const resetHref = `/buscar?${criteriaToSearchParams({
    ...criteria,
    type: "all",
    yearFrom: null,
    yearTo: null,
    strict: true,
    sources: [...SOURCE_IDS],
    sort: "relevance",
  }).toString()}`;
  const sortHref = (sort: SortKey): string =>
    `/buscar?${criteriaToSearchParams({ ...criteria, sort }).toString()}`;
  const orderNote = ORDER_NOTES[criteria.sort];

  const liveSourceCount = response.sources.filter(
    (source) => source.state === "live",
  ).length;
  const publicationLabel =
    response.results.length === 1 ? "publicação" : "publicações";
  const sourceLabel =
    liveSourceCount === 1 ? "fonte com resultados" : "fontes com resultados";
  const canRelaxStrict =
    criteria.strict && response.meta.fetchedCount > 0 && response.results.length === 0;

  return (
    <div className="container results-shell">
      <div className="results-search-row">
        <SearchBar
          key={criteria.query}
          query={criteria.query}
          variant="compact"
          inputId="results-q"
        />
      </div>

      <header className="results-heading">
        <p className="eyebrow">Resultados da busca</p>
        <h1>“{criteria.query}”</h1>
        <p className="results-summary">
          <strong>{response.results.length}</strong> {publicationLabel} ·{" "}
          <strong>{liveSourceCount}</strong> {sourceLabel} ·{" "}
          {formatElapsed(response.meta.elapsedMs)}
          {criteria.strict ? (
            <span className="summary-chip">modo precisão ativo</span>
          ) : (
            <span className="summary-chip summary-chip--off">
              precisão flexível
            </span>
          )}
        </p>
      </header>

      <div className="results-layout">
        <aside className="results-sidebar" aria-label="Filtros e fontes">
          <FilterPanel
            criteria={criteria}
            resetHref={resetHref}
            idPrefix="desktop"
          />
          <SourceReports reports={response.sources} idPrefix="desktop" />
        </aside>

        <div className="results-main">
          <details className="mobile-filters">
            <summary className="sidebar-summary">Filtros e fontes</summary>
            <div className="sidebar-details__body">
              <FilterPanel
                criteria={criteria}
                resetHref={resetHref}
                idPrefix="mobile"
              />
              <SourceReports reports={response.sources} idPrefix="mobile" />
            </div>
          </details>

          {response.notice ? (
            <div className="notice" role="status">
              <p>{response.notice}</p>
            </div>
          ) : null}

          {response.results.length === 0 ? (
            <div className="empty-state">
              <p className="eyebrow">Sem correspondências</p>
              <h2>Nenhuma publicação passou por todos os filtros.</h2>
              <p>
                Ajuste o tipo de publicação, o intervalo de anos ou as fontes
                selecionadas. Se o modo precisão estiver ativo, tente uma busca
                mais ampla.
              </p>
              <div className="empty-state__actions">
                {canRelaxStrict ? (
                  <Link href={strictOffHref} className="btn btn--primary">
                    Desativar modo precisão
                  </Link>
                ) : null}
                <Link href={resetHref} className="btn btn--ghost">
                  Limpar filtros
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="results-toolbar">
                <div className="results-order-note">
                  <span
                    className="results-order-note__line"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>{orderNote.title}</strong> {orderNote.detail}
                  </span>
                </div>
                <nav className="results-sort" aria-label="Ordenar resultados">
                  <span className="results-sort__label">Ordenar por</span>
                  <div className="results-sort__options">
                    {SORT_KEYS.map((sort) => (
                      <Link
                        key={sort}
                        href={sortHref(sort)}
                        className={`results-sort__option${
                          criteria.sort === sort
                            ? " results-sort__option--active"
                            : ""
                        }`}
                        aria-current={criteria.sort === sort ? "true" : undefined}
                      >
                        {SORT_LABELS[sort]}
                      </Link>
                    ))}
                  </div>
                </nav>
              </div>
              <div className="results-list">
                {response.results.map((publication) => (
                  <ResultCard
                    publication={publication}
                    key={publication.id}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
