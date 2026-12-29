import { cleanText } from "../markup";
import { normalizeDoi, unique } from "../normalize";
import type { PublicationDraft, PublicationType } from "../types";
import { SOURCE_DEFINITION_BY_ID } from "./definitions";
import { fetchJson, USER_AGENT } from "./http";
import {
  extractYearFromText,
  readArray,
  readRecord,
  readString,
  safeHttpUrl,
} from "./json";
import type { SourceAdapter } from "./types";

const definition = SOURCE_DEFINITION_BY_ID["ufes-repositorio"];

export const UFES_REPOSITORIO_API_URL =
  "https://repositorio.ufes.br/server/api/discover/search/objects";
const UFES_REPOSITORIO_SITE_URL = "https://repositorio.ufes.br";
const UFES_REPOSITORIO_TIMEOUT_MS = 15000;

interface MetadataEntry {
  value: string;
  language: string;
}

type MetadataMap = Record<string, MetadataEntry[]>;

const ARTICLE_TYPES = new Set([
  "article",
  "artigo",
  "journalarticle",
  "researcharticle",
]);

const THESIS_TYPES = new Set([
  "masterthesis",
  "doctoralthesis",
  "bachelorthesis",
  "thesis",
  "dissertation",
  "monograph",
  "tese",
  "dissertacao",
  "monografia",
  "specializationthesis",
]);

const ABSTRACT_KEYS = [
  "dc.description.resumo",
  "dc.description.abstract",
  "dcterms.abstract",
  "dc.description",
];

const FOREIGN_ABSTRACT_LABEL =
  /^(abstract|resumen|résumé|resume|summary)\b[:\s-]*/i;

const SOURCE_CITATION_SPLIT = /,\s*(?:v\.|vol\.|n\.|no\.|p\.|pp\.)\s*/i;

const THESIS_QUERY_FILTER =
  "(dc.type:masterThesis OR dc.type:doctoralThesis OR dc.type:bachelorThesis)";

function typeSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

function parseEntry(raw: unknown): MetadataEntry | null {
  const record = readRecord(raw);
  if (!record) {
    return null;
  }
  const value = readString(record.value);
  if (value.length === 0) {
    return null;
  }
  return { value, language: readString(record.language) };
}

function entriesFor(
  metadata: Record<string, unknown>,
  key: string,
): MetadataEntry[] {
  return readArray(metadata[key]).flatMap((raw) => {
    const entry = parseEntry(raw);
    return entry ? [entry] : [];
  });
}

function firstEntries(
  metadata: MetadataMap,
  keys: readonly string[],
): MetadataEntry[] {
  for (const key of keys) {
    const entries = metadata[key];
    if (entries && entries.length > 0) {
      return entries;
    }
  }
  return [];
}

function firstValue(
  metadata: MetadataMap,
  keys: readonly string[],
): string {
  return firstEntries(metadata, keys)[0]?.value ?? "";
}

function parseType(metadata: MetadataMap): PublicationType | null {
  for (const entry of metadata["dc.type"] ?? []) {
    const normalized = typeSlug(entry.value);
    if (ARTICLE_TYPES.has(normalized)) {
      return "article";
    }
    if (THESIS_TYPES.has(normalized)) {
      return "thesis";
    }
  }
  return null;
}

function pickAuthors(metadata: MetadataMap): string[] {
  const entries = firstEntries(metadata, [
    "dc.creator",
    "dcterms.creator",
    "dc.contributor.author",
    "dcterms.contributor.author",
  ]);
  return unique(
    entries
      .map((entry) => cleanText(entry.value, 160))
      .filter((name) => name.length > 0),
  ).slice(0, 12);
}

function pickYear(metadata: MetadataMap): number | null {
  for (const key of [
    "dc.date.issued",
    "dcterms.issued",
    "dc.date.available",
    "dc.date.accessioned",
  ]) {
    for (const entry of metadata[key] ?? []) {
      const year = extractYearFromText(entry.value);
      if (year !== null) {
        return year;
      }
    }
  }
  return null;
}

function pickAbstract(metadata: MetadataMap): string | null {
  for (const key of ABSTRACT_KEYS) {
    const entries = metadata[key] ?? [];
    if (entries.length === 0) {
      continue;
    }
    const chosen =
      entries.find((entry) => !FOREIGN_ABSTRACT_LABEL.test(entry.value)) ??
      entries[0];
    if (!chosen) {
      continue;
    }
    const cleaned = cleanText(chosen.value, 2200);
    if (cleaned.length > 0) {
      return cleaned;
    }
  }
  return null;
}

function pickKeywords(metadata: MetadataMap): string[] {
  const values = [
    ...(metadata["dc.subject"] ?? []),
    ...(metadata["dcterms.subject"] ?? []),
    ...(metadata["dc.subject.keyword"] ?? []),
  ]
    .map((entry) => cleanText(entry.value, 180))
    .filter((keyword) => keyword.length > 1 && !/^CNPQ::/i.test(keyword));
  return unique(values).slice(0, 12);
}

function pickDoi(metadata: MetadataMap): string | null {
  const raw = firstValue(metadata, [
    "dc.identifier.doi",
    "dcterms.identifier.doi",
    "bibo.doi",
  ]);
  if (raw.length === 0) {
    return null;
  }
  const normalized = normalizeDoi(raw);
  return normalized.length > 0 ? normalized : null;
}

