import Link from "next/link";
import { SearchBar } from "@/components/SearchBar";
import { INTEGRATION_LABELS } from "@/lib/search/labels";
import { SOURCE_DEFINITIONS } from "@/lib/search/sources/definitions";
import { POPULAR_THEMES } from "@/lib/themes";

const PRECISION_STEPS = [
  {
    number: "01",
    title: "Termos e frases",
    text: "A busca ignora acentos e palavras vazias, reconhece frases entre aspas, exclui termos com sinal de menos e pode exigir todos os termos.",
  },
  {
    number: "02",
    title: "Tipo certo de publicação",
    text: "Artigos de revista e teses/dissertações são universos distintos. Filtre por tipo, por fonte e por intervalo de anos.",
  },
  {
    number: "03",
    title: "Ranking transparente",
    text: "Título, palavras-chave e resumo têm pesos diferentes. Ordene por aderência, data, fonte ou tipo de publicação e veja onde o termo apareceu em cada card.",
  },
] as const;

export default function Home() {
  return (
    <div className="home">
      <section className="hero container" id="buscar">
        <div className="hero__copy">
          <p className="eyebrow">
            <span className="eyebrow__dot" aria-hidden="true" />
            Pesquisa acadêmica brasileira, sem ruído
          </p>
          <h1 className="hero__title">
            Encontre o que a pesquisa já <em>sabe</em>.
          </h1>
          <p className="hero__lead">
            Um buscador para artigos de revista e teses/dissertações. Reúne
            BDTD, SciELO, CAPES, ANPEd, PPGE/UFES, Repositório UFES e Google
            Acadêmico com filtros de precisão e origem sempre visível.
          </p>

          <SearchBar query="" variant="hero" inputId="home-search" />

          <div className="theme-chips">
            <span className="theme-chips__label">Experimente:</span>
            {POPULAR_THEMES.map((theme) => (
              <Link
                className="theme-chip"
                href={`/buscar?q=${encodeURIComponent(theme)}`}
                key={theme}
              >
                {theme}
              </Link>
            ))}
          </div>

          <p className="hero__note">
            Cada resultado informa a fonte de origem. Você também pode abrir a
            busca diretamente no site de cada fonte.
          </p>
        </div>

        <div className="hero__visual" aria-hidden="true">
          <div className="catalog-card catalog-card--back" />
          <div className="catalog-card catalog-card--mid" />
          <div className="catalog-card">
            <div className="catalog-card__top">
              <span>Ficha de busca</span>
              <span>Nº 01</span>
            </div>
            <p className="catalog-card__label">Tema</p>
            <p className="catalog-card__query">educação inclusiva</p>
            <div className="catalog-card__grid">
              <div>
                <span>Tipo</span>
                <strong>Artigo de revista</strong>
              </div>
              <div>
                <span>Recorte</span>
                <strong>2015–2026</strong>
              </div>
            </div>
            <div className="catalog-card__sources">
              <span>BDTD</span>
              <span>SciELO</span>
              <span>PPGE/UFES</span>
              <span>Repositório UFES</span>
              <span>+3</span>
            </div>
            <div className="catalog-card__score">
              <div>
                <span>Aderência</span>
                <strong>2 de 2 termos</strong>
              </div>
              <div className="catalog-bars">
                <span />
                <span />
                <span />
                <span />
                <span className="is-empty" />
              </div>
            </div>
            <div className="catalog-card__stamp">precisão</div>
          </div>
          <p className="catalog-caption">
            <span className="catalog-caption__dot" />
            A busca mostra por que cada resultado entrou.
          </p>
        </div>
      </section>

      <section className="sources-section container" id="fontes">
        <div className="section-heading">
          <p className="eyebrow">De onde vêm os resultados</p>
          <h2>Sete fontes, cada uma com seu papel.</h2>
          <p>
            Cada fonte tem um papel diferente no levantamento. O Academicus
            indica a origem dos resultados e oferece o caminho para continuar a
            busca no site original.
          </p>
        </div>

        <div className="source-grid">
          {SOURCE_DEFINITIONS.map((source, index) => {
            const integrationLabel = INTEGRATION_LABELS[source.integration];

            return (
              <article
                className={`source-card source-card--${source.integration}`}
                key={source.id}
              >
                <div className="source-card__top">
                  <span className="source-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {integrationLabel ? (
                    <span
                      className={`mini-badge mini-badge--${source.integration}`}
                    >
                      {integrationLabel}
                    </span>
                  ) : null}
                </div>
                <h3>{source.name}</h3>
                <p>{source.description}</p>
                {source.id === "anped" ? (
                  <Link className="source-card__link" href="/anped">
                    Ver reuniões nacionais e regionais{" "}
                    <span aria-hidden="true">→</span>
                  </Link>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>

      <section className="precision-wrap container" id="precisao">
        <div className="precision-band">
          <div className="precision-band__intro">
            <p className="eyebrow eyebrow--light">Como a precisão acontece</p>
            <h2>
              Menos resultados soltos. Mais evidência de por que cada um ficou.
            </h2>
          </div>
          <ol className="precision-steps">
            {PRECISION_STEPS.map((step) => (
              <li key={step.number}>
                <span className="precision-step__number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
