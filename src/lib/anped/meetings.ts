export const ANPED_REGIONS = [
  "Sul",
  "Sudeste",
  "Nordeste",
  "Norte",
  "Centro-Oeste",
] as const;

export type AnpedRegion = (typeof ANPED_REGIONS)[number];

export interface AnpedNationalMeeting {
  edition: number;
  location: string;
  period: string;
  year: number;
  siteUrl: string | null;
  /** Página oficial dos anais da edição, quando o site próprio não está disponível. */
  anaisUrl?: string;
}

export interface AnpedRegionalMeeting {
  slug: string;
  title: string;
  region: AnpedRegion;
  year: number;
  url: string;
}

export const ANPED_NATIONAL_MEETINGS: readonly AnpedNationalMeeting[] = [
  {
    edition: 41,
    location: "Manaus (AM)",
    period: "Outubro de 2023",
    year: 2023,
    siteUrl: "https://nacionais.anped.org.br/41/",
  },
  {
    edition: 40,
    location: "Belém (PA)",
    period: "Outubro de 2021",
    year: 2021,
    siteUrl: null,
    anaisUrl: "https://anais.anped.org.br/40reuniao",
  },
  {
    edition: 39,
    location: "Niterói (RJ)",
    period: "Outubro de 2019",
    year: 2019,
    siteUrl: null,
    anaisUrl: "https://anais.anped.org.br/39reuniao",
  },
  {
    edition: 38,
    location: "São Luís (MA)",
    period: "Outubro de 2017",
    year: 2017,
    siteUrl: "http://38reuniao.anped.org.br",
  },
  {
    edition: 37,
    location: "Florianópolis (SC)",
    period: "Outubro de 2015",
    year: 2015,
    siteUrl: "http://37reuniao.anped.org.br/",
  },
  {
    edition: 36,
    location: "Goiânia (GO)",
    period: "Outubro de 2013",
    year: 2013,
    siteUrl: "http://36reuniao.anped.org.br",
  },
  {
    edition: 35,
    location: "Porto de Galinhas (PE)",
    period: "Outubro de 2012",
    year: 2012,
    siteUrl: "http://35reuniao.anped.org.br/",
  },
  {
    edition: 34,
    location: "Natal (RN)",
    period: "Outubro de 2011",
    year: 2011,
    siteUrl: "http://34reuniao.anped.org.br/",
  },
  {
    edition: 33,
    location: "Caxambu (MG)",
    period: "Outubro de 2010",
    year: 2010,
    siteUrl: null,
  },
  {
    edition: 32,
    location: "Caxambu (MG)",
    period: "Outubro de 2009",
    year: 2009,
    siteUrl: "http://32reuniao.anped.org.br/",
  },
  {
    edition: 31,
    location: "Caxambu (MG)",
    period: "Outubro de 2008",
    year: 2008,
    siteUrl: "http://31reuniao.anped.org.br/",
  },
  {
    edition: 30,
    location: "Caxambu (MG)",
    period: "Outubro de 2007",
    year: 2007,
    siteUrl: "http://30reuniao.anped.org.br/",
  },
  {
    edition: 29,
    location: "Caxambu (MG)",
    period: "Outubro de 2006",
    year: 2006,
    siteUrl: "http://29reuniao.anped.org.br/",
  },
  {
    edition: 28,
    location: "Caxambu (MG)",
    period: "Outubro de 2005",
    year: 2005,
    siteUrl: "http://28reuniao.anped.org.br/",
  },
  {
    edition: 27,
    location: "Caxambu (MG)",
    period: "Novembro de 2004",
    year: 2004,
    siteUrl: "http://27reuniao.anped.org.br/",
  },
  {
    edition: 26,
    location: "Caxambu (MG)",
    period: "Novembro de 2004",
    year: 2004,
    siteUrl: "http://26reuniao.anped.org.br/",
  },
  {
    edition: 25,
    location: "Caxambu (MG)",
    period: "Outubro de 2002",
    year: 2002,
    siteUrl: "http://25reuniao.anped.org.br/",
  },
  {
    edition: 24,
    location: "Caxambu (MG)",
    period: "Outubro de 2001",
    year: 2001,
    siteUrl: "http://24reuniao.anped.org.br/",
  },
  {
    edition: 23,
    location: "Caxambu (MG)",
    period: "Setembro de 2000",
    year: 2000,
    siteUrl: "http://23reuniao.anped.org.br/",
  },
  {
    edition: 22,
    location: "Caxambu (MG)",
    period: "Setembro de 1999",
    year: 1999,
    siteUrl: null,
  },
  {
    edition: 21,
    location: "Caxambu (MG)",
    period: "Setembro de 1998",
    year: 1998,
    siteUrl: null,
  },
  {
    edition: 20,
    location: "Caxambu (MG)",
    period: "Setembro de 1997",
    year: 1997,
    siteUrl: null,
  },
  {
    edition: 19,
    location: "Caxambu (MG)",
    period: "Setembro de 1996",
    year: 1996,
    siteUrl: null,
  },
  {
    edition: 18,
    location: "Caxambu (MG)",
    period: "Setembro de 1995",
    year: 1995,
    siteUrl: null,
  },
  {
    edition: 17,
    location: "Caxambu (MG)",
    period: "Outubro de 1994",
    year: 1994,
    siteUrl: null,
  },
  {
    edition: 16,
    location: "Caxambu (MG)",
    period: "Setembro de 1993",
    year: 1993,
    siteUrl: null,
  },
  {
    edition: 15,
    location: "Caxambu (MG)",
    period: "Setembro de 1992",
    year: 1992,
    siteUrl: null,
  },
  {
    edition: 14,
    location: "São Paulo (SP)",
    period: "Setembro de 1991",
    year: 1991,
    siteUrl: null,
  },
  {
    edition: 13,
    location: "Belo Horizonte (MG)",
    period: "Outubro de 1990",
    year: 1990,
    siteUrl: null,
  },
  {
    edition: 12,
    location: "São Paulo (SP)",
    period: "Maio de 1989",
    year: 1989,
    siteUrl: null,
  },
  {
    edition: 11,
    location: "Porto Alegre (RS)",
    period: "Abril de 1988",
    year: 1988,
    siteUrl: null,
  },
  {
    edition: 10,
    location: "Salvador (BA)",
    period: "Maio de 1987",
    year: 1987,
    siteUrl: null,
  },
  {
    edition: 9,
    location: "Rio de Janeiro (RJ)",
    period: "Junho de 1986",
    year: 1986,
    siteUrl: null,
  },
  {
    edition: 8,
    location: "São Paulo (SP)",
    period: "Maio de 1985",
    year: 1985,
    siteUrl: null,
  },
  {
    edition: 7,
    location: "Brasília (DF)",
    period: "Maio de 1984",
    year: 1984,
    siteUrl: null,
  },
  {
    edition: 6,
    location: "Vitória (ES)",
    period: "1983",
    year: 1983,
    siteUrl: null,
  },
  {
    edition: 5,
    location: "Rio de Janeiro (RJ)",
    period: "Março de 1982",
    year: 1982,
    siteUrl: null,
  },
  {
    edition: 4,
    location: "Belo Horizonte (MG)",
    period: "Março de 1981",
    year: 1981,
    siteUrl: null,
  },
  {
    edition: 3,
    location: "Salvador (BA)",
    period: "Novembro de 1979",
    year: 1979,
    siteUrl: null,
  },
  {
    edition: 2,
    location: "São Paulo (SP)",
    period: "1979",
    year: 1979,
    siteUrl: null,
  },
  {
    edition: 1,
    location: "Fortaleza (CE)",
    period: "1978",
    year: 1978,
    siteUrl: null,
  },
];

