import { describe, expect, it } from "vitest";
import {
  ANPED_NATIONAL_MEETINGS,
  ANPED_REGIONAL_MEETINGS,
  ANPED_REGIONS,
} from "@/lib/anped/meetings";

describe("catálogo de reuniões da ANPEd", () => {
  it("lista as 41 reuniões nacionais em ordem decrescente de edição", () => {
    expect(ANPED_NATIONAL_MEETINGS).toHaveLength(41);
    expect(ANPED_NATIONAL_MEETINGS.map((meeting) => meeting.edition)).toEqual(
      Array.from({ length: 41 }, (_, index) => 41 - index),
    );
    expect(ANPED_NATIONAL_MEETINGS[0]).toMatchObject({
      edition: 41,
      location: "Manaus (AM)",
      period: "Outubro de 2023",
      year: 2023,
      siteUrl: "https://nacionais.anped.org.br/41/",
    });
    expect(ANPED_NATIONAL_MEETINGS.at(-1)).toMatchObject({
      edition: 1,
      location: "Fortaleza (CE)",
      year: 1978,
      siteUrl: null,
    });
    expect(
      ANPED_NATIONAL_MEETINGS.filter((meeting) => meeting.siteUrl !== null),
    ).toHaveLength(16);
    expect(
      ANPED_NATIONAL_MEETINGS.find((meeting) => meeting.edition === 39),
    ).toMatchObject({
      siteUrl: null,
      anaisUrl: "https://anais.anped.org.br/39reuniao",
    });
    expect(
      ANPED_NATIONAL_MEETINGS.find((meeting) => meeting.edition === 40),
    ).toMatchObject({
      siteUrl: null,
      anaisUrl: "https://anais.anped.org.br/40reuniao",
    });
    expect(
      ANPED_NATIONAL_MEETINGS.find((meeting) => meeting.edition === 33),
    ).toMatchObject({ siteUrl: null });
  });

  it("lista as 20 reuniões regionais, quatro por região", () => {
    expect(ANPED_REGIONAL_MEETINGS).toHaveLength(20);
    for (const region of ANPED_REGIONS) {
      expect(
        ANPED_REGIONAL_MEETINGS.filter(
          (meeting) => meeting.region === region,
        ),
      ).toHaveLength(4);
    }
    expect(ANPED_REGIONAL_MEETINGS[0]).toMatchObject({
      slug: "node/25",
      title: "XV Reunião Regional da ANPEd Sul",
      region: "Sul",
      year: 2024,
    });
    expect(
      ANPED_REGIONAL_MEETINGS.find(
        (meeting) => meeting.slug === "norte2020",
      ),
    ).toMatchObject({
      title: "3ª Reunião Científica da ANPEd-Norte",
      region: "Norte",
      year: 2021,
    });
  });

  it("aponta todos os links para o domínio oficial dos anais regionais", () => {
    for (const meeting of ANPED_REGIONAL_MEETINGS) {
      const url = new URL(meeting.url);
      expect(url.protocol).toBe("https:");
      expect(url.hostname).toBe("anais.anped.org.br");
      expect(url.pathname).toBe(`/regionais/${meeting.slug}`);
    }
    for (const meeting of ANPED_NATIONAL_MEETINGS) {
      if (meeting.siteUrl) {
        expect(new URL(meeting.siteUrl).hostname).toMatch(
          /(^|\.)anped\.org\.br$/,
        );
      }
      if (meeting.anaisUrl) {
        const url = new URL(meeting.anaisUrl);
        expect(url.protocol).toBe("https:");
        expect(url.hostname).toBe("anais.anped.org.br");
        expect(url.pathname).toBe(`/${meeting.edition}reuniao`);
      }
    }
  });
});
