import {
  SORT_KEYS,
  SOURCE_IDS,
  isSourceId,
  type PublicationTypeFilter,
  type SearchCriteria,
  type SortKey,
  type SourceId,
} from "./types";
import { unique } from "./normalize";

export const MAX_QUERY_LENGTH = 200;

function sanitizeQuery(value: string | null): string {
  if (typeof value !== "string") {
    return "";
  }
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_QUERY_LENGTH);
}

function parseType(value: string | null): PublicationTypeFilter {
  return value === "article" || value === "thesis" ? value : "all";
}

function parseSort(value: string | null): SortKey {
  return value !== null && (SORT_KEYS as readonly string[]).includes(value)
    ? (value as SortKey)
    : "relevance";
}

function parseStrict(values: readonly string[]): boolean {
  const last = values[values.length - 1];
  if (last === undefined) {
    return true;
  }
  return last === "1" || last === "true";
}

function parseYear(value: string | null): number | null {
  if (value === null) {
    return null;
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed)) {
    return null;
  }
  const maxYear = new Date().getFullYear() + 1;
  if (parsed < 1500 || parsed > maxYear) {
    return null;
  }
  return parsed;
}

function parseSources(params: URLSearchParams): SourceId[] {
  const explicit = params
    .getAll("source")
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter((value) => isSourceId(value));

  if (params.get("filtered") === "1") {
    return unique(explicit);
  }

  return explicit.length > 0 ? unique(explicit) : [...SOURCE_IDS];
}

export function parseSearchCriteria(params: URLSearchParams): SearchCriteria {
  const type = parseType(params.get("type"));
  const strict = parseStrict(params.getAll("strict"));
  let yearFrom = parseYear(params.get("from"));
  let yearTo = parseYear(params.get("to"));

  if (yearFrom !== null && yearTo !== null && yearFrom > yearTo) {
    [yearFrom, yearTo] = [yearTo, yearFrom];
  }

  return {
    query: sanitizeQuery(params.get("q")),
    type,
    sources: parseSources(params),
    yearFrom,
    yearTo,
    strict,
    sort: parseSort(params.get("sort")),
  };
}

export function recordToSearchParams(
  record: Record<string, string | string[] | undefined>,
): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(record)) {
    if (typeof value === "string") {
      params.append(key, value);
    } else if (Array.isArray(value)) {
      for (const entry of value) {
        params.append(key, entry);
      }
    }
  }
  return params;
}

export function criteriaToSearchParams(criteria: SearchCriteria): URLSearchParams {
  const params = new URLSearchParams();
  params.set("q", criteria.query);
  params.set("type", criteria.type);
  params.set("strict", criteria.strict ? "1" : "0");
  if (criteria.sort !== "relevance") {
    params.set("sort", criteria.sort);
  }

  if (criteria.yearFrom !== null) {
    params.set("from", String(criteria.yearFrom));
  }
  if (criteria.yearTo !== null) {
    params.set("to", String(criteria.yearTo));
  }

  const selectedAll =
    criteria.sources.length === SOURCE_IDS.length &&
    SOURCE_IDS.every((id) => criteria.sources.includes(id));

  if (!selectedAll) {
    if (criteria.sources.length === 0) {
      params.set("filtered", "1");
    } else {
      for (const source of criteria.sources) {
        params.append("source", source);
      }
    }
  }

  return params;
}
