import { normalizeText } from "./normalize";
import type { ParsedQuery } from "./query";
import type { MatchField, PublicationDraft } from "./types";

const FIELD_ORDER: readonly MatchField[] = [
  "title",
  "keywords",
  "abstract",
  "meta",
];

const FIELD_WEIGHTS: Record<
  MatchField,
  { readonly term: number; readonly phrase: number }
> = {
  title: { term: 14, phrase: 32 },
  keywords: { term: 7, phrase: 16 },
  abstract: { term: 3, phrase: 7 },
  meta: { term: 1, phrase: 2 },
};

interface FieldData {
  text: string;
  tokens: string[];
}

type FieldIndex = Record<MatchField, FieldData>;

export interface MatchResult {
  score: number;
  matchedFields: MatchField[];
  matchedTerms: string[];
}

function makeField(text: string): FieldData {
  const normalized = normalizeText(text);
  return {
    text: normalized,
    tokens: normalized.length === 0 ? [] : normalized.split(" "),
  };
}

function buildFieldIndex(publication: PublicationDraft): FieldIndex {
  const metaText = [
    publication.venue ?? "",
    publication.authors.join(" "),
    publication.year === null ? "" : String(publication.year),
  ].join(" ");

  return {
    title: makeField(publication.title),
    keywords: makeField(publication.keywords.join(" ")),
    abstract: makeField(publication.abstract ?? ""),
    meta: makeField(metaText),
  };
}

function tokenMatches(token: string, term: string): boolean {
  if (token === term) {
    return true;
  }
  if (term.length < 5 || token.length < 5) {
    return false;
  }
  return token.startsWith(term) || term.startsWith(token);
}

function matchesField(
  unit: string,
  isPhrase: boolean,
  field: FieldData,
): boolean {
  if (field.text.length === 0) {
    return false;
  }

  if (isPhrase && unit.includes(" ")) {
    return ` ${field.text} `.includes(` ${unit} `);
  }

  return field.tokens.some((token) => tokenMatches(token, unit));
}

function isExcludedMatch(
  excluded: readonly string[],
  fields: FieldIndex,
): boolean {
  return excluded.some((unit) => {
    const isPhrase = unit.includes(" ");
    return FIELD_ORDER.some((field) => matchesField(unit, isPhrase, fields[field]));
  });
}

export function scorePublication(
  publication: PublicationDraft,
  parsed: ParsedQuery,
  strict: boolean,
): MatchResult | null {
  const units = [
    ...parsed.terms.map((unit) => ({ unit, isPhrase: false })),
    ...parsed.phrases.map((unit) => ({ unit, isPhrase: true })),
  ];

  if (units.length === 0) {
    return null;
  }

  const fields = buildFieldIndex(publication);

  if (isExcludedMatch(parsed.excluded, fields)) {
    return null;
  }

  const matchedFieldSet = new Set<MatchField>();
  const matchedTerms: string[] = [];
  let score = 0;
  let matchedUnitCount = 0;

  for (const { unit, isPhrase } of units) {
    let unitMatched = false;

    for (const fieldName of FIELD_ORDER) {
      if (!matchesField(unit, isPhrase, fields[fieldName])) {
        continue;
      }

      unitMatched = true;
      matchedFieldSet.add(fieldName);
      score += isPhrase
        ? FIELD_WEIGHTS[fieldName].phrase
        : FIELD_WEIGHTS[fieldName].term;
    }

    if (unitMatched) {
      matchedUnitCount += 1;
      matchedTerms.push(unit);
    }
  }

  if (matchedUnitCount === 0) {
    return null;
  }

  if (strict && matchedUnitCount < units.length) {
    return null;
  }

  if (matchedUnitCount === units.length && units.length > 1) {
    score += 4;
  }

  return {
    score,
    matchedFields: FIELD_ORDER.filter((field) => matchedFieldSet.has(field)),
    matchedTerms,
  };
}
