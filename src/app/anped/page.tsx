import type { Metadata } from "next";
import {
  ANPED_NATIONAL_ANAIS_URL,
  ANPED_NATIONAL_MEETINGS,
  ANPED_NATIONAL_PAGE_URL,
  ANPED_REGIONAL_ANAIS_URL,
  ANPED_REGIONAL_MEETINGS,
  ANPED_REGIONAL_PAGE_URL,
  ANPED_REGIONS,
} from "@/lib/anped/meetings";

export const metadata: Metadata = {
  title: "Reuniões da ANPEd",
  description:
    "Catálogo das reuniões nacionais e regionais da ANPEd, com links para os anais e páginas oficiais de cada edição.",
};

const REGIONAL_BY_REGION = ANPED_REGIONS.map((region) => ({
  region,
  meetings: ANPED_REGIONAL_MEETINGS.filter(
    (meeting) => meeting.region === region,
  ).sort((a, b) => b.year - a.year),
}));

const FIRST_YEAR = Math.min(
  ...ANPED_NATIONAL_MEETINGS.map((meeting) => meeting.year),
  ...ANPED_REGIONAL_MEETINGS.map((meeting) => meeting.year),
);
const LAST_YEAR = Math.max(
  ...ANPED_NATIONAL_MEETINGS.map((meeting) => meeting.year),
  ...ANPED_REGIONAL_MEETINGS.map((meeting) => meeting.year),
);

export default function AnpedMeetingsPage() {
  return (
    <div className="anped-page">
      <section className="anped-hero container" aria-labelledby="anped-title">
        <p className="eyebrow">
          <span className="eyebrow__dot" aria-hidden="true" />
          Acervo ANPEd
        </p>
        <h1 id="anped-title">Reuniões nacionais e regionais da ANPEd.</h1>
        <p className="anped-hero__lead">
          O catálogo reúne as edições nacionais e regionais da Associação
          Nacional de Pós-Graduação e Pesquisa em Educação, com o ano, a sede
          quando divulgada oficialmente e o caminho para os anais ou para o site
          de cada reunião.
        </p>

        <div className="anped-hero__actions">
          <a className="btn btn--primary" href="#nacionais">
            Reuniões nacionais
          </a>
          <a className="btn btn--ghost" href="#regionais">
            Reuniões regionais
          </a>
        </div>

        <ul className="anped-links" aria-label="Páginas oficiais da ANPEd">
          <li>
            <a
              href={ANPED_NATIONAL_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Página oficial das nacionais{" "}
              <span aria-hidden="true">↗</span>
            </a>
          </li>
          <li>
            <a
              href={ANPED_NATIONAL_ANAIS_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Anais nacionais <span aria-hidden="true">↗</span>
            </a>
          </li>
          <li>
            <a
              href={ANPED_REGIONAL_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Página oficial das regionais{" "}
              <span aria-hidden="true">↗</span>
            </a>
          </li>
          <li>
            <a
              href={ANPED_REGIONAL_ANAIS_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Anais regionais <span aria-hidden="true">↗</span>
            </a>
          </li>
        </ul>

        <dl className="anped-facts">
          <div className="anped-fact">
            <dt>Reuniões nacionais</dt>
            <dd>{ANPED_NATIONAL_MEETINGS.length}</dd>
          </div>
          <div className="anped-fact">
            <dt>Reuniões regionais</dt>
            <dd>{ANPED_REGIONAL_MEETINGS.length}</dd>
          </div>
          <div className="anped-fact">
            <dt>Período coberto</dt>
            <dd>
              {FIRST_YEAR}–{LAST_YEAR}
            </dd>
          </div>
        </dl>
      </section>

      <section
        className="anped-section container"
        id="nacionais"
        aria-labelledby="anped-nacionais-title"
      >
        <div className="section-heading">
          <p className="eyebrow">Reuniões Nacionais</p>
          <h2 id="anped-nacionais-title">Da 41ª à 1ª Reunião Nacional.</h2>
          <p>
            As edições mais recentes têm site próprio. Quando não há site, o
            link leva ao acervo de anais das reuniões nacionais da ANPEd.
          </p>
        </div>

        <ol className="anped-grid">
          {ANPED_NATIONAL_MEETINGS.map((meeting) => (
            <li className="anped-card" key={meeting.edition}>
              <div className="anped-card__top">
                <span className="anped-edition">{meeting.edition}ª</span>
                <span className="anped-year">{meeting.year}</span>
              </div>
              <h3>{meeting.edition}ª Reunião Nacional da ANPEd</h3>
              <p className="anped-card__meta">
                {meeting.location} · {meeting.period}
              </p>
              {meeting.siteUrl ? (
                <a
                  className="anped-card__link"
                  href={meeting.siteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Site oficial da edição{" "}
                  <span aria-hidden="true">↗</span>
                </a>
              ) : (
                <a
                  className="anped-card__link anped-card__link--muted"
                  href={meeting.anaisUrl ?? ANPED_NATIONAL_ANAIS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {meeting.anaisUrl
                    ? `Anais da ${meeting.edition}ª edição`
                    : "Anais da ANPEd"}{" "}
                  <span aria-hidden="true">↗</span>
                </a>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section
        className="anped-section anped-section--last container"
        id="regionais"
        aria-labelledby="anped-regionais-title"
      >
        <div className="section-heading">
          <p className="eyebrow">Reuniões Regionais</p>
          <h2 id="anped-regionais-title">Cinco regiões, quatro edições cada.</h2>
          <p>
            O catálogo regional reúne as edições de Sul, Sudeste, Nordeste,
            Norte e Centro-Oeste listadas nos anais oficiais da ANPEd. Cada
            link abre a página da reunião no portal de anais.
          </p>
        </div>

        <div className="anped-region-grid">
          {REGIONAL_BY_REGION.map(({ region, meetings }) => (
            <article className="anped-region" key={region}>
              <div className="anped-region__head">
                <h3>{region}</h3>
                <span className="anped-region__count">
                  {meetings.length} edições
                </span>
              </div>
              <ol className="anped-region-list">
                {meetings.map((meeting) => (
                  <li className="anped-region-item" key={meeting.slug}>
                    <span className="anped-region-item__year">
                      {meeting.year}
                    </span>
                    <a
                      href={meeting.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {meeting.title}{" "}
                      <span aria-hidden="true">↗</span>
                    </a>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
