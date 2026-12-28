import JSON5 from "json5";
import { cleanText } from "../markup";
import { normalizeText, unique } from "../normalize";
import type { PublicationDraft } from "../types";
import { SOURCE_DEFINITION_BY_ID } from "./definitions";
import {
  BROWSER_USER_AGENT,
  fetchText,
} from "./http";
import {
  extractYearFromText,
  isRecord,
  readString,
} from "./json";
import type { SourceAdapter } from "./types";

const definition = SOURCE_DEFINITION_BY_ID.capes;
const CAPES_ARTICLE_TYPES = new Set(["article", "review"]);

function parseAuthors(value: unknown): string[] {
  const raw = cleanText(typeof value === "string" ? value : "", 600);
  if (raw.length === 0) {
    return [];
  }
  return unique(
    raw
      .split(/\s*,\s*/)
      .map((name) => name.trim())
      .filter((name) => name.length > 0),
  ).slice(0, 12);
}

function extractItemsArray(html: string): unknown[] {
  const markerIndex = html.indexOf("const itens");
  if (markerIndex < 0) {
    return [];
  }
  const equalsIndex = html.indexOf("=", markerIndex);
  const arrayStart = html.indexOf("[", equalsIndex);
  if (equalsIndex < 0 || arrayStart < 0) {
    return [];
  }

  let depth = 0;
  let inString = false;
  let quote = "";
  let escaped = false;

  for (let index = arrayStart; index < html.length; index += 1) {
    const char = html[index];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === quote) {
        inString = false;
      }
      continue;
    }

    if (char === '"' || char === "'") {
      inString = true;
      quote = char;
      continue;
    }
    if (char === "[") {
      depth += 1;
    } else if (char === "]") {
      depth -= 1;
      if (depth === 0) {
        try {
          const parsed: unknown = JSON5.parse(
            html.slice(arrayStart, index + 1),
          );
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      }
    }
  }

  return [];
}

function parseCapesItem(item: unknown): PublicationDraft | null {
  if (!isRecord(item)) {
    return null;
  }

  const type = readString(item.type).toLowerCase();
  if (!CAPES_ARTICLE_TYPES.has(type)) {
    return null;
  }

  const title = cleanText(readString(item.title), 500);
  if (title.length === 0) {
    return null;
  }

  const doi = readString(item.doi) || null;
  const id =
    readString(item.id) || doi || normalizeText(title);
  if (id.length === 0) {
    return null;
  }

  const venue = cleanText(readString(item.resource_title), 240);
  const year = extractYearFromText(readString(item.publish_year));
  const url = doi
    ? `https://doi.org/${doi}`
    : definition.searchUrl(title);

  return {
    id: `capes:${id}`,
    source: "capes",
    title,
    authors: parseAuthors(item.autor),
    year,
    venue: venue.length > 0 ? venue : null,
    type: "article",
    abstract: null,
    keywords: [],
    doi,
    url,
    language: null,
  };
}

export function parseCapesResponse(html: string): PublicationDraft[] {
  return extractItemsArray(html)
    .map(parseCapesItem)
    .filter((publication): publication is PublicationDraft => publication !== null);
}

export const capesAdapter: SourceAdapter = {
  definition,
  async search(context) {
    const url = definition.searchUrl(context.parsed.remoteQuery);
    const html = await fetchText(
      context.fetchImpl,
      url,
      {
        headers: {
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "pt-BR,pt;q=0.9",
          "User-Agent": BROWSER_USER_AGENT,
        },
      },
      12000,
    );

    const publications = parseCapesResponse(html).slice(0, context.limit);

    return {
      publications,
      state: publications.length > 0 ? "live" : "empty",
      message:
        publications.length > 0
          ? "Consulta ao vivo ao Portal de Periódicos da CAPES."
          : "Nenhum artigo encontrado no Portal de Periódicos da CAPES.",
    };
  },
};
