export const PUBLICATION_TYPES = ["article", "thesis"] as const;

export type PublicationType = (typeof PUBLICATION_TYPES)[number];
export type PublicationTypeFilter = "all" | PublicationType;

export const SORT_KEYS = ["relevance", "date", "source", "type"] as const;

export type SortKey = (typeof SORT_KEYS)[number];

export const SOURCE_IDS = [
  "capes",
  "bdtd",
  "anped",
  "ufes-ppge",
  "ufes-repositorio",
  "scielo",
  "google-scholar",
] as const;

export type SourceId = (typeof SOURCE_IDS)[number];

export type MatchField = "title" | "keywords" | "abstract" | "meta";

export interface PublicationDraft {
  id: string;
  source: SourceId;
  title: string;
  authors: string[];
  year: number | null;
  venue: string | null;
  type: PublicationType;
  abstract: string | null;
  keywords: string[];
  doi: string | null;
  url: string;
  language: string | null;
}

export interface Publication extends PublicationDraft {
  sources: SourceId[];
  score: number;
  matchedFields: MatchField[];
  matchedTerms: string[];
}

export type SourceState =
  | "live"
  | "empty"
  | "external"
  | "needs-key"
  | "error"
  | "skipped";

export interface SourceReport {
  id: SourceId;
  name: string;
  state: SourceState;
  count: number;
  message: string;
  searchUrl: string;
}

export interface ParsedQuerySummary {
  terms: string[];
  phrases: string[];
  excluded: string[];
}

export interface SearchMeta {
  elapsedMs: number;
  fetchedCount: number;
  returnedCount: number;
  strict: boolean;
  type: PublicationTypeFilter;
  sourcesRequested: SourceId[];
  sort: SortKey;
}

export interface SearchResponse {
  query: string;
  parsed: ParsedQuerySummary;
  results: Publication[];
  sources: SourceReport[];
  meta: SearchMeta;
  notice: string | null;
}

export interface SearchCriteria {
  query: string;
  type: PublicationTypeFilter;
  sources: SourceId[];
  yearFrom: number | null;
  yearTo: number | null;
  strict: boolean;
  sort: SortKey;
}

export function isSourceId(value: string): value is SourceId {
  return (SOURCE_IDS as readonly string[]).includes(value);
}
