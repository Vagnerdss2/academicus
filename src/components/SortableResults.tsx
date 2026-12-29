"use client";

import { useMemo, type MouseEvent } from "react";
import { ResultCard } from "@/components/ResultCard";
import { useSortState } from "@/components/SortState";
import { SORT_LABELS, SORT_ORDER_NOTES } from "@/lib/search/labels";
import { sortPublications } from "@/lib/search/order";
import { criteriaToSearchParams } from "@/lib/search/params";
import {
  SORT_KEYS,
  type Publication,
  type SearchCriteria,
  type SortKey,
} from "@/lib/search/types";

interface SortableResultsProps {
  publications: readonly Publication[];
  criteria: SearchCriteria;
}

export function SortableResults({
  publications,
  criteria,
}: SortableResultsProps) {
  const { sort, setSort } = useSortState();
  const sorted = useMemo(
    () => sortPublications(publications, sort),
    [publications, sort],
  );
  const orderNote = SORT_ORDER_NOTES[sort];

  function hrefFor(nextSort: SortKey): string {
    return `/buscar?${criteriaToSearchParams({
      ...criteria,
      sort: nextSort,
    }).toString()}`;
  }

  function handleSortClick(
    event: MouseEvent<HTMLAnchorElement>,
    nextSort: SortKey,
  ) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    if (nextSort === sort) {
      return;
    }
    setSort(nextSort);
    window.history.replaceState(null, "", hrefFor(nextSort));
  }

  return (
    <>
      <div className="results-toolbar">
        <div className="results-order-note" role="status">
          <span className="results-order-note__line" aria-hidden="true" />
          <span>
            <strong>{orderNote.title}</strong> {orderNote.detail}
          </span>
        </div>
        <nav className="results-sort" aria-label="Ordenar resultados">
          <span className="results-sort__label">Ordenar por</span>
          <div className="results-sort__options">
            {SORT_KEYS.map((option) => (
              <a
                key={option}
                href={hrefFor(option)}
                className={`results-sort__option${
                  sort === option ? " results-sort__option--active" : ""
                }`}
                aria-current={sort === option ? "true" : undefined}
                onClick={(event) => handleSortClick(event, option)}
              >
                {SORT_LABELS[option]}
              </a>
            ))}
          </div>
        </nav>
      </div>
      <div className="results-list">
        {sorted.map((publication) => (
          <ResultCard publication={publication} key={publication.id} />
        ))}
      </div>
    </>
  );
}
