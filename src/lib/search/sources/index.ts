import { anpedAdapter } from "./anped";
import { bdtdAdapter } from "./bdtd";
import { capesAdapter } from "./capes";
import { SOURCE_DEFINITIONS } from "./definitions";
import { googleScholarAdapter } from "./google-scholar";
import { scieloAdapter } from "./scielo";
import { ufesPpgeAdapter } from "./ufes-ppge";
import { ufesRepositorioAdapter } from "./ufes-repositorio";
import type { SourceAdapter } from "./types";
import type { SourceId } from "../types";

const ADAPTER_BY_ID: Record<SourceId, SourceAdapter> = {
  capes: capesAdapter,
  bdtd: bdtdAdapter,
  anped: anpedAdapter,
  "ufes-ppge": ufesPpgeAdapter,
  "ufes-repositorio": ufesRepositorioAdapter,
  scielo: scieloAdapter,
  "google-scholar": googleScholarAdapter,
};

export const SOURCE_ADAPTERS: readonly SourceAdapter[] =
  SOURCE_DEFINITIONS.map((definition) => ADAPTER_BY_ID[definition.id]);

export function getAdapter(sourceId: SourceId): SourceAdapter {
  return ADAPTER_BY_ID[sourceId];
}
