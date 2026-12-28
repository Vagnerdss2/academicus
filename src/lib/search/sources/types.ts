import type { ParsedQuery } from "../query";
import type {
  PublicationDraft,
  SearchCriteria,
  SourceState,
} from "../types";
import type { SourceDefinition } from "./definitions";

export type AdapterState = Exclude<SourceState, "skipped">;

export interface SourceSearchContext {
  parsed: ParsedQuery;
  criteria: SearchCriteria;
  limit: number;
  fetchImpl: typeof fetch;
  env: Readonly<Record<string, string | undefined>>;
}

export interface AdapterOutput {
  publications: PublicationDraft[];
  state: AdapterState;
  message: string;
}

export interface SourceAdapter {
  definition: SourceDefinition;
  search(context: SourceSearchContext): Promise<AdapterOutput>;
}
