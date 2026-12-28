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

const definition = SOURCE_DEFINITION_BY_ID["google-scholar"];
const SERPAPI_ENDPOINT = "https://serpapi.com/search.json";

function parseAuthors(
  publicationInfo: Record<string, unknown> | null,
  summary: string,
): string[] {
  const names: string[] = [];

  for (const item of readArray(publicationInfo?.authors)) {
    const record = readRecord(item);
    const name = readString(record?.name);
    if (name.length > 0) {
      names.push(cleanText(name, 160));
    }
  }

  if (names.length === 0 && summary.length > 0) {
    const dashIndex = summary.indexOf(" - ");
    if (dashIndex > 0) {
      const authorPart = summary.slice(0, dashIndex);
      for (const part of authorPart.split(",")) {
        const name = cleanText(part, 160);
        if (name.length > 0) {
          names.push(name);
        }
      }
    }
  }

  return unique(names).slice(0, 12);
}

function parseVenue(summary: string): string | null {
  const match = summary.match(/-\s*(.+?),\s*(?:19|20)\d{2}/);
  const venue = match?.[1] ? cleanText(match[1], 240) : "";
  return venue.length > 0 ? venue : null;
}

function looksLikeThesis(text: string): boolean {
  return /\b(tese|disserta[çc][ãa]o|thesis|dissertation)\b/i.test(text);
}

export function parseGoogleScholarEntry(
  item: unknown,
): PublicationDraft | null {
  const record = readRecord(item);
  if (!record) {
    return null;
  }

  const title = cleanText(readString(record.title), 500);
  const url = safeHttpUrl(readString(record.link));
  if (title.length === 0 || !url) {
    return null;
  }

  const snippet = cleanText(readString(record.snippet), 2200);
  const publicationInfo = readRecord(record.publication_info);
  const summary = cleanText(readString(publicationInfo?.summary), 400);
  const year = extractYearFromText(summary);
  const type = looksLikeThesis(`${title} ${summary} ${snippet}`)
    ? "thesis"
    : "article";

  return {
    id: `google-scholar:${normalizeText(title)}:${year ?? "nd"}`,
    source: "google-scholar",
    title,
    authors: parseAuthors(publicationInfo, summary),
    year,
    venue: parseVenue(summary),
    type,
    abstract: snippet.length > 0 ? snippet : null,
    keywords: [],
    doi: null,
    url,
    language: null,
  };
}

export function parseGoogleScholarResponse(payload: unknown): PublicationDraft[] {
  const root = readRecord(payload);
  if (!root) {
    return [];
  }
  if (readString(root.error).length > 0) {
    throw new Error("SerpAPI error");
  }

  return readArray(root.organic_results)
    .map(parseGoogleScholarEntry)
    .filter((publication): publication is PublicationDraft => publication !== null);
}

export const googleScholarAdapter: SourceAdapter = {
  definition,
  async search(context) {
    const apiKey = context.env.SERPAPI_API_KEY?.trim();
    if (!apiKey) {
      return {
        publications: [],
        state: "needs-key",
        message: "Consulte o Google Acadêmico pelo link externo.",
      };
    }

    const url = new URL(SERPAPI_ENDPOINT);
    url.searchParams.set("engine", "google_scholar");
    url.searchParams.set("q", context.parsed.remoteQuery);
    url.searchParams.set("hl", "pt-BR");
    url.searchParams.set("num", String(context.limit));
    url.searchParams.set("api_key", apiKey);

    const payload = await fetchJson(context.fetchImpl, url.toString(), {
      headers: {
        Accept: "application/json",
        "User-Agent": USER_AGENT,
      },
    });

    const publications = parseGoogleScholarResponse(payload);

    return {
      publications,
      state: publications.length > 0 ? "live" : "empty",
      message:
        publications.length > 0
          ? "Consulta ao vivo ao Google Acadêmico."
          : "Nenhum resultado encontrado no Google Acadêmico.",
    };
  },
};
