interface SearchBarProps {
  query: string;
  variant: "hero" | "compact";
  inputId: string;
}

export function SearchBar({ query, variant, inputId }: SearchBarProps) {
  return (
    <form
      className={`search-bar search-bar--${variant}`}
      action="/buscar"
      method="get"
      role="search"
      key={query}
    >
      <label className="sr-only" htmlFor={inputId}>
        Tema da pesquisa
      </label>
      <svg
        className="search-bar__icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4.2-4.2" />
      </svg>
      <input
        id={inputId}
        name="q"
        type="search"
        defaultValue={query}
        placeholder="Ex.: educação inclusiva, formação docente..."
        maxLength={200}
        autoComplete="off"
        required
      />
      <button type="submit" className="btn btn--primary search-bar__button">
        Buscar
        <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}
