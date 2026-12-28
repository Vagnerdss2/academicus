import {
  PUBLICATION_TYPE_LABELS,
  describeMatchedFields,
} from "@/lib/search/labels";
import { SOURCE_DEFINITION_BY_ID } from "@/lib/search/sources/definitions";
import type { Publication } from "@/lib/search/types";

function formatAuthors(authors: readonly string[]): string {
  if (authors.length === 0) {
    return "Autoria não informada";
  }
  if (authors.length <= 3) {
    return authors.join(", ");
  }
  return `${authors.slice(0, 3).join(", ")} et al.`;
}

function formatDoiUrl(doi: string): string {
  return `https://doi.org/${doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")}`;
}

export function ResultCard({ publication }: { publication: Publication }) {
  const matchDescription = describeMatchedFields(publication.matchedFields);
  const keywords = publication.keywords.slice(0, 4);

  return (
    <article className="result-card">
      <div className="result-card__top">
        <span className={`type-badge type-badge--${publication.type}`}>
          {PUBLICATION_TYPE_LABELS[publication.type]}
        </span>
        <div className="result-card__sources" aria-label="Fontes">
          {publication.sources.map((sourceId) => (
            <span
              className={`source-tag source-tag--${sourceId}`}
              key={sourceId}
            >
              {SOURCE_DEFINITION_BY_ID[sourceId].name}
            </span>
          ))}
        </div>
        <span className="result-card__year">
          {publication.year ?? "Ano não informado"}
        </span>
      </div>

      <h2 className="result-card__title">
        <a href={publication.url} target="_blank" rel="noopener noreferrer">
          {publication.title}
        </a>
      </h2>

      <p className="result-card__authors">
        {formatAuthors(publication.authors)}
      </p>

      {publication.venue ? (
        <p className="result-card__venue">{publication.venue}</p>
      ) : null}

      {publication.abstract ? (
        <p className="result-card__abstract">{publication.abstract}</p>
      ) : null}

      {keywords.length > 0 ? (
        <ul className="keyword-list" aria-label="Palavras-chave">
          {keywords.map((keyword) => (
            <li key={keyword}>{keyword}</li>
          ))}
        </ul>
      ) : null}

      <div className="result-card__footer">
        {matchDescription.length > 0 ? (
          <span className="match-note">
            <span className="match-note__dot" aria-hidden="true" />
            Correspondência em {matchDescription}
          </span>
        ) : (
          <span />
        )}

        <div className="result-card__links">
          {publication.doi ? (
            <a
              href={formatDoiUrl(publication.doi)}
              target="_blank"
              rel="noopener noreferrer"
            >
              doi:{publication.doi}
            </a>
          ) : null}
          <a
            href={publication.url}
            target="_blank"
            rel="noopener noreferrer"
            className="result-card__open"
          >
            Abrir na fonte <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </article>
  );
}
