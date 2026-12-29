import { describe, expect, it } from "vitest";
import { sortPublications } from "@/lib/search/order";
import type {
  Publication,
  PublicationType,
  SortKey,
  SourceId,
} from "@/lib/search/types";

function publication(
  id: string,
  options: {
    year: number | null;
    source: SourceId;
    type: PublicationType;
    score: number;
  },
): Publication {
  return {
    id,
    source: options.source,
    sources: [options.source],
    title: `Título ${id}`,
    authors: ["Autoria"],
    year: options.year,
    venue: null,
    type: options.type,
    abstract: null,
    keywords: [],
    doi: null,
    url: `https://exemplo.org/${id}`,
    language: "pt",
    score: options.score,
    matchedFields: ["title"],
    matchedTerms: ["tema"],
  };
}

const base = [
  publication("antigo", { year: 2018, source: "scielo", type: "article", score: 40 }),
  publication("tese-recente", { year: 2024, source: "bdtd", type: "thesis", score: 30 }),
  publication("artigo-recente", { year: 2022, source: "scielo", type: "article", score: 35 }),
  publication("sem-ano", { year: null, source: "bdtd", type: "thesis", score: 50 }),
];

function ids(sort: SortKey): string[] {
  return sortPublications(base, sort).map((item) => item.id);
}

describe("sortPublications", () => {
  it("não altera a lista original", () => {
    const original = base.map((item) => item.id);
    sortPublications(base, "date");
    expect(base.map((item) => item.id)).toEqual(original);
  });

  it("ordena por data, deixando sem ano no fim", () => {
    expect(ids("date")).toEqual([
      "tese-recente",
      "artigo-recente",
      "antigo",
      "sem-ano",
    ]);
  });

  it("agrupa por fonte e por tipo", () => {
    expect(ids("source")).toEqual([
      "sem-ano",
      "tese-recente",
      "antigo",
      "artigo-recente",
    ]);
    expect(ids("type")).toEqual([
      "antigo",
      "artigo-recente",
      "sem-ano",
      "tese-recente",
    ]);
  });
});
