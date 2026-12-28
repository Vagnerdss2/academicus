import { cleanText } from "../markup";
import { normalizeText, unique } from "../normalize";
import type { PublicationDraft } from "../types";
import { SOURCE_DEFINITION_BY_ID } from "./definitions";
import { fetchJson, USER_AGENT } from "./http";
import {
  readArray,
  readFirstString,
  readNumber,
  readRecord,
  readString,
  safeHttpUrl,
  validYear,
} from "./json";
import type { SourceAdapter } from "./types";

const definition = SOURCE_DEFINITION_BY_ID.scielo;
const CROSSREF_ENDPOINT = "https://api.crossref.org/works";

function parseAuthors(value: unknown): string[] {
  const names: string[] = [];

  for (const item of readArray(value)) {
    const record = readRecord(item);
    if (!record) {
      continue;
    }
    const given = readString(record.given);
    const family = readString(record.family);
    const literal = readString(record.name) || readString(record.literal);
    const name = [given, family].filter(Boolean).join(" ") || literal;
    if (name.length > 0) {
      names.push(cleanText(name, 160));
    }
  }

  return unique(names).slice(0, 12);
}

function parseIssuedYear(value: unknown): number | null {
  const record = readRecord(value);
  const dateParts = readArray(record?.["date-parts"]);
  const firstPart = readArray(dateParts[0]);
  return validYear(readNumber(firstPart[0]));
}

function parseKeywords(value: unknown): string[] {
  return unique(
    readArray(value)
      .map((item) => cleanText(readString(item), 120))
      .filter((item) => item.length > 0),
  ).slice(0, 8);
}

function parseCrossrefItem(item: unknown): PublicationDraft | null {
  const record = readRecord(item);
  if (!record) {
    return null;
  }

  const title = cleanText(readFirstString(record.title), 500);
  if (title.length === 0) {
    return null;
  }

  const doi = readString(record.DOI) || null;
  const year = parseIssuedYear(record.issued);
  const venue = cleanText(readFirstString(record["container-title"]), 240);
  const abstract = cleanText(readString(record.abstract), 2200);
  const rawUrl = safeHttpUrl(readString(record.URL));
  const doiUrl = doi
    ? `https://doi.org/${doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")}`
    : null;

  return {
    id: `scielo:${doi ?? `${normalizeText(title)}:${year ?? "nd"}`}`,
    source: "scielo",
    title,
    authors: parseAuthors(record.author),
    year,
    venue: venue.length > 0 ? venue : null,
    type: "article",
    abstract: abstract.length > 0 ? abstract : null,
    keywords: parseKeywords(record.subject),
    doi,
    url: doiUrl ?? rawUrl ?? "https://search.scielo.org/",
    language: null,
  };
}

export function parseScieloResponse(payload: unknown): PublicationDraft[] {
  const root = readRecord(payload);
  const message = readRecord(root?.message);
  return readArray(message?.items)
    .map(parseCrossrefItem)
    .filter((publication): publication is PublicationDraft => publication !== null);
}

export const scieloAdapter: SourceAdapter = {
  definition,
  async search(context) {
    const url = new URL(CROSSREF_ENDPOINT);
    url.searchParams.set("query.bibliographic", context.parsed.remoteQuery);

    const filters = ["prefix:10.1590", "type:journal-article"];
    if (context.criteria.yearFrom !== null) {
      filters.push(`from-pub-date:${context.criteria.yearFrom}-01-01`);
    }
    if (context.criteria.yearTo !== null) {
      filters.push(`until-pub-date:${context.criteria.yearTo}-12-31`);
    }

    url.searchParams.set("filter", filters.join(","));
    url.searchParams.set("rows", String(context.limit));
    url.searchParams.set(
      "select",
      "DOI,title,author,issued,container-title,type,URL,abstract,subject",
    );

    const payload = await fetchJson(context.fetchImpl, url.toString(), {
      headers: {
        Accept: "application/json",
        "User-Agent": USER_AGENT,
      },
    });

    const publications = parseScieloResponse(payload);

    return {
      publications,
      state: publications.length > 0 ? "live" : "empty",
      message:
        publications.length > 0
          ? "Consulta ao vivo aos artigos SciELO Brasil."
          : "Nenhum artigo SciELO Brasil encontrado.",
    };
  },
};
