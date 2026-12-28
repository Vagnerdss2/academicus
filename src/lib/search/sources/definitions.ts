import type { PublicationType, SourceId } from "../types";

export type SourceIntegration = "api" | "api-key" | "external";

export interface SourceDefinition {
  id: SourceId;
  name: string;
  description: string;
  integration: SourceIntegration;
  supportedTypes: readonly PublicationType[];
  searchUrl: (query: string) => string;
}

const scopusQuery = (query: string): string =>
  `https://www.scopus.com/results/results.uri?src=s&sot=b&sdt=b&s=${encodeURIComponent(
    `TITLE-ABS-KEY(${query})`,
  )}&origin=searchbasic`;

export const SOURCE_DEFINITION_BY_ID: Record<SourceId, SourceDefinition> = {
  capes: {
    id: "capes",
    name: "CAPES (Periódicos)",
    description:
      "Artigos de periódicos científicos indexados no Portal de Periódicos da CAPES, com acesso ao texto conforme vínculo institucional.",
    integration: "api",
    supportedTypes: ["article"],
    searchUrl: (query) =>
      `https://www.periodicos.capes.gov.br/index.php/acervo/buscador.html?q=${encodeURIComponent(query)}`,
  },
  bdtd: {
    id: "bdtd",
    name: "BDTD",
    description:
      "Biblioteca Digital Brasileira de Teses e Dissertações, com pesquisas defendidas em programas de todo o país.",
    integration: "api",
    supportedTypes: ["thesis"],
    searchUrl: (query) =>
      `https://bdtd.ibict.br/vufind/Search/Results?lookfor=${encodeURIComponent(query)}&type=AllFields`,
  },
  anped: {
    id: "anped",
    name: "ANPEd",
    description:
      "Trabalhos apresentados nas Reuniões Nacionais da ANPEd, organizados por Grupo de Trabalho.",
    integration: "api",
    supportedTypes: ["article"],
    searchUrl: (query) =>
      `https://anais.anped.org.br/search/node?keys=${encodeURIComponent(query)}`,
  },
  scopus: {
    id: "scopus",
    name: "Scopus",
    description:
      "Base multidisciplinar da Elsevier com artigos, revisões e referências de diversas áreas do conhecimento.",
    integration: "api-key",
    supportedTypes: ["article"],
    searchUrl: scopusQuery,
  },
  scielo: {
    id: "scielo",
    name: "SciELO",
    description:
      "Artigos de periódicos SciELO Brasil, com produção científica nacional e acesso aberto.",
    integration: "api",
    supportedTypes: ["article"],
    searchUrl: (query) =>
      `https://search.scielo.org/?q=${encodeURIComponent(query)}&lang=pt`,
  },
  "google-scholar": {
    id: "google-scholar",
    name: "Google Acadêmico",
    description:
      "Artigos, teses, livros e citações acadêmicas de diversas áreas e instituições.",
    integration: "api-key",
    supportedTypes: ["article", "thesis"],
    searchUrl: (query) =>
      `https://scholar.google.com/scholar?hl=pt-BR&q=${encodeURIComponent(query)}`,
  },
};

export const SOURCE_DEFINITIONS: readonly SourceDefinition[] = [
  SOURCE_DEFINITION_BY_ID.capes,
  SOURCE_DEFINITION_BY_ID.bdtd,
  SOURCE_DEFINITION_BY_ID.anped,
  SOURCE_DEFINITION_BY_ID.scopus,
  SOURCE_DEFINITION_BY_ID.scielo,
  SOURCE_DEFINITION_BY_ID["google-scholar"],
];
