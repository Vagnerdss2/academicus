import { cleanText, decodeEntities } from "../markup";
import { normalizeText } from "../normalize";
import type { ParsedQuery } from "../query";
import { scorePublication } from "../scoring";
import type { PublicationDraft } from "../types";
import { SOURCE_DEFINITION_BY_ID } from "./definitions";
import { BROWSER_USER_AGENT, fetchText } from "./http";
import { safeHttpUrl, validYear } from "./json";
import type { SourceAdapter } from "./types";

const definition = SOURCE_DEFINITION_BY_ID["ufes-ppge"];

const UFES_HOST = "educacao.ufes.br";
export const UFES_PPGE_LIST_URL =
  "https://educacao.ufes.br/pt-br/pos-graduacao/PPGE/disserta%C3%A7%C3%B5es-defendidas";
const UFES_VENUE = "PPGE/UFES";
const UFES_TIMEOUT_MS = 15000;
const UFES_CACHE_TTL_MS = 10 * 60 * 1000;

export interface UfesListEntry {
  id: string;
  title: string;
  author: string | null;
  year: number | null;
  detailUrl: string;
}

export interface UfesDetail {
  abstract: string | null;
  documentUrl: string | null;
}

interface UfesListCache {
  expiresAt: number;
  entries: readonly UfesListEntry[];
}

interface UfesDetailCacheEntry {
  expiresAt: number;
  detail: UfesDetail;
}

let listCache: UfesListCache | null = null;
let listInFlight: Promise<readonly UfesListEntry[]> | null = null;
const detailCache = new Map<string, UfesDetailCacheEntry>();
const detailInFlight = new Map<string, Promise<UfesDetail>>();

/** Limpa o cache em memória da listagem e dos detalhes (usado nos testes). */
export function clearUfesPpgeCache(): void {
  listCache = null;
  listInFlight = null;
  detailCache.clear();
  detailInFlight.clear();
}

function isUfesHost(hostname: string): boolean {
  return hostname === "ufes.br" || hostname.endsWith(".ufes.br");
}

function parseDetailUrl(rawHref: string): URL | null {
  const href = decodeEntities(rawHref).trim();
  if (href.length === 0) {
    return null;
  }
  try {
    const url = new URL(href, UFES_PPGE_LIST_URL);
    if (url.hostname !== UFES_HOST) {
      return null;
    }
    if (!url.pathname.includes("/pos-graduacao/PPGE/detalhes-da-tese")) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

export function parseUfesListPage(html: string): UfesListEntry[] {
  const entries: UfesListEntry[] = [];
  const rows = html.matchAll(
    /<tr[^>]*class="[^"]*\b(?:odd|even)\b[^"]*"[^>]*>([\s\S]*?)<\/tr>/gi,
  );

  for (const rowMatch of rows) {
    const row = rowMatch[1];
    if (!row) {
      continue;
    }
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(
      (cell) => cell[1] ?? "",
    );
    const studentCell = cells[0];
    const titleCell = cells[1];
    const dateCell = cells[2];
    if (!studentCell || !titleCell || !dateCell) {
      continue;
    }

    const anchor = titleCell.match(
      /<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i,
    );
    if (!anchor?.[1] || !anchor[2]) {
      continue;
    }
    const detailUrl = parseDetailUrl(anchor[1]);
    if (!detailUrl) {
      continue;
    }
    const id = detailUrl.searchParams.get("id")?.trim() ?? "";
    if (!/^\d+$/.test(id)) {
      continue;
    }

    const title = cleanText(anchor[2], 500);
    if (title.length === 0) {
      continue;
    }
    const author = cleanText(studentCell, 160);
    const date = cleanText(dateCell, 40);
    const dateMatch = date.match(/\b\d{2}\/\d{2}\/(\d{4})\b/);
    const parsedYear = dateMatch?.[1]
      ? validYear(Number.parseInt(dateMatch[1], 10))
      : null;
    detailUrl.hash = "";

    entries.push({
      id,
      title,
      author: author.length > 0 ? author : null,
      year: parsedYear,
      detailUrl: detailUrl.toString(),
    });
  }

  return entries;
}

export function parseUfesMaxPage(html: string): number {
  let maxPage = 0;
  for (const match of html.matchAll(
    /href="[^"]*[?&]page=(\d+)[^"]*"/gi,
  )) {
    const page = Number.parseInt(match[1] ?? "", 10);
    if (Number.isInteger(page) && page > maxPage) {
      maxPage = page;
    }
  }
  return maxPage;
}

export function parseUfesDetailPage(
  html: string,
  detailUrl: string,
): UfesDetail {
  const abstractMatch = html.match(
    /<span[^>]*class="[^"]*\btoken-ufes\b[^"]*"[^>]*>\s*Resumo:\s*<\/span>([\s\S]*?)<\/p>/i,
  );
  const abstract = abstractMatch?.[1]
    ? cleanText(abstractMatch[1], 2200)
    : "";

  let documentUrl: string | null = null;
  const linkMatch = html.match(
    /<a[^>]*href="([^"]+)"[^>]*>\s*Acesso ao documento\s*<\/a>/i,
  );
  if (linkMatch?.[1]) {
    try {
      const resolved = new URL(decodeEntities(linkMatch[1]), detailUrl);
      if (isUfesHost(resolved.hostname)) {
        documentUrl = safeHttpUrl(resolved.toString());
      }
    } catch {
      documentUrl = null;
    }
  }

  return {
    abstract: abstract.length > 0 ? abstract : null,
    documentUrl,
  };
}