export const ANPED_REGIONAL_MEETINGS: readonly AnpedRegionalMeeting[] = [
  {
    slug: "node/25",
    title: "XV Reunião Regional da ANPEd Sul",
    region: "Sul",
    year: 2024,
    url: "https://anais.anped.org.br/regionais/node/25",
  },
  {
    slug: "node/24",
    title: "16ª Reunião Científica Regional da ANPEd – Sudeste",
    region: "Sudeste",
    year: 2024,
    url: "https://anais.anped.org.br/regionais/node/24",
  },
  {
    slug: "node/23",
    title: "XXVII Encontro de Pesquisa Educacional do Nordeste – Reunião Científica Regional – ANPEd Nordeste",
    region: "Nordeste",
    year: 2024,
    url: "https://anais.anped.org.br/regionais/node/23",
  },
  {
    slug: "node/22",
    title: "5ª Reunião Científica Regional da ANPEd Norte",
    region: "Norte",
    year: 2024,
    url: "https://anais.anped.org.br/regionais/node/22",
  },
  {
    slug: "centro-oeste2024",
    title: "XVII Reunião Regional da ANPEd Centro-oeste",
    region: "Centro-Oeste",
    year: 2024,
    url: "https://anais.anped.org.br/regionais/centro-oeste2024",
  },
  {
    slug: "sudeste2022",
    title: "15a Reunião da ANPEd – Sudeste",
    region: "Sudeste",
    year: 2022,
    url: "https://anais.anped.org.br/regionais/sudeste2022",
  },
  {
    slug: "nordeste2022",
    title: "XVI Encontro de Pesquisa Educacional do Nordeste – Reunião Científica Regional Nordeste da Associação Nacional de Pós-Graduação e Pesquisa em Educação – ANPEd Nordeste",
    region: "Nordeste",
    year: 2022,
    url: "https://anais.anped.org.br/regionais/nordeste2022",
  },
  {
    slug: "norte2022",
    title: "4ª Reunião Científica da ANPEd Norte",
    region: "Norte",
    year: 2022,
    url: "https://anais.anped.org.br/regionais/norte2022",
  },
  {
    slug: "sul2022",
    title: "XIV ANPED SUL",
    region: "Sul",
    year: 2022,
    url: "https://anais.anped.org.br/regionais/sul2022",
  },
  {
    slug: "centrooeste2022",
    title: "XVI Reunião da Anped Centro-Oeste",
    region: "Centro-Oeste",
    year: 2022,
    url: "https://anais.anped.org.br/regionais/centrooeste2022",
  },
  {
    slug: "norte2020",
    title: "3ª Reunião Científica da ANPEd-Norte",
    region: "Norte",
    year: 2021,
    url: "https://anais.anped.org.br/regionais/norte2020",
  },
  {
    slug: "nordeste2020",
    title: "XXV EPEN - Reunião Científica Regional Nordeste da Associação Nacional de Pesquisa e Pós-Graduação em Educação",
    region: "Nordeste",
    year: 2020,
    url: "https://anais.anped.org.br/regionais/nordeste2020",
  },
  {
    slug: "sudeste2020",
    title: "14a Reunião da ANPEd – Sudeste",
    region: "Sudeste",
    year: 2020,
    url: "https://anais.anped.org.br/regionais/sudeste2020",
  },
  {
    slug: "sul2020",
    title: "XIII Reunião Científica da ANPEd-Sul",
    region: "Sul",
    year: 2020,
    url: "https://anais.anped.org.br/regionais/sul2020",
  },
  {
    slug: "centrooeste2020",
    title: "XV Reunião Regional da ANPED Centro-Oeste (ANPED-CO)",
    region: "Centro-Oeste",
    year: 2020,
    url: "https://anais.anped.org.br/regionais/centrooeste2020",
  },
  {
    slug: "nordeste2018-0",
    title: "XXIV Encontro de Pesquisa Educacional do Nordeste - Reunião Científica Regional da ANPEd",
    region: "Nordeste",
    year: 2018,
    url: "https://anais.anped.org.br/regionais/nordeste2018-0",
  },
  {
    slug: "norte2018-0",
    title: "2ª Reunião Científica Regional Norte da ANPEd",
    region: "Norte",
    year: 2018,
    url: "https://anais.anped.org.br/regionais/norte2018-0",
  },
  {
    slug: "centrooeste2018-0",
    title: "XIV ANPED-CO",
    region: "Centro-Oeste",
    year: 2018,
    url: "https://anais.anped.org.br/regionais/centrooeste2018-0",
  },
  {
    slug: "sudeste2018",
    title: "13a Reunião Científica Regional da ANPEd-Sudeste",
    region: "Sudeste",
    year: 2018,
    url: "https://anais.anped.org.br/regionais/sudeste2018",
  },
  {
    slug: "sul2018",
    title: "XII ANPEd-SUL",
    region: "Sul",
    year: 2018,
    url: "https://anais.anped.org.br/regionais/sul2018",
  },
];

export const ANPED_NATIONAL_PAGE_URL = "https://anped.org.br/reunioes-nacionais/";
export const ANPED_REGIONAL_PAGE_URL = "https://anped.org.br/reunioes-regionais/";
export const ANPED_NATIONAL_ANAIS_URL = "https://anais.anped.org.br/";
export const ANPED_REGIONAL_ANAIS_URL = "https://anais.anped.org.br/regionais/";
