import {
  INTEGRATION_LABELS,
  TYPE_LABELS,
} from "@/lib/search/labels";
import { criteriaToSearchParams } from "@/lib/search/params";
import { SOURCE_DEFINITIONS } from "@/lib/search/sources/definitions";
import type {
  PublicationTypeFilter,
  SearchCriteria,
} from "@/lib/search/types";

const TYPE_OPTIONS: readonly PublicationTypeFilter[] = [
  "all",
  "article",
  "thesis",
];

interface FilterPanelProps {
  criteria: SearchCriteria;
  resetHref: string;
  idPrefix?: string;
}

export function FilterPanel({
  criteria,
  resetHref,
  idPrefix = "filters",
}: FilterPanelProps) {
  const maxYear = new Date().getFullYear() + 1;
  const formKey = criteriaToSearchParams(criteria).toString();
  const headingId = `${idPrefix}-filtros-title`;
  const yearFromId = `${idPrefix}-year-from`;
  const yearToId = `${idPrefix}-year-to`;

  return (
    <section className="filters-panel" aria-labelledby={headingId}>
      <h2 className="filter-title" id={headingId}>
        Refinar pesquisa
      </h2>

      <form action="/buscar" method="get" key={formKey}>
        <input type="hidden" name="q" value={criteria.query} />
        {criteria.sort !== "relevance" ? (
          <input type="hidden" name="sort" value={criteria.sort} />
        ) : null}

        <fieldset className="filter-group">
          <legend>Tipo de publicação</legend>
          <div className="filter-options">
            {TYPE_OPTIONS.map((type) => (
              <label className="filter-radio" key={type}>
                <input
                  type="radio"
                  name="type"
                  value={type}
                  defaultChecked={criteria.type === type}
                />
                <span>{TYPE_LABELS[type]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="filter-group">
          <legend>Modo precisão</legend>
          <input type="hidden" name="strict" value="0" />
          <label className="filter-check filter-check--precision">
            <input
              type="checkbox"
              name="strict"
              value="1"
              defaultChecked={criteria.strict}
            />
            <span>
              <strong>Exigir todos os termos</strong>
              <small>
                Reduz resultados e aumenta a aderência ao tema.
              </small>
            </span>
          </label>
        </fieldset>

        <fieldset className="filter-group">
          <legend>Ano de publicação</legend>
          <div className="year-range">
            <label htmlFor={yearFromId}>
              <span>De</span>
              <input
                id={yearFromId}
                name="from"
                type="number"
                inputMode="numeric"
                min={1500}
                max={maxYear}
                placeholder="ex.: 2015"
                defaultValue={criteria.yearFrom ?? ""}
              />
            </label>
            <span className="year-range__dash" aria-hidden="true">
              –
            </span>
            <label htmlFor={yearToId}>
              <span>Até</span>
              <input
                id={yearToId}
                name="to"
                type="number"
                inputMode="numeric"
                min={1500}
                max={maxYear}
                placeholder="ex.: 2026"
                defaultValue={criteria.yearTo ?? ""}
              />
            </label>
          </div>
        </fieldset>

        <fieldset className="filter-group">
          <legend>Fontes</legend>
          <input type="hidden" name="filtered" value="1" />
          <div className="filter-options filter-options--sources">
            {SOURCE_DEFINITIONS.map((source) => {
              const integrationLabel = INTEGRATION_LABELS[source.integration];

              return (
                <label className="filter-check source-check" key={source.id}>
                  <input
                    type="checkbox"
                    name="source"
                    value={source.id}
                    defaultChecked={criteria.sources.includes(source.id)}
                  />
                  <span className="source-check__name">{source.name}</span>
                  {integrationLabel ? (
                    <span
                      className={`mini-badge mini-badge--${source.integration}`}
                    >
                      {integrationLabel}
                    </span>
                  ) : null}
                </label>
              );
            })}
          </div>
          <p className="filter-hint">
            Fontes que não cobrem o tipo escolhido são ignoradas.
          </p>
        </fieldset>

        <div className="filter-actions">
          <button type="submit" className="btn btn--primary btn--block">
            Aplicar filtros
          </button>
          <a href={resetHref} className="filter-reset">
            Limpar filtros
          </a>
        </div>
      </form>
    </section>
  );
}
