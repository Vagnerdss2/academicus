import { parseQuery } from "@/lib/search/query";
import type { SourceSearchContext } from "@/lib/search/sources/types";
import {
  SOURCE_IDS,
  type PublicationDraft,
  type SearchCriteria,
  type SourceId,
} from "@/lib/search/types";

export function makeCriteria(
  overrides: Partial<SearchCriteria> = {},
): SearchCriteria {
  return {
    query: "educação inclusiva",
    type: "all",
    sources: [...SOURCE_IDS],
    yearFrom: null,
    yearTo: null,
    strict: true,
    sort: "relevance",
    ...overrides,
  };
}

export function jsonFetch(payload: unknown, status = 200): typeof fetch {
  return async () =>
    new Response(JSON.stringify(payload), {
      status,
      headers: { "Content-Type": "application/json" },
    });
}

export interface FetchCall {
  url: string;
  init: RequestInit | undefined;
}

export function fetchSpy(
  payload: unknown,
  status = 200,
): { fetchImpl: typeof fetch; calls: FetchCall[] } {
  const calls: FetchCall[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    calls.push({ url, init });
    return new Response(JSON.stringify(payload), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  };
  return { fetchImpl, calls };
}

export function textFetchSpy(
  body: string,
  status = 200,
): { fetchImpl: typeof fetch; calls: FetchCall[] } {
  const calls: FetchCall[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    calls.push({ url, init });
    return new Response(body, {
      status,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  };
  return { fetchImpl, calls };
}

export function makeContext(
  query = "educação inclusiva",
  overrides: Partial<SourceSearchContext> = {},
): SourceSearchContext {
  return {
    parsed: parseQuery(query),
    criteria: makeCriteria({ query }),
    limit: 5,
    fetchImpl: jsonFetch({}),
    env: {},
    ...overrides,
  };
}

export function makeDraft(
  overrides: Partial<PublicationDraft> = {},
): PublicationDraft {
  return {
    id: "scielo:10.1590/exemplo",
    source: "scielo",
    title: "Educação inclusiva na escola pública",
    authors: ["Ana Silva"],
    year: 2020,
    venue: "Revista Brasileira de Educação",
    type: "article",
    abstract: "O artigo discute a educação inclusiva na escola pública.",
    keywords: ["educação inclusiva", "políticas públicas"],
    doi: "10.1590/exemplo",
    url: "https://doi.org/10.1590/exemplo",
    language: "pt",
    ...overrides,
  };
}

export function publicationForSource(
  source: SourceId,
  overrides: Partial<PublicationDraft> = {},
): PublicationDraft {
  return makeDraft({ id: `${source}:exemplo`, source, ...overrides });
}
