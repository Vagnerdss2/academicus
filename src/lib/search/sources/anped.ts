import { cleanText, decodeEntities } from "../markup";
import type { PublicationDraft } from "../types";
import { SOURCE_DEFINITION_BY_ID } from "./definitions";
import {
  BROWSER_USER_AGENT,
  fetchText,
} from "./http";
import { safeHttpUrl } from "./json";
import type { SourceAdapter } from "./types";

const definition = SOURCE_DEFINITION_BY_ID.anped;
const ANPED_HOST = "anais.anped.org.br";
const ANPED_TIMEOUT_MS = 18000;

const REUNION_YEARS: Readonly<Record<number, number>> = {
  1: 1978,
  2: 1979,
  3: 1981,
  4: 1982,
  5: 1983,
  6: 1984,
  7: 1985,
  8: 1986,
  9: 1986,
  10: 1987,
  11: 1988,
  12: 1989,
  13: 1990,
  14: 1991,
  15: 1992,
  16: 1993,
  17: 1994,
  18: 1995,
  19: 1996,
  20: 1997,
  21: 1998,
  22: 1999,
  23: 2000,
  24: 2001,
  25: 2002,
  26: 2004,
  27: 2004,
  28: 2005,
  29: 2006,
  30: 2007,
  31: 2008,
  32: 2009,
  33: 2010,
  34: 2011,
  35: 2012,
  36: 2013,
  37: 2015,
  38: 2017,
  39: 2019,
  40: 2021,
  41: 2023,
  42: 2025,
};

function parseReunion(pathname: string): number | null {
  const match = pathname.match(/^\/(\d{1,2})reuniao\//);
  if (!match?.[1]) {
    return null;
  }
  const reunion = Number.parseInt(match[1], 10);
  return Number.isInteger(reunion) ? reunion : null;
}

function parseAnpedBlock(block: string): PublicationDraft | null {
  const titleMatch = block.match(
    /<h3[^>]*class="[^"]*\btitle\b[^"]*"[^>]*>[\s\S]*?<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i,
  );
  if (!titleMatch?.[1] || !titleMatch[2]) {
    return null;
  }

  const url = safeHttpUrl(decodeEntities(titleMatch[1]));
  if (!url) {
    return null;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    return null;
  }
  if (parsedUrl.hostname !== ANPED_HOST) {
    return null;
  }

  const title = cleanText(titleMatch[2], 500);
  if (title.length === 0) {
    return null;
  }

  const snippetMatch = block.match(
    /<p[^>]*class="[^"]*\bsearch-snippet\b[^"]*"[^>]*>([\s\S]*?)<\/p>/i,
  );
  const snippet = cleanText(snippetMatch?.[1], 2200);
  const reunion = parseReunion(parsedUrl.pathname);
  const year = reunion === null ? null : REUNION_YEARS[reunion] ?? null;
  const venue =
    reunion === null
      ? "Anais da ANPEd"
      : `Anais da ${reunion}ª Reunião Nacional da ANPEd`;
  const path = parsedUrl.pathname.replace(/^\/+/, "");

  return {
    id: `anped:${path}`,
    source: "anped",
    title,
    authors: [],
    year,
    venue,
    type: "article",
    abstract: snippet.length > 0 ? snippet : null,
    keywords: [],
    doi: null,
    url,
    language: "pt",
  };
}

export function parseAnpedResponse(html: string): PublicationDraft[] {
  const resultPattern =
    /<li[^>]*class="[^"]*\bsearch-result\b[^"]*"[^>]*>([\s\S]*?)<\/li>/gi;
  const publications: PublicationDraft[] = [];

  for (const match of html.matchAll(resultPattern)) {
    const block = match[1];
    if (!block) {
      continue;
    }
    const publication = parseAnpedBlock(block);
    if (publication) {
      publications.push(publication);
    }
  }

  return publications;
}

export const anpedAdapter: SourceAdapter = {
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
      ANPED_TIMEOUT_MS,
    );

    const publications = parseAnpedResponse(html).slice(0, context.limit);

    return {
      publications,
      state: publications.length > 0 ? "live" : "empty",
      message:
        publications.length > 0
          ? "Consulta ao vivo aos anais da ANPEd."
          : "Nenhum trabalho encontrado nos anais da ANPEd.",
    };
  },
};