function matchesUnit(
  unit: string,
  isPhrase: boolean,
  normalizedText: string,
  tokens: readonly string[],
): boolean {
  if (normalizedText.length === 0) {
    return false;
  }
  if (isPhrase && unit.includes(" ")) {
    return ` ${normalizedText} `.includes(` ${unit} `);
  }
  return tokens.some((token) => {
    if (token === unit) {
      return true;
    }
    if (unit.length < 5 || token.length < 5) {
      return false;
    }
    return token.startsWith(unit) || unit.startsWith(token);
  });
}

function unitsFor(parsed: ParsedQuery): Array<{
  unit: string;
  isPhrase: boolean;
}> {
  return [
    ...parsed.terms.map((unit) => ({ unit, isPhrase: false })),
    ...parsed.phrases.map((unit) => ({ unit, isPhrase: true })),
  ];
}

function titleMatchCount(title: string, parsed: ParsedQuery): number {
  const normalized = normalizeText(title);
  const tokens = normalized.length > 0 ? normalized.split(" ") : [];
  let matched = 0;
  for (const { unit, isPhrase } of unitsFor(parsed)) {
    if (matchesUnit(unit, isPhrase, normalized, tokens)) {
      matched += 1;
    }
  }
  return matched;
}

function titleHasExcluded(title: string, parsed: ParsedQuery): boolean {
  if (parsed.excluded.length === 0) {
    return false;
  }
  const normalized = normalizeText(title);
  const tokens = normalized.length > 0 ? normalized.split(" ") : [];
  return parsed.excluded.some((unit) =>
    matchesUnit(unit, unit.includes(" "), normalized, tokens),
  );
}

function browserHeaders(): Record<string, string> {
  return {
    Accept: "text/html,application/xhtml+xml",
    "Accept-Language": "pt-BR,pt;q=0.9",
    "User-Agent": BROWSER_USER_AGENT,
  };
}

async function loadUfesCatalog(
  fetchImpl: typeof fetch,
): Promise<readonly UfesListEntry[]> {
  const cached = listCache;
  if (cached && cached.expiresAt > Date.now()) {
    return cached.entries;
  }
  if (listInFlight) {
    return listInFlight;
  }

  const task = (async () => {
    const headers = browserHeaders();
    const firstHtml = await fetchText(
      fetchImpl,
      UFES_PPGE_LIST_URL,
      { headers },
      UFES_TIMEOUT_MS,
    );
    const lastPage = parseUfesMaxPage(firstHtml);
    const pageNumbers = Array.from(
      { length: lastPage },
      (_, index) => index + 1,
    );
    const otherHtmls = await Promise.all(
      pageNumbers.map((page) =>
        fetchText(
          fetchImpl,
          `${UFES_PPGE_LIST_URL}?page=${page}`,
          { headers },
          UFES_TIMEOUT_MS,
        ),
      ),
    );

    const byId = new Map<string, UfesListEntry>();
    for (const entry of parseUfesListPage(firstHtml)) {
      byId.set(entry.id, entry);
    }
    for (const html of otherHtmls) {
      for (const entry of parseUfesListPage(html)) {
        if (!byId.has(entry.id)) {
          byId.set(entry.id, entry);
        }
      }
    }

    const entries = [...byId.values()];
    listCache = {
      expiresAt: Date.now() + UFES_CACHE_TTL_MS,
      entries,
    };
    return entries;
  })();

  listInFlight = task;
  try {
    return await task;
  } finally {
    if (listInFlight === task) {
      listInFlight = null;
    }
  }
}

