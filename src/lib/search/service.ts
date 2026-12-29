import { normalizeDoi, normalizeText, unique } from "./normalize";
import { parseQuery, type ParsedQuery } from "./query";
import { scorePublication } from "./scoring";
import { SOURCE_ADAPTERS } from "./sources";
import { SOURCE_DEFINITION_BY_ID } from "./sources/definitions";
import type { SourceAdapter, SourceSearchContext } from "./sources/types";
import { SOURCE_IDS } from "./types";
import type {
  MatchField,
  ParsedQuerySummary,
  Publication,
  PublicationDraft,
  PublicationType,
  SearchCriteria,
  SearchResponse,
  SortKey,
  SourceId,
  SourceReport,
  SourceState,
} from "./types";

export const PER_SOURCE_LIMIT = 12;

const MATCH_FIELD_ORDER: readonly MatchField[] = [
  "title",
  "keywords",
  "abstract",
  "meta",
];

const TYPE_ORDER: Record<PublicationType, number> = {
  article: 0,
  thesis: 1,
};

export interface SearchDependencies {
  adapters?: readonly SourceAdapter[];
  fetchImpl?: typeof fetch;
  env?: Readonly<Record<string, string | undefined>>;
  now?: () => number;
  perSourceLimit?: number;
}

interface SourceExecution {
  id: SourceId;
  state: SourceState;
  message: string;
  publications: PublicationDraft[];
}

function summarizeParsed(parsed: ParsedQuery): ParsedQuerySummary {
  return {
    terms: parsed.terms,
    phrases: parsed.phrases,
    excluded: parsed.excluded,
  };
}

function buildSearchUrl(id: SourceId, query: string): string {
  return SOURCE_DEFINITION_BY_ID[id].searchUrl(query);
}

function buildEmptyCriteriaResponse(
  criteria: SearchCriteria,
  startedAt: number,
  now: () => number,
): SearchResponse {
  const parsed = parseQuery(criteria.query);
  const sources: SourceReport[] = criteria.sources.map((id) => ({
    id,
    name: SOURCE_DEFINITION_BY_ID[id].name,
    state: "skipped",
    count: 0,
    message:
      criteria.sources.length === 0
        ? "Selecione ao menos uma fonte para buscar."
        : "Informe um tema para buscar.",
    searchUrl: buildSearchUrl(id, parsed.remoteQuery || criteria.query),
  }));

  const notice =
    criteria.sources.length === 0
      ? "Selecione ao menos uma fonte para realizar a busca."
      : "Digite um tema para buscar.";

  return {
    query: criteria.query,
    parsed: summarizeParsed(parsed),
    results: [],
    sources,
    meta: {
      elapsedMs: Math.max(0, now() - startedAt),
      fetchedCount: 0,
      returnedCount: 0,
      strict: criteria.strict,
      type: criteria.type,
      sourcesRequested: criteria.sources,
      sort: criteria.sort,
    },
    notice,
  };
}

function mergeKeywordLists(
  current: readonly string[],
  incoming: readonly string[],
): string[] {
  return unique([...current, ...incoming]).slice(0, 12);
}

function mergeMatches(
  target: Publication,
  incoming: Publication,
): void {
  target.sources = SOURCE_IDS.filter(
    (id) => target.sources.includes(id) || incoming.sources.includes(id),
  );
  target.score = Math.max(target.score, incoming.score);
  target.matchedFields = MATCH_FIELD_ORDER.filter(
    (field) =>
      target.matchedFields.includes(field) ||
      incoming.matchedFields.includes(field),
  );
  target.matchedTerms = unique([...target.matchedTerms, ...incoming.matchedTerms]);

  if (target.abstract === null && incoming.abstract !== null) {
    target.abstract = incoming.abstract;
  }
  if (target.doi === null && incoming.doi !== null) {
    target.doi = incoming.doi;
  }
  if (target.venue === null && incoming.venue !== null) {
    target.venue = incoming.venue;
  }
  if (target.year === null && incoming.year !== null) {
    target.year = incoming.year;
  }
  if (target.authors.length === 0 && incoming.authors.length > 0) {
    target.authors = incoming.authors;
  }
  if (target.language === null && incoming.language !== null) {
    target.language = incoming.language;
  }
  target.keywords = mergeKeywordLists(target.keywords, incoming.keywords);
}

function deduplicatePublications(candidates: readonly Publication[]): Publication[] {
  const byDoi = new Map<string, Publication>();
  const byTitle = new Map<string, Publication>();
  const merged: Publication[] = [];

  for (const candidate of candidates) {
    const doiKey = candidate.doi
      ? `doi:${normalizeDoi(candidate.doi)}`
      : null;
    const titleKey = `${candidate.type}:${normalizeText(candidate.title)}:${candidate.year ?? "nd"}`;
    const existing =
      (doiKey ? byDoi.get(doiKey) : undefined) ?? byTitle.get(titleKey);

    if (!existing) {
      merged.push(candidate);
      if (doiKey) {
        byDoi.set(doiKey, candidate);
      }
      byTitle.set(titleKey, candidate);
      continue;
    }

    mergeMatches(existing, candidate);
    if (doiKey && !byDoi.has(doiKey)) {
      byDoi.set(doiKey, existing);
    }
    if (!byTitle.has(titleKey)) {
      byTitle.set(titleKey, existing);
    }
  }

  return merged;
}

