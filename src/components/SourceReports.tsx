import { SOURCE_STATE_LABELS } from "@/lib/search/labels";
import type { SourceReport } from "@/lib/search/types";

export function SourceReports({
  reports,
  idPrefix = "sources",
}: {
  reports: readonly SourceReport[];
  idPrefix?: string;
}) {
  if (reports.length === 0) {
    return null;
  }

  const headingId = `${idPrefix}-fontes-consultadas`;

  return (
    <section className="source-reports" aria-labelledby={headingId}>
      <h2 className="filter-title" id={headingId}>
        Fontes consultadas
      </h2>
      <ul className="source-report-list">
        {reports.map((report) => (
          <li
            className={`source-report source-report--${report.state}`}
            key={report.id}
          >
            <div className="source-report__head">
              <span className="source-report__name">{report.name}</span>
              <span className={`state-badge state-badge--${report.state}`}>
                {SOURCE_STATE_LABELS[report.state]}
                {report.state === "live" && report.count > 0
                  ? ` · ${report.count}`
                  : ""}
              </span>
            </div>
            <p className="source-report__message">{report.message}</p>
            <a
              className="source-report__link"
              href={report.searchUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Abrir busca externa <span aria-hidden="true">↗</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
