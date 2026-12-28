import { normalizeText, unique } from "./normalize";

const STOP_WORDS = new Set([
  "a",
  "o",
  "as",
  "os",
  "um",
  "uma",
  "uns",
  "umas",
  "de",
  "da",
  "do",
  "das",
  "dos",
  "em",
  "no",
  "na",
  "nos",
  "nas",
  "e",
  "ou",
  "que",
  "para",
  "por",
  "sobre",
  "com",
  "sem",
  "como",
  "ao",
  "aos",
  "à",
  "às",
  "se",
  "entre",
  "the",
  "of",
  "and",
  "in",
  "on",
  "for",
  "to",
  "an",
]);

const TOKEN_PATTERN = /-?"[^"]*"|\S+/g;

export interface ParsedQuery {
  raw: string;
  terms: string[];
  phrases: string[];
  excluded: string[];
  positiveUnits: string[];
  remoteQuery: string;
  isEmpty: boolean;
}

export function parseQuery(input: string): ParsedQuery {
  const raw = input.trim();
  const rawTokens = raw.match(TOKEN_PATTERN) ?? [];

  const rawPositiveTerms: string[] = [];
  const nonStopTerms: string[] = [];
  const phrases: string[] = [];
  const excluded: string[] = [];

  for (const token of rawTokens) {
    const isExcluded = token.startsWith("-");
    const body = isExcluded ? token.slice(1) : token;
    const isQuoted = body.length >= 2 && body.startsWith('"') && body.endsWith('"');
    const content = isQuoted ? body.slice(1, -1) : body;
    const normalized = normalizeText(content);

    if (normalized.length === 0) {
      continue;
    }

    if (isQuoted) {
      if (isExcluded) {
        excluded.push(normalized);
      } else {
        phrases.push(normalized);
      }
      continue;
    }

    for (const part of normalized.split(" ")) {
      if (part.length === 0) {
        continue;
      }
      if (isExcluded) {
        excluded.push(part);
      } else {
        rawPositiveTerms.push(part);
        if (!STOP_WORDS.has(part)) {
          nonStopTerms.push(part);
        }
      }
    }
  }

  let terms = unique(nonStopTerms);
  if (terms.length === 0 && phrases.length === 0 && rawPositiveTerms.length > 0) {
    terms = unique(rawPositiveTerms);
  }

  const uniquePhrases = unique(phrases);
  const positiveUnits = [...terms, ...uniquePhrases];
  const remoteQuery = raw
    .replace(/-"[^"]*"|-\S+/g, " ")
    .replace(/"/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return {
    raw,
    terms,
    phrases: uniquePhrases,
    excluded: unique(excluded),
    positiveUnits,
    remoteQuery: remoteQuery.length > 0 ? remoteQuery : raw,
    isEmpty: positiveUnits.length === 0,
  };
}
