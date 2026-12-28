import { cleanText } from "../markup";
import { normalizeText, unique } from "../normalize";
import type { PublicationDraft } from "../types";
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

const definition = SOURCE_DEFINITION_BY_ID.scopus;
const SCOPUS_ENDPOINT = "https://api.elsevier.com/content/search/scopus";

function parseAuthors(record: Record<string, unknown>): string[] {
  const names: string[] = [];

  for (const item of readArray(record.author)) {
    const author = readRecord(item);
    if (!author) {
      continue;
    }
    const fullName = readString(author.authname);
    const given = readString(author["given-name"]);
    const surname = readString(author.surname);
    const name = fullName || [given, surname].filter(Boolean).join(" ");
    if (name.length > 0) {
      names.push(cleanText(name, 160));
    }
  }

  if (names.length === 0) {
    const creator = record["dc:creator"];
    if (typeof creator === "string") {
      names.push(cleanText(creator, 160));
    } else {
      for (const item of readArray(creator)) {
        const name = readString(item);
        if (name.length > 0) {
          names.push(cleanText(name, 160));
        }
      }
    }
  }

  return unique(names.filter((name) => name.length > 0)).slice(0, 12);
}

function parseKeywords(record: Record<string, unknown>): string[] {
  const authorKeywords = readRecord(record.authkeywords);
  const keywords: string[] = [];

  for (const item of readArray(authorKeywords?.["author-keyword"])) {
    const keywordRecord = readRecord(item);
    const value =
      readString(keywordRecord?.["$"]) ||
      readString(keywordRecord?.keyword) ||
      readString(item);
    if (value.length > 0) {
      keywords.push(cleanText(value, 120));
    }
  }

  return unique(keywords).slice(0, 8);
}

function parseRecordUrl(record: Record<string, unknown>, doi: string | null): string {
  const eid = readString(record.eid);
  if (eid.length > 0) {
    return `https://www.scopus.com/record/display.uri?eid=${encodeURIComponent(eid)}&origin=resultslist`;
  }

  for (const item of readArray(record.link)) {
    const linkRecord = readRecord(item);
    const href = safeHttpUrl(readString(linkRecord?.["@href"]));
    if (href) {
      return href;
    }
  }

  if (doi) {
    return `https://doi.org/${doi}`;
  }

  return "https://www.scopus.com/";
}

export function parseScopusEntry(item: unknown): PublicationDraft | null {
  const record = readRecord(item);
  if (!record) {
    return null;
  }

  const title = cleanText(readString(record["dc:title"]), 500);
  if (title.length === 0) {
    return null;
  }

  const doi = readString(record["prism:doi"]) || null;
  const eid = readString(record.eid);
  const coverDate = readString(record["prism:coverDate"]);
  const venue = cleanText(readString(record["prism:publicationName"]), 240);
  const abstract = cleanText(readString(record["dc:description"]), 2200);
  const language = readString(record["dc:language"]);

  return {
    id: `scopus:${eid || doi || normalizeText(title)}`,
    source: "scopus",
    title,
    authors: parseAuthors(record),
    year: extractYearFromText(coverDate),
    venue: venue.length > 0 ? venue : null,
    type: "article",
    abstract: abstract.length > 0 ? abstract : null,
    keywords: parseKeywords(record),
    doi,
    url: parseRecordUrl(record, doi),
    language: language.length > 0 ? language : null,
  };
}

export function parseScopusResponse(payload: unknown): PublicationDraft[] {
  const root = readRecord(payload);
  if (!root) {
    return [];
  }
  if (root["service-error"] !== undefined && root["service-error"] !== null) {
    throw new Error("Scopus service error");
  }

  const searchResults = readRecord(root["search-results"]);
  const rawEntries = searchResults?.entry;
  const entries = Array.isArray(rawEntries)
    ? rawEntries
    : readRecord(rawEntries)
      ? [rawEntries]
      : [];

  return entries
    .map(parseScopusEntry)
    .filter((publication): publication is PublicationDraft => publication !== null);
}

export const scopusAdapter: SourceAdapter = {
  definition,
  async search(context) {
    const apiKey = context.env.SCOPUS_API_KEY?.trim();
    if (!apiKey) {
      return {
        publications: [],
        state: "needs-key",
        message: "Consulte o Scopus pelo link externo.",
      };
    }

    const url = new URL(SCOPUS_ENDPOINT);
    url.searchParams.set(
      "query",
      `TITLE-ABS-KEY(${context.parsed.remoteQuery})`,
    );
    url.searchParams.set("count", String(context.limit));

    const payload = await fetchJson(context.fetchImpl, url.toString(), {
      headers: {
        Accept: "application/json",
        "X-ELS-APIKey": apiKey,
        "User-Agent": USER_AGENT,
      },
    });

    const publications = parseScopusResponse(payload);

    return {
      publications,
      state: publications.length > 0 ? "live" : "empty",
      message:
        publications.length > 0
          ? "Consulta ao vivo ao Scopus."
          : "Nenhum artigo encontrado no Scopus.",
    };
  },
};
