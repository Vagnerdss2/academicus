import { cleanText } from "../markup";
import { unique } from "../normalize";
import type { PublicationDraft } from "../types";
import { SOURCE_DEFINITION_BY_ID } from "./definitions";
import { fetchJson, USER_AGENT } from "./http";
import {
  extractYearFromText,
  readArray,
  readFirstString,
  readRecord,
  readString,
  safeHttpUrl,
} from "./json";
import type { SourceAdapter } from "./types";

const definition = SOURCE_DEFINITION_BY_ID.bdtd;

const BDTD_FIELDS = [
  "id",
  "title",
  "authors",
  "formats",
  "subjects",
  "urls",
  "languages",
  "publicationDates",
  "summary",
] as const;

function collectAuthors(authors: Record<string, unknown> | null): string[] {
  if (!authors) {
    return [];
  }

  const names: string[] = [];
  const primary = readRecord(authors.primary);
  if (primary) {
    names.push(...Object.keys(primary));
  }

  for (const key of ["secondary", "corporate"]) {
    for (const item of readArray(authors[key])) {
      if (typeof item === "string") {
        names.push(item);
        continue;
      }
      const record = readRecord(item);
      if (!record) {
        continue;
      }
      const explicitName = readString(record.name);
      if (explicitName.length > 0) {
        names.push(explicitName);
      } else {
        names.push(
          ...Object.keys(record).filter(
            (entry) => entry !== "profile" && entry !== "id",
          ),
        );
      }
    }
  }

  return unique(
    names.map((name) => cleanText(name, 160)).filter((name) => name.length > 0),
  ).slice(0, 12);
}

function flattenSubjects(value: unknown): string[] {
  const flat: string[] = [];

  const visit = (item: unknown): void => {
    if (typeof item === "string") {
      const cleaned = cleanText(item, 180);
      if (cleaned.length > 0) {
        flat.push(cleaned);
      }
      return;
    }
    if (Array.isArray(item)) {
      for (const child of item) {
        visit(child);
      }
      return;
    }
    const record = readRecord(item);
    if (record) {
      for (const child of Object.values(record)) {
        visit(child);
      }
    }
  };

  visit(value);
  return unique(
    flat.filter((subject) => subject.length > 1 && !/^CNPQ::/i.test(subject)),
  ).slice(0, 12);
}

function findRecordUrl(record: Record<string, unknown>, id: string): string {
  for (const item of readArray(record.urls)) {
    const urlRecord = readRecord(item);
    const candidate = safeHttpUrl(readString(urlRecord?.url));
    if (candidate) {
      return candidate;
    }
  }
  return `https://bdtd.ibict.br/vufind/Record/${encodeURIComponent(id)}`;
}

export function parseBdtdRecord(item: unknown): PublicationDraft | null {
  const record = readRecord(item);
  if (!record) {
    return null;
  }

  const id = readString(record.id);
  const title = cleanText(readString(record.title), 500);
  if (id.length === 0 || title.length === 0) {
    return null;
  }

  const languages = readArray(record.languages);
  const language = readString(languages[0]);
  const authorsRecord = readRecord(record.authors);
  const year = extractYearFromText(readFirstString(record.publicationDates));
  const abstract = cleanText(readFirstString(record.summary), 2200);

  return {
    id: `bdtd:${id}`,
    source: "bdtd",
    title,
    authors: collectAuthors(authorsRecord),
    year,
    venue: null,
    type: "thesis",
    abstract: abstract.length > 0 ? abstract : null,
    keywords: flattenSubjects(record.subjects),
    doi: null,
    url: findRecordUrl(record, id),
    language: language.length > 0 ? language : null,
  };
}

export function parseBdtdResponse(payload: unknown): PublicationDraft[] {
  const root = readRecord(payload);
  const records = readArray(root?.records);
  return records
    .map(parseBdtdRecord)
    .filter((publication): publication is PublicationDraft => publication !== null);
}

export const bdtdAdapter: SourceAdapter = {
  definition,
  async search(context) {
    const url = new URL("https://bdtd.ibict.br/vufind/api/v1/search");
    url.searchParams.set("lookfor", context.parsed.remoteQuery);
    url.searchParams.set("type", "AllFields");
    url.searchParams.set("limit", String(context.limit));
    for (const field of BDTD_FIELDS) {
      url.searchParams.append("field[]", field);
    }

    const payload = await fetchJson(context.fetchImpl, url.toString(), {
      headers: {
        Accept: "application/json",
        "User-Agent": USER_AGENT,
      },
    });

    const publications = parseBdtdResponse(payload);

    return {
      publications,
      state: publications.length > 0 ? "live" : "empty",
      message:
        publications.length > 0
          ? "Consulta ao vivo à BDTD."
          : "Nenhuma tese ou dissertação encontrada na BDTD.",
    };
  },
};
