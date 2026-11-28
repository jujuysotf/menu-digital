import type { MouseEvent } from 'react';

interface HeaderProps {
  currentPath: '/' | '/admin';
  onNavigate: (path: '/' | '/admin') => void;
  onJumpToCategory?: (categoryId: string) => void;
}

export function Header({ currentPath, onNavigate, onJumpToCategory }: HeaderProps) {
  const handleBrandClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    onNavigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSectionLink = (e: MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    if (currentPath !== '/') {
      onNavigate('/');
      setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    if (onJumpToCategory && targetId !== 'el-local') {
      onJumpToCategory(targetId);
    } else {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="border-b border-[var(--sj-border)] bg-[var(--sj-surface)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zona 1: Marca en una sola línea sin subtítulos ni badges adjuntos */}
        <a
          href="/"
          onClick={handleBrandClick}
          className="font-display text-lg font-bold tracking-tight text-[var(--sj-ink)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--sj-accent)]"
        >
          Sabores Jujeños
        </a>

        {/* Zona 2: 4-5 enlaces de navegación concisos */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--sj-ink-muted)]"
        >
          <a
            href="#menu-diario"
            onClick={(e) => handleSectionLink(e, 'menu-diario')}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--sj-accent)] hover:underline underline-offset-4"
          >
            Menú Diario
          </a>
          <a
            href="#empanadas"
            onClick={(e) => handleSectionLink(e, 'empanadas')}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--sj-accent)] hover:underline underline-offset-4"
          >
            Empanadas
          </a>
          <a
            href="#cafeteria"
            onClick={(e) => handleSectionLink(e, 'cafeteria')}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--sj-accent)] hover:underline underline-offset-4"
          >
            Cafetería
          </a>
          <a
            href="#bebidas"
            onClick={(e) => handleSectionLink(e, 'bebidas')}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--sj-accent)] hover:underline underline-offset-4"
          >
            Bebidas
          </a>
          <a
            href="#el-local"
            onClick={(e) => handleSectionLink(e, 'el-local')}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--sj-accent)] hover:underline underline-offset-4"
          >
            El Local
          </a>
        </nav>

        {/* Zona 3: 1 acción principal */}
        <div className="flex items-center shrink-0">
          {currentPath === '/admin' ? (
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="min-h-[40px] rounded-lg border border-[var(--sj-border)] bg-[var(--sj-surface)] px-4 py-2 text-xs font-semibold text-[var(--sj-ink)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--sj-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sj-accent)]"
            >
              Ver Carta
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="min-h-[40px] rounded-lg bg-[var(--sj-accent)] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--sj-accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sj-accent)]"
            >
              Administrar
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
