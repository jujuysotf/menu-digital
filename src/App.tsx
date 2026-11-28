import { useCallback, useEffect, useState } from 'react';
import { AdminPanel } from './components/AdminPanel.tsx';
import { Header } from './components/Header.tsx';
import { MenuCatalog } from './components/MenuCatalog.tsx';
import type { CategoryId, MenuData } from './types/menu.ts';

function resolvePath(): '/' | '/admin' {
  return window.location.pathname.startsWith('/admin') ? '/admin' : '/';
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<'/' | '/admin'>(resolvePath);
  const [menuData, setMenuData] = useState<MenuData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryId | 'all'>('all');
  // Token almacenado únicamente en memoria (no en localStorage ni sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);

  const loadMenu = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/menu');
      if (!res.ok) throw new Error('No pudimos cargar el menú.');
      const data = (await res.json()) as MenuData;
      setMenuData(data);
    } catch {
      setLoadError('No pudimos conectar con el servidor para cargar la carta.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(resolvePath());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: '/' | '/admin') => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleJumpToCategory = useCallback((categoryId: string) => {
    setActiveCategory('all');
    setTimeout(() => {
      document.getElementById(categoryId)?.scrollIntoView({ behavior: 'smooth' });
    }, 30);
  }, []);

  return (
    <div className="min-h-screen bg-[var(--sj-bg)] text-[var(--sj-ink)]">
      <Header
        currentPath={currentPath}
        onNavigate={navigate}
        onJumpToCategory={handleJumpToCategory}
      />

      {loading && !menuData ? (
        <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-[var(--sj-ink-muted)]">
          Cargando la carta de Sabores Jujeños...
        </div>
      ) : loadError || !menuData ? (
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <p className="text-sm font-medium text-[var(--sj-ink)]">{loadError}</p>
          <button
            type="button"
            onClick={loadMenu}
            className="mt-4 min-h-[44px] rounded-xl bg-[var(--sj-accent)] px-5 py-2 text-sm font-semibold text-white"
          >
            Reintentar
          </button>
        </div>
      ) : currentPath === '/admin' ? (
        <AdminPanel
          data={menuData}
          authToken={authToken}
          onAuthTokenChange={setAuthToken}
          onDataUpdate={setMenuData}
          onExitToMenu={() => navigate('/')}
        />
      ) : (
        <MenuCatalog
          data={menuData}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          onOpenAdmin={() => navigate('/admin')}
        />
      )}
    </div>
  );
}
