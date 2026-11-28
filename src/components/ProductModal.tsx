import { Utensils, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { MenuCategory, MenuItem } from '../types/menu.ts';
import { formatArs, sanitizeImageUrl } from '../utils/format.ts';

interface ProductModalProps {
  item: MenuItem | null;
  category?: MenuCategory;
  fallbackImage: string;
  onClose: () => void;
}

export function ProductModal({ item, category, fallbackImage, onClose }: ProductModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const imgSrc = sanitizeImageUrl(item.imageUrl, fallbackImage);
  const isBottlePhoto =
    imgSrc.startsWith('/assets/bebidas/') && !imgSrc.endsWith('limonada.jpg');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-t-3xl border border-[var(--sj-border)] bg-[var(--sj-surface)] shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Indicador táctil mobile */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden" aria-hidden="true">
          <div className="h-1.5 w-10 rounded-full bg-[var(--sj-border)]" />
        </div>

        <div
          className={`relative aspect-[4/3] w-full ${
            isBottlePhoto ? 'bg-white' : 'bg-[var(--sj-surface-muted)]'
          }`}
        >
          {!imgFailed ? (
            <img
              src={imgSrc}
              alt={item.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className={`h-full w-full ${
                isBottlePhoto ? 'object-contain p-3' : 'object-cover'
              } ${!item.available ? 'grayscale opacity-75' : ''}`}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--sj-surface-muted)] text-[var(--sj-ink-muted)]">
              <Utensils className="h-8 w-8" />
              <span className="text-xs font-medium">{item.name}</span>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle del plato"
            className="absolute top-3 right-3 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/95 text-[var(--sj-ink)] shadow-sm transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-[var(--sj-accent)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--sj-ink-muted)]">
            <span>{category?.name ?? 'Menú'}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                item.available
                  ? 'font-semibold text-[var(--sj-success)]'
                  : 'font-semibold text-[var(--sj-muted-state)]'
              }
            >
              {item.available ? 'Disponible hoy' : 'Agotado por hoy'}
            </span>
          </div>

          <h3
            id="product-modal-title"
            className="mt-2 font-display text-xl font-bold text-[var(--sj-ink)] sm:text-2xl"
          >
            {item.name}
          </h3>

          <p className="mt-2.5 text-sm leading-relaxed text-[var(--sj-ink-muted)] sm:text-base">
            {item.description || 'Preparado en el día en nuestra cocina.'}
          </p>

          {item.tags.length > 0 && (
            <p className="mt-3 text-xs font-medium text-[var(--sj-accent)]">
              {item.tags.join(' · ')}
            </p>
          )}

          <div className="mt-5 flex items-center justify-between border-t border-[var(--sj-border)] pt-4">
            <div>
              <span className="block text-xs text-[var(--sj-ink-muted)]">Precio en salón y mostrador</span>
              <span className="font-display text-2xl font-bold text-[var(--sj-ink)] tabular-nums">
                {formatArs(item.price)}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl bg-[var(--sj-ink)] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sj-accent)]"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
