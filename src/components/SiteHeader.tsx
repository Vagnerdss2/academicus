import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link href="/" className="brand" aria-label="Academicus — página inicial">
          <span className="brand__mark" aria-hidden="true">
            A
          </span>
          <span className="brand__text">
            <span className="brand__name">Academicus</span>
            <span className="brand__tagline">pesquisa acadêmica por tema</span>
          </span>
        </Link>

        <nav className="site-nav" aria-label="Navegação principal">
          <Link href="/#buscar">Buscar</Link>
          <Link href="/#fontes">Fontes</Link>
          <Link href="/anped">Reuniões ANPEd</Link>
          <Link href="/#precisao">Precisão</Link>
        </nav>

        <span className="header-badge">MVP · 6 fontes</span>
      </div>
    </header>
  );
}