async function loadUfesDetail(
  fetchImpl: typeof fetch,
  entry: UfesListEntry,
): Promise<UfesDetail> {
  const cached = detailCache.get(entry.detailUrl);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.detail;
  }
  const inFlight = detailInFlight.get(entry.detailUrl);
  if (inFlight) {
    return inFlight;
  }

  const task = (async () => {
    try {
      const html = await fetchText(
        fetchImpl,
        entry.detailUrl,
        { headers: browserHeaders() },
        UFES_TIMEOUT_MS,
      );
      const detail = parseUfesDetailPage(html, entry.detailUrl);
      detailCache.set(entry.detailUrl, {
        expiresAt: Date.now() + UFES_CACHE_TTL_MS,
        detail,
      });
      return detail;
    } catch {
      // A listagem já traz título, autoria e ano; o detalhe é complementar.
      return { abstract: null, documentUrl: null } satisfies UfesDetail;
    }
  })();

  detailInFlight.set(entry.detailUrl, task);
  try {
    return await task;
  } finally {
    if (detailInFlight.get(entry.detailUrl) === task) {
      detailInFlight.delete(entry.detailUrl);
    }
  }
}

function compareCandidates(
  a: { draft: PublicationDraft; score: number },
  b: { draft: PublicationDraft; score: number },
): number {
  if (b.score !== a.score) {
    return b.score - a.score;
  }
  if (a.draft.year !== b.draft.year) {
    if (a.draft.year === null) {
      return 1;
    }
    if (b.draft.year === null) {
      return -1;
    }
    return b.draft.year - a.draft.year;
  }
  return a.draft.title.localeCompare(b.draft.title, "pt-BR");
}

export const ufesPpgeAdapter: SourceAdapter = {
  definition,
  async search(context) {
    const entries = await loadUfesCatalog(context.fetchImpl);
    const poolSize = Math.max(context.limit * 2, context.limit + 2);
    const candidates = entries
      .filter((entry) => !titleHasExcluded(entry.title, context.parsed))
      .map((entry) => ({
        entry,
        titleMatches: titleMatchCount(entry.title, context.parsed),
      }))
      .filter((candidate) => candidate.titleMatches > 0)
      .sort((a, b) => {
        if (b.titleMatches !== a.titleMatches) {
          return b.titleMatches - a.titleMatches;
        }
        if (a.entry.year !== b.entry.year) {
          if (a.entry.year === null) {
            return 1;
          }
          if (b.entry.year === null) {
            return -1;
          }
          return b.entry.year - a.entry.year;
        }
        return a.entry.title.localeCompare(b.entry.title, "pt-BR");
      })
      .slice(0, poolSize);

    const drafts = await Promise.all(
      candidates.map(async ({ entry }): Promise<PublicationDraft> => {
        const detail = await loadUfesDetail(context.fetchImpl, entry);
        return {
          id: `ufes-ppge:${entry.id}`,
          source: "ufes-ppge",
          title: entry.title,
          authors: entry.author ? [entry.author] : [],
          year: entry.year,
          venue: UFES_VENUE,
          type: "thesis",
          abstract: detail.abstract,
          keywords: [],
          doi: null,
          url: detail.documentUrl ?? entry.detailUrl,
          language: "pt",
        };
      }),
    );

    const scored = drafts
      .map((draft) => ({
        draft,
        score: scorePublication(draft, context.parsed, false)?.score ?? 0,
      }))
      .filter((item) => item.score > 0)
      .sort(compareCandidates);

    let selected = scored;
    if (context.criteria.strict) {
      const strictMatches = scored.filter(
        (item) =>
          scorePublication(item.draft, context.parsed, true) !== null,
      );
      if (strictMatches.length > 0) {
        selected = strictMatches;
      }
    }

    const publications = selected
      .slice(0, context.limit)
      .map((item) => item.draft);

    return {
      publications,
      state: publications.length > 0 ? "live" : "empty",
      message:
        publications.length > 0
          ? "Consulta ao vivo às dissertações do PPGE/UFES."
          : "Nenhuma dissertação encontrada no PPGE/UFES.",
    };
  },
};