function compareYearsDescending(a: Publication, b: Publication): number {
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

function compareByRelevance(a: Publication, b: Publication): number {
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

function compareBySort(a: Publication, b: Publication, sort: SortKey): number {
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

function toSourceReports(
  outputs: readonly SourceExecution[],
  results: readonly Publication[],
  query: string,
): SourceReport[] {
  return outputs.map((output) => {
    const definition = SOURCE_DEFINITION_BY_ID[output.id];
    const count = results.filter((publication) =>
      publication.sources.includes(output.id),
    ).length;
    let state = output.state;
    let message = output.message;

    if ((state === "live" || state === "empty") && count === 0) {
      state = "empty";
      if (output.publications.length > 0) {
        message =
          "Há resultados na fonte, mas nenhum atendeu aos filtros de precisão.";
      }
    }

    return {
      id: output.id,
      name: definition.name,
      state,
      count,
      message,
      searchUrl: definition.searchUrl(query),
    };
  });
}

export async function searchPublications(
  criteria: SearchCriteria,
  dependencies: SearchDependencies = {},
): Promise<SearchResponse> {
  const now = dependencies.now ?? Date.now;
  const startedAt = now();
  const parsed = parseQuery(criteria.query);

  if (
    criteria.sources.length === 0 ||
    criteria.query.length === 0 ||
    parsed.isEmpty
  ) {
    return buildEmptyCriteriaResponse(criteria, startedAt, now);
  }

  const adapters = dependencies.adapters ?? SOURCE_ADAPTERS;
  const adapterEntries: Array<[SourceId, SourceAdapter]> = adapters.map(
    (adapter) => [adapter.definition.id, adapter],
  );
  const adapterById = new Map<SourceId, SourceAdapter>(adapterEntries);
  const fetchImpl = dependencies.fetchImpl ?? fetch;
  const env = dependencies.env ?? process.env;
  const limit = dependencies.perSourceLimit ?? PER_SOURCE_LIMIT;
  const context: SourceSearchContext = {
    parsed,
    criteria,
    limit,
    fetchImpl,
    env,
  };

  const outputs = await Promise.all(
    criteria.sources.map(async (id): Promise<SourceExecution> => {
      const definition = SOURCE_DEFINITION_BY_ID[id];
      const adapter = adapterById.get(id);

      if (!adapter) {
        return {
          id,
          state: "error",
          message: "Fonte não registrada neste servidor.",
          publications: [],
        };
      }

      if (
        criteria.type !== "all" &&
        !definition.supportedTypes.includes(criteria.type)
      ) {
        const typeLabel =
          criteria.type === "thesis" ? "teses/dissertações" : "artigos de revista";
        return {
          id,
          state: "skipped",
          message: `${definition.name} não cobre ${typeLabel}.`,
          publications: [],
        };
      }

      try {
        const output = await adapter.search(context);
        return {
          id,
          state: output.state,
          message: output.message,
          publications: output.publications,
        };
      } catch (error) {
        console.error(
          `[academicus] falha ao consultar ${id}:`,
          error instanceof Error ? error.message : "erro desconhecido",
        );
        return {
          id,
          state: "error",
          message:
            "Não foi possível consultar esta fonte agora. Use o link externo para continuar.",
          publications: [],
        };
      }
    }),
  );

  let fetchedCount = 0;
  const candidates: Publication[] = [];

  for (const output of outputs) {
    fetchedCount += output.publications.length;

    for (const draft of output.publications) {
      if (criteria.type !== "all" && draft.type !== criteria.type) {
        continue;
      }
      if (
        criteria.yearFrom !== null &&
        (draft.year === null || draft.year < criteria.yearFrom)
      ) {
        continue;
      }
      if (
        criteria.yearTo !== null &&
        (draft.year === null || draft.year > criteria.yearTo)
      ) {
        continue;
      }

      const match = scorePublication(draft, parsed, criteria.strict);
      if (!match) {
        continue;
      }

      candidates.push({
        ...draft,
        sources: [draft.source],
        score: match.score,
        matchedFields: match.matchedFields,
        matchedTerms: match.matchedTerms,
      });
    }
  }

  const results = deduplicatePublications(candidates).sort((a, b) =>
    compareBySort(a, b, criteria.sort),
  );
  const queryForLinks = parsed.remoteQuery || criteria.query;
  const sources = toSourceReports(outputs, results, queryForLinks);

  let notice: string | null = null;
  if (results.length === 0 && criteria.strict && fetchedCount > 0) {
    notice =
      "Nenhum resultado atendeu a todos os termos. Desative o modo precisão para ampliar a busca.";
  }

  return {
    query: criteria.query,
    parsed: summarizeParsed(parsed),
    results,
    sources,
    meta: {
      elapsedMs: Math.max(0, now() - startedAt),
      fetchedCount,
      returnedCount: results.length,
      strict: criteria.strict,
      type: criteria.type,
      sourcesRequested: criteria.sources,
      sort: criteria.sort,
    },
    notice,
  };
}
