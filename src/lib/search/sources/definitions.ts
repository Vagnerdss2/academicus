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
      "Trabalhos apresentados nas Reuniões Nacionais da ANPEd, com catálogo das edições nacionais e regionais.",
    integration: "api",
    supportedTypes: ["article"],
    searchUrl: (query) =>
      `https://anais.anped.org.br/search/node?keys=${encodeURIComponent(query)}`,
  },
  "ufes-ppge": {
    id: "ufes-ppge",
    name: "PPGE/UFES",
    description:
      "Dissertações defendidas no Programa de Pós-Graduação em Educação da Universidade Federal do Espírito Santo (PPGE/UFES).",
    integration: "api",
    supportedTypes: ["thesis"],
    searchUrl: () =>
      "https://educacao.ufes.br/pt-br/pos-graduacao/PPGE/disserta%C3%A7%C3%B5es-defendidas",
  },
  "ufes-repositorio": {
    id: "ufes-repositorio",
    name: "Repositório UFES",
    description:
      "Artigos, teses, dissertações e monografias de todos os cursos da Universidade Federal do Espírito Santo, depositados no Repositório Institucional da UFES.",
    integration: "api",
    supportedTypes: ["article", "thesis"],
    searchUrl: (query) =>
      `https://repositorio.ufes.br/search?query=${encodeURIComponent(query)}`,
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
  SOURCE_DEFINITION_BY_ID["ufes-ppge"],
  SOURCE_DEFINITION_BY_ID["ufes-repositorio"],
  SOURCE_DEFINITION_BY_ID.scielo,
  SOURCE_DEFINITION_BY_ID["google-scholar"],
];
