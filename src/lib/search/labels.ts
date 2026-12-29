import type { SourceIntegration } from "./sources/definitions";
import type {
  MatchField,
  PublicationType,
  PublicationTypeFilter,
  SortKey,
  SourceState,
} from "./types";

export const TYPE_LABELS: Record<PublicationTypeFilter, string> = {
  all: "Todos os tipos",
  article: "Artigo de revista",
  thesis: "Tese ou dissertação",
};

export const PUBLICATION_TYPE_LABELS: Record<PublicationType, string> = {
  article: "Artigo de revista",
  thesis: "Tese ou dissertação",
};

export const SORT_LABELS: Record<SortKey, string> = {
  relevance: "Aderência ao tema",
  date: "Data",
  source: "Fonte",
  type: "Tipo de publicação",
};

export const SORT_ORDER_NOTES: Record<
  SortKey,
  { title: string; detail: string }
> = {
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

export const MATCH_FIELD_LABELS: Record<MatchField, string> = {
  title: "título",
  keywords: "palavras-chave",
  abstract: "resumo",
  meta: "autoria ou veículo",
};

export const SOURCE_STATE_LABELS: Record<SourceState, string> = {
  live: "ao vivo",
  empty: "sem resultados",
  external: "busca externa",
  "needs-key": "busca externa",
  error: "indisponível",
  skipped: "tipo não coberto",
};

export const INTEGRATION_LABELS: Record<SourceIntegration, string | null> = {
  api: "Ao vivo",
  "api-key": null,
  external: "Busca externa",
};

export function describeMatchedFields(fields: readonly MatchField[]): string {
  const labels = fields.map((field) => MATCH_FIELD_LABELS[field]);
  if (labels.length === 0) {
    return "";
  }
  if (labels.length === 1) {
    return labels[0] ?? "";
  }
  return `${labels.slice(0, -1).join(", ")} e ${labels[labels.length - 1]}`;
}
