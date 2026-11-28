import { CalendarDays, Clock, MapPin, Phone, Search, Utensils, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CategoryId, DietaryTag, MenuCategory, MenuData, MenuItem } from '../types/menu.ts';
import { formatArs, normalizeText, sanitizeImageUrl } from '../utils/format.ts';
import { ProductModal } from './ProductModal.tsx';

interface MenuCatalogProps {
  data: MenuData;
  activeCategory: CategoryId | 'all';
  onSelectCategory: (cat: CategoryId | 'all') => void;
  onOpenAdmin: () => void;
}

const QUICK_DIETARY_FILTERS: Array<{ label: string; tag: DietaryTag | 'all' }> = [
  { label: 'Todos los platos', tag: 'all' },
  { label: 'Vegetariano', tag: 'Vegetariano' },
  { label: 'Sin TACC', tag: 'Sin TACC' },
  { label: 'Para compartir', tag: 'Para compartir' },
];

function MenuItemCard({
  item,
  fallbackImage,
  onSelect,
}: {
  item: MenuItem;
  fallbackImage: string;
  onSelect: (item: MenuItem) => void;
}) {
  const [imgError, setImgError] = useState(false);
  const src = sanitizeImageUrl(item.imageUrl, fallbackImage);
  const isBottlePhoto =
    src.startsWith('/assets/bebidas/') && !src.endsWith('limonada.jpg');

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className={`group flex w-full items-stretch justify-between gap-3.5 rounded-2xl border p-3.5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sj-accent)] sm:gap-4 sm:p-4 ${
        item.available
          ? 'border-[var(--sj-border)] bg-[var(--sj-surface)] hover:-translate-y-0.5 hover:border-[#cbbcae] hover:shadow-sm'
          : 'border-[var(--sj-border)] bg-[var(--sj-muted-surface)]/70 opacity-80'
      }`}
    >
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-semibold leading-snug text-[var(--sj-ink)] group-hover:text-[var(--sj-accent)] transition-colors">
              {item.name}
            </h3>
          </div>

          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[var(--sj-ink-muted)]">
            {item.description}
          </p>

          {(item.tags.length > 0 || !item.available) && (
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--sj-ink-muted)]">
              {!item.available && (
                <span className="font-semibold text-[var(--sj-muted-state)]">Agotado hoy</span>
              )}
              {!item.available && item.tags.length > 0 && <span aria-hidden="true">·</span>}
              {item.tags.length > 0 && (
                <span className="text-[var(--sj-accent)] font-medium">
                  {item.tags.join(' · ')}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="mt-3 flex items-baseline gap-2">
          <span
            className={`text-base font-bold tabular-nums ${
              item.available ? 'text-[var(--sj-ink)]' : 'text-[var(--sj-muted-state)] line-through'
            }`}
          >
            {formatArs(item.price)}
          </span>
          {!item.available && (
            <span className="text-xs font-medium text-[var(--sj-muted-state)]">
              Sin stock por hoy
            </span>
          )}
        </div>
      </div>

      <div
        className={`relative h-24 w-24 shrink-0 overflow-hidden rounded-xl sm:h-28 sm:w-32 ${
          isBottlePhoto
            ? 'border border-[var(--sj-border)]/60 bg-white'
            : 'bg-[var(--sj-surface-muted)]'
        }`}
      >
        {!imgError ? (
          <img
            src={src}
            alt={item.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`h-full w-full transition-transform duration-200 group-hover:scale-[1.03] ${
              isBottlePhoto ? 'object-contain p-1.5' : 'object-cover'
            } ${!item.available ? 'grayscale opacity-65' : ''}`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--sj-ink-muted)]">
            <Utensils className="h-6 w-6" />
          </div>
        )}
      </div>
    </button>
  );
}

