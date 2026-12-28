import { describe, expect, it } from "vitest";
import { parseQuery } from "@/lib/search/query";
import { scorePublication } from "@/lib/search/scoring";
import { makeDraft } from "./helpers";

describe("scorePublication", () => {
  it("pontua melhor resultados com os termos no título", () => {
    const parsed = parseQuery("educação inclusiva");
    const full = makeDraft({
      title: "Educação inclusiva e direitos humanos",
      keywords: ["educação inclusiva"],
      abstract: "Discute a educação inclusiva na escola pública.",
    });
    const onlyOne = makeDraft({
      title: "Educação e sociedade",
      keywords: ["sociedade"],
      abstract: "Um estudo sobre educação.",
    });

    const fullMatch = scorePublication(full, parsed, true);
    const partialMatch = scorePublication(onlyOne, parsed, true);

    expect(fullMatch).not.toBeNull();
    expect(fullMatch?.matchedFields).toEqual([
      "title",
      "keywords",
      "abstract",
      "meta",
    ]);
    expect(fullMatch?.matchedTerms).toEqual(["educacao", "inclusiva"]);
    expect(fullMatch?.score).toBeGreaterThan(0);
    expect(partialMatch).toBeNull();
  });

  it("aceita correspondência parcial quando o modo precisão está desligado", () => {
    const parsed = parseQuery("educação inclusiva");
    const partial = makeDraft({
      title: "Educação e sociedade",
      keywords: [],
      abstract: "",
      venue: "Revista de Educação",
    });

    expect(scorePublication(partial, parsed, true)).toBeNull();

    const relaxed = scorePublication(partial, parsed, false);
    expect(relaxed).not.toBeNull();
    expect(relaxed?.matchedTerms).toEqual(["educacao"]);
    expect(relaxed?.matchedFields).toEqual(["title", "meta"]);
  });

  it("trata frases como sequência exata", () => {
    const parsed = parseQuery('"educação inclusiva"');
    const exact = makeDraft({
      title: "Educação inclusiva: um direito",
      keywords: [],
      abstract: "",
    });
    const reversed = makeDraft({
      title: "Inclusiva educação: um direito",
      keywords: [],
      abstract: "",
    });

    const exactMatch = scorePublication(exact, parsed, true);
    expect(exactMatch).not.toBeNull();
    expect(exactMatch?.matchedFields).toEqual(["title"]);
    expect(scorePublication(reversed, parsed, true)).toBeNull();
  });

  it("descarta resultados que contêm um termo excluído", () => {
    const parsed = parseQuery('"educação inclusiva" -privada');
    const publicSchool = makeDraft({
      title: "Educação inclusiva na escola pública",
      keywords: [],
      abstract: "Experiência em rede pública.",
    });
    const privateSchool = makeDraft({
      title: "Educação inclusiva na escola privada",
      keywords: [],
      abstract: "Experiência em rede privada.",
    });

    expect(scorePublication(publicSchool, parsed, true)).not.toBeNull();
    expect(scorePublication(privateSchool, parsed, true)).toBeNull();
  });

  it("dá mais peso ao título do que ao resumo", () => {
    const parsed = parseQuery("educação inclusiva");
    const titleMatch = makeDraft({
      title: "Educação inclusiva na prática",
      keywords: [],
      abstract: "",
    });
    const abstractMatch = makeDraft({
      title: "Um estudo de caso brasileiro",
      keywords: [],
      abstract: "Aborda a educação inclusiva na prática.",
    });

    const titleScore = scorePublication(titleMatch, parsed, true)?.score ?? 0;
    const abstractScore =
      scorePublication(abstractMatch, parsed, true)?.score ?? 0;

    expect(titleScore).toBeGreaterThan(abstractScore);
  });
});
