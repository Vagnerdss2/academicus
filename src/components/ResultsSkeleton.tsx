export function ResultsSkeleton() {
  return (
    <div className="container results-shell" aria-busy="true" aria-live="polite">
      <p className="sr-only">Consultando as fontes acadêmicas...</p>
      <div className="skeleton skeleton-search" />
      <div className="skeleton skeleton-heading" />
      <div className="results-layout">
        <aside className="skeleton skeleton-panel" />
        <div className="skeleton-results">
          {[0, 1, 2].map((index) => (
            <div className="skeleton skeleton-card" key={index}>
              <div className="skeleton-shimmer skeleton-chip" />
              <div className="skeleton-shimmer skeleton-line skeleton-line--lg" />
              <div className="skeleton-shimmer skeleton-line skeleton-line--md" />
              <div className="skeleton-shimmer skeleton-line skeleton-line--full" />
              <div className="skeleton-shimmer skeleton-line skeleton-line--full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