export function MenuCatalog({
  data,
  activeCategory,
  onSelectCategory,
  onOpenAdmin,
}: MenuCatalogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [dietaryFilter, setDietaryFilter] = useState<DietaryTag | 'all'>('all');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [logoError, setLogoError] = useState(false);

  const sortedCategories = useMemo(
    () => [...data.categories].sort((a, b) => a.order - b.order),
    [data.categories],
  );

  const dailyHighlights = useMemo(
    () => data.items.filter((i) => i.categoryId === 'menu-diario' && i.available).slice(0, 3),
    [data.items],
  );

  const filteredItems = useMemo(() => {
    const query = normalizeText(searchQuery);
    return data.items.filter((item) => {
      if (activeCategory !== 'all' && item.categoryId !== activeCategory) {
        return false;
      }
      if (onlyAvailable && !item.available) {
        return false;
      }
      if (dietaryFilter !== 'all' && !item.tags.includes(dietaryFilter)) {
        return false;
      }
      if (!query) return true;

      const catName =
        data.categories.find((c) => c.id === item.categoryId)?.name ?? '';
      const haystack = normalizeText(
        `${item.name} ${item.description} ${catName} ${item.tags.join(' ')}`,
      );
      return haystack.includes(query);
    });
  }, [data.items, data.categories, activeCategory, onlyAvailable, dietaryFilter, searchQuery]);

  const groupedSections = useMemo(() => {
    const sections: Array<{ category: MenuCategory; items: MenuItem[] }> = [];
    for (const category of sortedCategories) {
      const catItems = filteredItems.filter((item) => item.categoryId === category.id);
      if (catItems.length > 0) {
        sections.push({ category, items: catItems });
      }
    }
    return sections;
  }, [sortedCategories, filteredItems]);

  const selectedCategoryObj = selectedItem
    ? data.categories.find((c) => c.id === selectedItem.categoryId)
    : undefined;

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    activeCategory !== 'all' ||
    dietaryFilter !== 'all' ||
    onlyAvailable;

  const resetFilters = () => {
    setSearchQuery('');
    onSelectCategory('all');
    setDietaryFilter('all');
    setOnlyAvailable(false);
  };

  return (
    <div>
      {/* Hero / Presentación cálida del local */}
      <section className="border-b border-[var(--sj-border)] bg-[var(--sj-surface)]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-12 lg:gap-8 lg:px-8">
          {/* Columna izquierda: Identidad y logo */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-[var(--sj-border)] bg-[#fbf6ee] sm:h-28 sm:w-28">
                {!logoError ? (
                  <img
                    src={sanitizeImageUrl(data.businessInfo.logoPath, '')}
                    alt={`Logo de ${data.businessInfo.name}`}
                    referrerPolicy="no-referrer"
                    onError={() => setLogoError(true)}
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-display text-lg font-bold text-[var(--sj-accent)]">
                    SJ
                  </div>
                )}
              </div>

              <div>
                <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--sj-ink)] [text-wrap:balance] sm:text-4xl">
                  {data.businessInfo.name}
                </h1>
                <p className="mt-1 text-base font-medium text-[var(--sj-accent)] sm:text-lg">
                  {data.businessInfo.tagline}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[var(--sj-ink-muted)] sm:text-sm">
                  <span>{data.businessInfo.address}</span>
                  <span aria-hidden="true">·</span>
                  <span>{data.businessInfo.city}</span>
                  <span aria-hidden="true">·</span>
                  <span>Carta QR para salón y mostrador</span>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[var(--sj-border)] pt-4 text-xs text-[var(--sj-ink-muted)] sm:text-sm">
              <span>{data.businessInfo.hoursPrimary}</span>
              <span aria-hidden="true">·</span>
              <a
                href="#el-local"
                className="font-semibold text-[var(--sj-accent)] underline-offset-4 hover:underline"
              >
                Ver horarios y medios de pago
              </a>
            </div>
          </div>

          {/* Columna derecha: Menú del Día destacado con fecha actualizada */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--sj-border)] bg-[var(--sj-bg)] p-4 sm:p-5 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--sj-accent)]">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  Menú del día
                </span>
                <span className="text-[var(--sj-ink-muted)]">Precios de hoy</span>
              </div>

              <h2 className="mt-1.5 font-display text-lg font-bold text-[var(--sj-ink)] sm:text-xl">
                {data.dailyMenuConfig.dateLabel}
              </h2>

              <p className="mt-1 text-xs leading-relaxed text-[var(--sj-ink-muted)] sm:text-sm">
                {data.dailyMenuConfig.subtitle}
              </p>

              {dailyHighlights.length > 0 && (
                <ul className="mt-3.5 divide-y divide-[var(--sj-border)] border-t border-[var(--sj-border)]">
                  {dailyHighlights.map((dish) => (
                    <li key={dish.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedItem(dish)}
                        className="flex min-h-[44px] w-full items-center justify-between gap-3 py-2 text-left transition-colors hover:text-[var(--sj-accent)]"
                      >
                        <span className="truncate text-sm font-medium text-[var(--sj-ink)]">
                          {dish.name}
                        </span>
                        <span className="shrink-0 text-sm font-bold text-[var(--sj-ink)] tabular-nums">
                          {formatArs(dish.price)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('menu-diario');
                  document.getElementById('catalogo-menu')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="min-h-[40px] w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-surface)] px-4 py-2 text-xs font-semibold text-[var(--sj-ink)] transition-colors hover:border-[var(--sj-accent)] hover:text-[var(--sj-accent)]"
              >
                Ver todo el Menú Diario
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Barra pegajosa compacta (<= 15% altura en celular): Buscador + Pestañas de Categoría */}
      <div
        id="catalogo-menu"
        className="sticky top-0 z-30 border-b border-[var(--sj-border)] bg-[var(--sj-bg)]/95 backdrop-blur-md"
      >
        <div className="mx-auto max-w-6xl px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--sj-ink-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar empanadas, café silvestre, milanesa, coca..."
                aria-label="Buscar productos en el menú"
                className="h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-surface)] pr-10 pl-10 text-sm text-[var(--sj-ink)] placeholder:text-[var(--sj-ink-muted)]/80 focus:border-[var(--sj-accent)] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Borrar búsqueda"
                  className="absolute top-1/2 right-1 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--sj-ink-muted)] hover:bg-[var(--sj-surface-muted)]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setOnlyAvailable((prev) => !prev)}
              aria-pressed={onlyAvailable}
              className={`h-11 shrink-0 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap transition-colors sm:px-4 ${
                onlyAvailable
                  ? 'border-[var(--sj-accent)] bg-[var(--sj-accent-soft)] text-[var(--sj-accent)]'
                  : 'border-[var(--sj-border)] bg-[var(--sj-surface)] text-[var(--sj-ink-muted)] hover:text-[var(--sj-ink)]'
              }`}
            >
              Disponibles
            </button>
          </div>

          {/* Navegación horizontal deslizable por categorías */}
          <nav
            aria-label="Categorías del menú"
            className="no-scrollbar mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5"
          >
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeCategory === 'all'
                  ? 'bg-[var(--sj-accent)] text-white'
                  : 'bg-[var(--sj-surface-muted)] text-[var(--sj-ink-muted)] hover:text-[var(--sj-ink)]'
              }`}
            >
              Todo el menú
            </button>

            {sortedCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  activeCategory === cat.id
                    ? 'bg-[var(--sj-accent)] text-white'
                    : 'bg-[var(--sj-surface-muted)] text-[var(--sj-ink-muted)] hover:text-[var(--sj-ink)]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Filtros secundarios y resumen de resultados */}
      <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_DIETARY_FILTERS.map((filter) => (
              <button
                key={filter.tag}
                type="button"
                onClick={() => setDietaryFilter(filter.tag)}
                className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  dietaryFilter === filter.tag
                    ? 'border-[var(--sj-ink)] bg-[var(--sj-ink)] text-white'
                    : 'border-[var(--sj-border)] bg-[var(--sj-surface)] text-[var(--sj-ink-muted)] hover:text-[var(--sj-ink)]'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-[var(--sj-ink-muted)]">
            <span className="tabular-nums">
              {filteredItems.length}{' '}
              {filteredItems.length === 1 ? 'producto' : 'productos'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-[var(--sj-accent)] underline underline-offset-4"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Listado de categorías y productos */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {groupedSections.length === 0 ? (
          <div className="rounded-2xl border border-[var(--sj-border)] bg-[var(--sj-surface)] px-6 py-12 text-center">
            <p className="font-display text-lg font-semibold text-[var(--sj-ink)]">
              No encontramos productos con esa búsqueda
            </p>
            <p className="mt-1.5 text-sm text-[var(--sj-ink-muted)]">
              Probá con otra palabra o limpiá los filtros activos para ver toda la carta.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 min-h-[44px] rounded-xl bg-[var(--sj-accent)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--sj-accent-hover)]"
            >
              Mostrar todo el menú
            </button>
          </div>
        ) : (
          <div className="space-y-10">
            {groupedSections.map(({ category, items }) => (
              <section key={category.id} id={category.id} className="scroll-mt-32">
                <div className="mb-4 flex flex-col justify-between gap-1 border-b border-[var(--sj-border)] pb-3 sm:flex-row sm:items-end">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[var(--sj-ink)]">
                      {category.name}
                    </h2>
                    <p className="mt-0.5 text-sm text-[var(--sj-ink-muted)]">
                      {category.id === 'menu-diario'
                        ? `${data.dailyMenuConfig.dateLabel} · ${data.dailyMenuConfig.note}`
                        : category.description}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[var(--sj-ink-muted)] tabular-nums">
                    {items.length} {items.length === 1 ? 'opción' : 'opciones'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 md:gap-4">
                  {items.map((item) => (
                    <MenuItemCard
                      key={item.id}
                      item={item}
                      fallbackImage={data.businessInfo.defaultDishImage}
                      onSelect={setSelectedItem}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      {/* Información del local y pie de página */}
      <footer
        id="el-local"
        className="border-t border-[var(--sj-border)] bg-[var(--sj-surface)] py-10"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[var(--sj-ink)]">
                {data.businessInfo.name}
              </h2>
              <p className="mt-1 text-sm font-medium text-[var(--sj-accent)]">
                {data.businessInfo.tagline}
              </p>
              <p className="mt-3 flex items-start gap-2 text-sm text-[var(--sj-ink-muted)]">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sj-accent)]" aria-hidden="true" />
                <span>
                  {data.businessInfo.address}, {data.businessInfo.city}
                </span>
              </p>
              <a
                href={sanitizeImageUrl(data.businessInfo.mapsQuery, '#el-local')}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block text-xs font-semibold text-[var(--sj-accent)] underline underline-offset-4"
              >
                Abrir ubicación en Google Maps
              </a>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[var(--sj-ink)]">Horarios de atención</h3>
              <div className="mt-3 space-y-2 text-sm text-[var(--sj-ink-muted)]">
                <p className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sj-accent)]" aria-hidden="true" />
                  <span>{data.businessInfo.hoursPrimary}</span>
                </p>
                {data.businessInfo.hoursSecondary && (
                  <p className="pl-6">{data.businessInfo.hoursSecondary}</p>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[var(--sj-ink)]">Contacto y medios de pago</h3>
              <div className="mt-3 space-y-2 text-sm text-[var(--sj-ink-muted)]">
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-[var(--sj-accent)]" aria-hidden="true" />
                  <span>{data.businessInfo.phone}</span>
                </p>
                {data.businessInfo.instagram && (
                  <p className="pl-6">Instagram: {data.businessInfo.instagram}</p>
                )}
                <p className="pt-1 text-xs leading-relaxed">
                  Medios de pago: {data.businessInfo.paymentMethods}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-[var(--sj-border)] pt-6 text-xs text-[var(--sj-ink-muted)] sm:flex-row sm:items-center">
            <span>
              {data.businessInfo.name} · Carta digital consultiva · Precios expresados en pesos argentinos
            </span>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="font-semibold text-[var(--sj-ink)] underline underline-offset-4 hover:text-[var(--sj-accent)]"
            >
              Acceso del dueño (/admin)
            </button>
          </div>
        </div>
      </footer>

      <ProductModal
        item={selectedItem}
        category={selectedCategoryObj}
        fallbackImage={data.businessInfo.defaultDishImage}
        onClose={() => setSelectedItem(null)}
      />
    </div>
  );
}
