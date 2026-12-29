import { SOURCE_IDS } from "./types";
import type { Publication, PublicationType, SortKey } from "./types";

const TYPE_ORDER: Record<PublicationType, number> = {
  article: 0,
  thesis: 1,
};

export function compareYearsDescending(
  a: Publication,
  b: Publication,
): number {
  if (a.year === b.year) {
    return 0;
  }
  if (a.year === null) {
    return 1;
  }
  if (b.year === null) {
    return -1;
  }
  return b.year - a.year;
}

export function compareByRelevance(a: Publication, b: Publication): number {
  if (b.score !== a.score) {
    return b.score - a.score;
  }
  const yearOrder = compareYearsDescending(a, b);
  if (yearOrder !== 0) {
    return yearOrder;
  }
  return a.title.localeCompare(b.title, "pt-BR");
}

function primarySourceRank(publication: Publication): number {
  const first = publication.sources[0];
  return first ? SOURCE_IDS.indexOf(first) : SOURCE_IDS.length;
}

export function compareBySort(
  a: Publication,
  b: Publication,
  sort: SortKey,
): number {
  if (sort === "date") {
    return compareYearsDescending(a, b) || compareByRelevance(a, b);
  }
  if (sort === "source") {
    return (
      primarySourceRank(a) - primarySourceRank(b) ||
      compareByRelevance(a, b)
    );
  }
  if (sort === "type") {
    return (
      TYPE_ORDER[a.type] - TYPE_ORDER[b.type] ||
      compareByRelevance(a, b)
    );
  }
  return compareByRelevance(a, b);
}

export function sortPublications(
  publications: readonly Publication[],
  sort: SortKey,
): Publication[] {
  return [...publications].sort((a, b) => compareBySort(a, b, sort));
}