function pickVenue(
  type: PublicationType,
  metadata: MetadataMap,
): string | null {
  if (type === "thesis") {
    const program = firstValue(metadata, [
      "dc.publisher.program",
      "dc.publisher.department",
    ]);
    const cleaned = cleanText(program, 180);
    return cleaned.length > 0 ? cleaned : null;
  }

  const direct = firstValue(metadata, [
    "bibo.journal",
    "dc.relation.ispartof",
    "dcterms.isPartOf",
    "dc.publisher",
    "dc.source",
  ]);
  if (direct.length === 0) {
    return null;
  }
  const short = direct.split(SOURCE_CITATION_SPLIT)[0] ?? direct;
  const cleaned = cleanText(short, 160);
  return cleaned.length > 0 ? cleaned : null;
}

function pickLanguage(metadata: MetadataMap): string | null {
  const raw = firstValue(metadata, [
    "dc.language.iso",
    "dc.language",
    "dcterms.language",
  ]);
  const value = raw.trim().toLowerCase();
  if (value.length === 0) {
    return null;
  }
  if (value === "por" || value.startsWith("pt")) {
    return "pt";
  }
  if (value === "eng" || value.startsWith("en")) {
    return "en";
  }
  if (value === "spa" || value.startsWith("es")) {
    return "es";
  }
  if (value === "fra" || value === "fre" || value.startsWith("fr")) {
    return "fr";
  }
  if (value === "ita" || value.startsWith("it")) {
    return "it";
  }
  if (value === "deu" || value === "ger" || value.startsWith("de")) {
    return "de";
  }
  return value.slice(0, 12);
}

function buildItemUrl(
  item: Record<string, unknown>,
  metadata: MetadataMap,
): string | null {
  const handle = readString(item.handle);
  if (handle.length > 0) {
    return `${UFES_REPOSITORIO_SITE_URL}/handle/${handle}`;
  }

  for (const key of ["dc.identifier.uri", "dcterms.identifier"]) {
    for (const entry of metadata[key] ?? []) {
      const safe = safeHttpUrl(entry.value);
      if (!safe) {
        continue;
      }
      const parsed = new URL(safe);
      if (parsed.hostname === "repositorio.ufes.br") {
        parsed.protocol = "https:";
        return parsed.toString();
      }
    }
  }

  const uuid = readString(item.uuid);
  return uuid.length > 0
    ? `${UFES_REPOSITORIO_SITE_URL}/items/${encodeURIComponent(uuid)}`
    : null;
}

export function parseUfesRepositorioObject(
  raw: unknown,
): PublicationDraft | null {
  const result = readRecord(raw);
  const indexable = readRecord(readRecord(result?._embedded)?.indexableObject);
  if (!indexable) {
    return null;
  }
  const rawMetadata = readRecord(indexable.metadata);
  if (!rawMetadata) {
    return null;
  }

  const metadata: MetadataMap = {};
  for (const key of Object.keys(rawMetadata)) {
    metadata[key] = entriesFor(rawMetadata, key);
  }

  const type = parseType(metadata);
  if (!type) {
    return null;
  }

  const title = cleanText(firstValue(metadata, ["dc.title", "dcterms.title"]), 500);
  if (title.length === 0) {
    return null;
  }

  const uuid = readString(indexable.uuid);
  const handle = readString(indexable.handle);
  const idPart = uuid.length > 0 ? uuid : handle;
  const url = buildItemUrl(indexable, metadata);
  if (idPart.length === 0 || url === null) {
    return null;
  }

  return {
    id: `ufes-repositorio:${idPart}`,
    source: "ufes-repositorio",
    title,
    authors: pickAuthors(metadata),
    year: pickYear(metadata),
    venue: pickVenue(type, metadata),
    type,
    abstract: pickAbstract(metadata),
    keywords: pickKeywords(metadata),
    doi: pickDoi(metadata),
    url,
    language: pickLanguage(metadata),
  };
}

export function parseUfesRepositorioResponse(
  payload: unknown,
): PublicationDraft[] {
  const root = readRecord(payload);
  const searchResult = readRecord(readRecord(root?._embedded)?.searchResult);
  const objects = readArray(
    readRecord(searchResult?._embedded)?.objects,
  );
  return objects
    .map(parseUfesRepositorioObject)
    .filter(
      (publication): publication is PublicationDraft => publication !== null,
    );
}

function buildSearchQuery(
  remoteQuery: string,
  type: "all" | "article" | "thesis",
): string {
  if (type === "article") {
    return `(${remoteQuery}) AND dc.type:article`;
  }
  if (type === "thesis") {
    return `(${remoteQuery}) AND ${THESIS_QUERY_FILTER}`;
  }
  return remoteQuery;
}

export const ufesRepositorioAdapter: SourceAdapter = {
  definition,
  async search(context) {
    const url = new URL(UFES_REPOSITORIO_API_URL);
    url.searchParams.set(
      "query",
      buildSearchQuery(context.parsed.remoteQuery, context.criteria.type),
    );
    url.searchParams.set(
      "size",
      String(Math.min(Math.max(context.limit * 2, 24), 50)),
    );

    const payload = await fetchJson(
      context.fetchImpl,
      url.toString(),
      {
        headers: {
          Accept: "application/json",
          "User-Agent": USER_AGENT,
        },
      },
      UFES_REPOSITORIO_TIMEOUT_MS,
    );

    const parsed = parseUfesRepositorioResponse(payload);
    const eligible =
      context.criteria.type === "all"
        ? parsed
        : parsed.filter(
            (publication) => publication.type === context.criteria.type,
          );
    const publications = eligible.slice(0, context.limit);
    const live = publications.length > 0;

    return {
      publications,
      state: live ? "live" : "empty",
      message: live
        ? "Consulta ao vivo ao Repositório Institucional da UFES."
        : "Nenhuma publicação encontrada no Repositório Institucional da UFES.",
    };
  },
};
