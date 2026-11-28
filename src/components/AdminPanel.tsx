import {
  CalendarDays,
  Check,
  Edit3,
  Lock,
  LogOut,
  Plus,
  Search,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CATEGORY_IMAGES,
  formatTodayLabelEsAR,
  getCategoryImage,
  SHARED_DISH_IMAGE_PATH,
} from '../data/initialMenu.ts';
import type { CategoryId, DietaryTag, MenuData, MenuItem } from '../types/menu.ts';
import { formatArs, normalizeText } from '../utils/format.ts';

interface AdminPanelProps {
  data: MenuData;
  authToken: string | null;
  onAuthTokenChange: (token: string | null) => void;
  onDataUpdate: (nextData: MenuData) => void;
  onExitToMenu: () => void;
}

type AdminTab = 'daily' | 'catalog' | 'business';

const ALL_TAGS: DietaryTag[] = [
  'Sugerencia de la casa',
  'Para compartir',
  'Vegetariano',
  'Sin TACC',
  'Picante suave',
  'Clásico',
];

interface ItemFormState {
  id: string | null;
  categoryId: CategoryId;
  name: string;
  description: string;
  price: string;
  imageUrl: string;
  available: boolean;
  featured: boolean;
  tags: DietaryTag[];
}

export function AdminPanel({
  data,
  authToken,
  onAuthTokenChange,
  onDataUpdate,
  onExitToMenu,
}: AdminPanelProps) {
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    configured: boolean;
    usesEnvSecret: boolean;
  }>({ loading: true, configured: true, usesEnvSecret: false });

  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('daily');
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );

  // Daily config form
  const [dateLabel, setDateLabel] = useState(data.dailyMenuConfig.dateLabel);
  const [dailySubtitle, setDailySubtitle] = useState(data.dailyMenuConfig.subtitle);
  const [dailyNote, setDailyNote] = useState(data.dailyMenuConfig.note);
  const [savingDaily, setSavingDaily] = useState(false);

  // Catalog management
  const [adminSearch, setAdminSearch] = useState('');
  const [adminCategory, setAdminCategory] = useState<CategoryId | 'all'>('all');
  const [inlinePrices, setInlinePrices] = useState<Record<string, string>>({});
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Create / Edit item modal
  const [editingForm, setEditingForm] = useState<ItemFormState | null>(null);
  const [savingItem, setSavingItem] = useState(false);

  // Business form
  const [bizForm, setBizForm] = useState(data.businessInfo);
  const [savingBiz, setSavingBiz] = useState(false);

  useEffect(() => {
    setDateLabel(data.dailyMenuConfig.dateLabel);
    setDailySubtitle(data.dailyMenuConfig.subtitle);
    setDailyNote(data.dailyMenuConfig.note);
    setBizForm(data.businessInfo);
  }, [data]);

  useEffect(() => {
    let active = true;
    async function checkStatus() {
      try {
        const res = await fetch('/api/admin/status');
        if (!res.ok) throw new Error('Error consultando estado');
        const json = (await res.json()) as { configured: boolean; usesEnvSecret: boolean };
        if (!active) return;
        setAuthStatus({
          loading: false,
          configured: json.configured,
          usesEnvSecret: json.usesEnvSecret,
        });

        if (authToken) {
          const verifyRes = await fetch('/api/admin/verify', {
            headers: { Authorization: `Bearer ${authToken}` },
          });
          if (!verifyRes.ok && active) {
            onAuthTokenChange(null);
          }
        }
      } catch {
        if (active) {
          setAuthStatus({ loading: false, configured: true, usesEnvSecret: false });
        }
      }
    }
    checkStatus();
    return () => {
      active = false;
    };
  }, [authToken, onAuthTokenChange]);

  const showFeedback = (type: 'ok' | 'err', text: string) => {
    setStatusMessage({ type, text });
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const handleBootstrapSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passwordInput.trim().length < 6) {
      setAuthError('Elegí una contraseña de al menos 6 caracteres.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Las contraseñas no coinciden.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput.trim() }),
      });
      const json = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !json.token) {
        setAuthError(json.error || 'No se pudo guardar la contraseña.');
        return;
      }
      setPasswordInput('');
      setConfirmPasswordInput('');
      setAuthStatus((prev) => ({ ...prev, configured: true }));
      onAuthTokenChange(json.token);
    } catch {
      setAuthError('Error de conexión con el servidor.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!passwordInput) {
      setAuthError('Ingresá tu contraseña de administrador.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const json = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !json.token) {
        setAuthError(json.error || 'Contraseña incorrecta.');
        return;
      }
      setPasswordInput('');
      onAuthTokenChange(json.token);
    } catch {
      setAuthError('Error de conexión con el servidor.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const authedFetch = async (url: string, options: RequestInit = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken ?? ''}`,
        ...(options.headers ?? {}),
      },
    });
    if (res.status === 401) {
      onAuthTokenChange(null);
      throw new Error('Tu sesión venció. Volvé a ingresar.');
    }
    const json = await res.json();
    if (!res.ok) {
      throw new Error((json as { error?: string }).error || 'No se pudo completar la operación.');
    }
    return json as MenuData;
  };

  const handleSaveDailyConfig = async (e: FormEvent) => {
    e.preventDefault();
    setSavingDaily(true);
    try {
      const updated = await authedFetch('/api/admin/daily-config', {
        method: 'PUT',
        body: JSON.stringify({
          dateLabel: dateLabel.trim(),
          subtitle: dailySubtitle.trim(),
          note: dailyNote.trim(),
        }),
      });
      onDataUpdate(updated);
      showFeedback('ok', 'Menú diario actualizado.');
    } catch (err) {
      showFeedback('err', err instanceof Error ? err.message : 'Error al guardar.');
    } finally {
      setSavingDaily(false);
    }
  };

  const handleToggleStock = async (item: MenuItem) => {
    setBusyItemId(item.id);
    try {
      const updated = await authedFetch(`/api/admin/items/${item.id}/toggle-stock`, {
        method: 'PATCH',
      });
      onDataUpdate(updated);
      showFeedback(
        'ok',
        `${item.name} marcado como ${item.available ? 'Agotado' : 'Disponible'}.`,
      );
    } catch (err) {
      showFeedback('err', err instanceof Error ? err.message : 'Error al cambiar disponibilidad.');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleSaveInlinePrice = async (item: MenuItem) => {
    const raw = inlinePrices[item.id];
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0) {
      showFeedback('err', 'Ingresá un precio numérico válido.');
      return;
    }
    setBusyItemId(item.id);
    try {
      const updated = await authedFetch(`/api/admin/items/${item.id}/price`, {
        method: 'PATCH',
        body: JSON.stringify({ price: parsed }),
      });
      onDataUpdate(updated);
      setInlinePrices((prev) => {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
      showFeedback('ok', `Precio de ${item.name} actualizado.`);
    } catch (err) {
      showFeedback('err', err instanceof Error ? err.message : 'Error al actualizar precio.');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleDeleteItem = async (id: string) => {
    setBusyItemId(id);
    try {
      const updated = await authedFetch(`/api/admin/items/${id}`, {
        method: 'DELETE',
      });
      onDataUpdate(updated);
      setConfirmDeleteId(null);
      showFeedback('ok', 'Producto eliminado de la carta.');
    } catch (err) {
      showFeedback('err', err instanceof Error ? err.message : 'Error al eliminar.');
    } finally {
      setBusyItemId(null);
    }
  };

  const openNewItemForm = (defaultCategory: CategoryId = 'menu-diario') => {
    setEditingForm({
      id: null,
      categoryId: defaultCategory,
      name: '',
      description: '',
      price: '',
      imageUrl: getCategoryImage(defaultCategory),
      available: true,
      featured: false,
      tags: [],
    });
  };

  const openEditItemForm = (item: MenuItem) => {
    setEditingForm({
      id: item.id,
      categoryId: item.categoryId,
      name: item.name,
      description: item.description,
      price: String(item.price),
      imageUrl: item.imageUrl,
      available: item.available,
      featured: Boolean(item.featured),
      tags: [...item.tags],
    });
  };

  const handleSaveItemForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingForm) return;
    const numericPrice = Number(editingForm.price);
    if (!editingForm.name.trim()) {
      showFeedback('err', 'El nombre del producto es obligatorio.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      showFeedback('err', 'Ingresá un precio válido.');
      return;
    }

    setSavingItem(true);
    try {
      const payload = {
        categoryId: editingForm.categoryId,
        name: editingForm.name.trim(),
        description: editingForm.description.trim(),
        price: numericPrice,
        imageUrl: editingForm.imageUrl.trim() || getCategoryImage(editingForm.categoryId),
        available: editingForm.available,
        featured: editingForm.featured,
        tags: editingForm.tags,
      };
      const updated = editingForm.id
        ? await authedFetch(`/api/admin/items/${editingForm.id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await authedFetch('/api/admin/items', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      onDataUpdate(updated);
      setEditingForm(null);
      showFeedback('ok', editingForm.id ? 'Producto guardado.' : 'Producto agregado a la carta.');
    } catch (err) {
      showFeedback('err', err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSavingItem(false);
    }
  };

  const handleSaveBusiness = async (e: FormEvent) => {
    e.preventDefault();
    setSavingBiz(true);
    try {
      const updated = await authedFetch('/api/admin/business', {
        method: 'PUT',
        body: JSON.stringify(bizForm),
      });
      onDataUpdate(updated);
      showFeedback('ok', 'Datos del local actualizados.');
    } catch (err) {
      showFeedback('err', err instanceof Error ? err.message : 'Error al guardar datos.');
    } finally {
      setSavingBiz(false);
    }
  };

  const dailyItems = useMemo(
    () => data.items.filter((i) => i.categoryId === 'menu-diario'),
    [data.items],
  );

  const filteredAdminItems = useMemo(() => {
    const q = normalizeText(adminSearch);
    return data.items.filter((item) => {
      if (adminCategory !== 'all' && item.categoryId !== adminCategory) return false;
      if (!q) return true;
      return normalizeText(`${item.name} ${item.description}`).includes(q);
    });
  }, [data.items, adminCategory, adminSearch]);

  // Auth Gate
  if (authStatus.loading) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center text-sm text-[var(--sj-ink-muted)]">
        Verificando acceso administrativo...
      </main>
    );
  }

  if (!authToken) {
    return (
      <main className="mx-auto max-w-md px-4 py-10 sm:py-16">
        <div className="rounded-2xl border border-[var(--sj-border)] bg-[var(--sj-surface)] p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--sj-accent-soft)] text-[var(--sj-accent)]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-[var(--sj-ink)]">
                {authStatus.configured
                  ? 'Acceso del Dueño'
                  : 'Configurar clave de administrador'}
              </h1>
              <p className="text-xs text-[var(--sj-ink-muted)]">
                Sabores Jujeños · Gestión privada de precios y menú diario
              </p>
            </div>
          </div>

          {!authStatus.configured ? (
            <form onSubmit={handleBootstrapSubmit} className="mt-6 space-y-4">
              <p className="text-sm leading-relaxed text-[var(--sj-ink-muted)]">
                Todavía no hay una contraseña configurada. Creá la clave inicial del dueño para
                editar platos, precios y disponibilidad desde cualquier celular o PC.
              </p>
              <div>
                <label
                  htmlFor="admin-new-pass"
                  className="block text-xs font-semibold text-[var(--sj-ink)]"
                >
                  Nueva contraseña (mínimo 6 caracteres)
                </label>
                <input
                  id="admin-new-pass"
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  autoComplete="new-password"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm text-[var(--sj-ink)] focus:border-[var(--sj-accent)] focus:outline-none"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="admin-confirm-pass"
                  className="block text-xs font-semibold text-[var(--sj-ink)]"
                >
                  Repetir contraseña
                </label>
                <input
                  id="admin-confirm-pass"
                  type="password"
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  autoComplete="new-password"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm text-[var(--sj-ink)] focus:border-[var(--sj-accent)] focus:outline-none"
                  required
                />
              </div>

              {authError && (
                <p role="alert" className="text-xs font-semibold text-red-700">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="min-h-[44px] w-full rounded-xl bg-[var(--sj-accent)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--sj-accent-hover)] disabled:opacity-60"
              >
                {authSubmitting ? 'Guardando...' : 'Guardar clave y entrar'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-login-pass"
                  className="block text-xs font-semibold text-[var(--sj-ink)]"
                >
                  Contraseña del administrador
                </label>
                <input
                  id="admin-login-pass"
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Ingresá tu contraseña"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm text-[var(--sj-ink)] focus:border-[var(--sj-accent)] focus:outline-none"
                  required
                />
              </div>

              {authError && (
                <p role="alert" className="text-xs font-semibold text-red-700">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="min-h-[44px] w-full rounded-xl bg-[var(--sj-accent)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--sj-accent-hover)] disabled:opacity-60"
              >
                {authSubmitting ? 'Ingresando...' : 'Ingresar al panel'}
              </button>
            </form>
          )}

          <div className="mt-5 border-t border-[var(--sj-border)] pt-4 text-center">
            <button
              type="button"
              onClick={onExitToMenu}
              className="text-xs font-semibold text-[var(--sj-ink-muted)] underline underline-offset-4 hover:text-[var(--sj-ink)]"
            >
              Volver a la carta pública
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Encabezado administrativo */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--sj-border)] pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--sj-ink)] sm:text-3xl">
            Panel de Gestión — Sabores Jujeños
          </h1>
          <p className="mt-1 text-sm text-[var(--sj-ink-muted)]">
            Actualizá el menú diario, cambiá precios y marcá platos agotados al instante.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => openNewItemForm(activeTab === 'daily' ? 'menu-diario' : 'empanadas')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--sj-accent)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--sj-accent-hover)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nuevo producto
          </button>

          <button
            type="button"
            onClick={() => onAuthTokenChange(null)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--sj-border)] bg-[var(--sj-surface)] px-4 py-2 text-sm font-semibold text-[var(--sj-ink-muted)] transition-colors hover:text-[var(--sj-ink)]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
      </div>

      {/* Mensaje de estado */}
      {statusMessage && (
        <div
          role="status"
          className={`mt-4 rounded-xl border px-4 py-3 text-sm font-medium ${
            statusMessage.type === 'ok'
              ? 'border-[var(--sj-success)]/30 bg-[var(--sj-success-soft)] text-[var(--sj-success)]'
              : 'border-red-300 bg-red-50 text-red-800'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Pestañas principales */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[var(--sj-border)] pb-4">
        <button
          type="button"
          onClick={() => setActiveTab('daily')}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'daily'
              ? 'bg-[var(--sj-ink)] text-white'
              : 'bg-[var(--sj-surface-muted)] text-[var(--sj-ink-muted)] hover:text-[var(--sj-ink)]'
          }`}
        >
          <CalendarDays className="h-4 w-4" aria-hidden="true" />
          Menú Diario ({dailyItems.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'catalog'
              ? 'bg-[var(--sj-ink)] text-white'
              : 'bg-[var(--sj-surface-muted)] text-[var(--sj-ink-muted)] hover:text-[var(--sj-ink)]'
          }`}
        >
          <Edit3 className="h-4 w-4" aria-hidden="true" />
          Toda la Carta ({data.items.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('business')}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'business'
              ? 'bg-[var(--sj-ink)] text-white'
              : 'bg-[var(--sj-surface-muted)] text-[var(--sj-ink-muted)] hover:text-[var(--sj-ink)]'
          }`}
        >
          <Store className="h-4 w-4" aria-hidden="true" />
          Datos del Local
        </button>
      </div>

      {/* TAB 1: MENÚ DIARIO */}
      {activeTab === 'daily' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveDailyConfig}
            className="rounded-2xl border border-[var(--sj-border)] bg-[var(--sj-surface)] p-5 lg:col-span-5"
          >
            <h2 className="font-display text-lg font-bold text-[var(--sj-ink)]">
              Fecha y encabezado del día
            </h2>
            <p className="mt-1 text-xs text-[var(--sj-ink-muted)]">
              Esta fecha aparece destacada arriba en la carta pública.
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="daily-date-input"
                    className="text-xs font-semibold text-[var(--sj-ink)]"
                  >
                    Fecha visible
                  </label>
                  <button
                    type="button"
                    onClick={() => setDateLabel(formatTodayLabelEsAR())}
                    className="text-xs font-semibold text-[var(--sj-accent)] underline underline-offset-4"
                  >
                    Usar fecha de hoy
                  </button>
                </div>
                <input
                  id="daily-date-input"
                  type="text"
                  value={dateLabel}
                  onChange={(e) => setDateLabel(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm text-[var(--sj-ink)] focus:border-[var(--sj-accent)] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="daily-subtitle-input"
                  className="block text-xs font-semibold text-[var(--sj-ink)]"
                >
                  Bajada del menú diario
                </label>
                <textarea
                  id="daily-subtitle-input"
                  rows={2}
                  value={dailySubtitle}
                  onChange={(e) => setDailySubtitle(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] p-3 text-sm text-[var(--sj-ink)] focus:border-[var(--sj-accent)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="daily-note-input"
                  className="block text-xs font-semibold text-[var(--sj-ink)]"
                >
                  Aclaración breve (ej. pan incluido)
                </label>
                <input
                  id="daily-note-input"
                  type="text"
                  value={dailyNote}
                  onChange={(e) => setDailyNote(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm text-[var(--sj-ink)] focus:border-[var(--sj-accent)] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingDaily}
                className="min-h-[44px] w-full rounded-xl bg-[var(--sj-accent)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--sj-accent-hover)] disabled:opacity-60"
              >
                {savingDaily ? 'Guardando...' : 'Guardar fecha y encabezado'}
              </button>
            </div>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[var(--sj-ink)]">
                Platos del día (edición rápida)
              </h2>
              <button
                type="button"
                onClick={() => openNewItemForm('menu-diario')}
                className="text-xs font-semibold text-[var(--sj-accent)] underline underline-offset-4"
              >
                + Agregar plato del día
              </button>
            </div>

            {dailyItems.map((item) => {
              const draftPrice = inlinePrices[item.id] ?? String(item.price);
              const priceChanged =
                inlinePrices[item.id] !== undefined && Number(draftPrice) !== item.price;

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--sj-border)] bg-[var(--sj-surface)] p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-[var(--sj-ink)]">{item.name}</h3>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[var(--sj-ink-muted)]">
                      {item.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-2.5">
                      <span className="text-xs font-semibold text-[var(--sj-ink-muted)]">$</span>
                      <input
                        type="number"
                        min={0}
                        step={50}
                        aria-label={`Precio de ${item.name}`}
                        value={draftPrice}
                        onChange={(e) =>
                          setInlinePrices((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        className="h-10 w-24 bg-transparent px-1.5 text-sm font-bold text-[var(--sj-ink)] tabular-nums focus:outline-none"
                      />
                    </div>

                    {priceChanged && (
                      <button
                        type="button"
                        disabled={busyItemId === item.id}
                        onClick={() => handleSaveInlinePrice(item)}
                        aria-label={`Guardar precio de ${item.name}`}
                        className="flex min-h-[40px] items-center gap-1 rounded-xl bg-[var(--sj-ink)] px-3 text-xs font-semibold text-white"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Guardar
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busyItemId === item.id}
                      onClick={() => handleToggleStock(item)}
                      className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                        item.available
                          ? 'bg-[var(--sj-success-soft)] text-[var(--sj-success)] hover:bg-[#d9eedf]'
                          : 'bg-[var(--sj-muted-surface)] text-[var(--sj-muted-state)] hover:bg-[#e4dcd0]'
                      }`}
                    >
                      {item.available ? 'Disponible' : 'Agotado'}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditItemForm(item)}
                      aria-label={`Editar ${item.name}`}
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--sj-border)] text-[var(--sj-ink-muted)] hover:text-[var(--sj-ink)]"
                    >
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: TODA LA CARTA */}
      {activeTab === 'catalog' && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--sj-ink-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={adminSearch}
                onChange={(e) => setAdminSearch(e.target.value)}
                placeholder="Filtrar productos por nombre o descripción..."
                className="h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-surface)] pr-4 pl-10 text-sm text-[var(--sj-ink)] focus:border-[var(--sj-accent)] focus:outline-none"
              />
            </div>

            <select
              value={adminCategory}
              onChange={(e) => setAdminCategory(e.target.value as CategoryId | 'all')}
              aria-label="Filtrar por categoría"
              className="h-11 rounded-xl border border-[var(--sj-border)] bg-[var(--sj-surface)] px-3.5 text-sm font-medium text-[var(--sj-ink)] focus:border-[var(--sj-accent)] focus:outline-none"
            >
              <option value="all">Todas las categorías</option>
              {data.categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5">
            {filteredAdminItems.map((item) => {
              const catName =
                data.categories.find((c) => c.id === item.categoryId)?.name ?? item.categoryId;
              const draftPrice = inlinePrices[item.id] ?? String(item.price);
              const priceChanged =
                inlinePrices[item.id] !== undefined && Number(draftPrice) !== item.price;

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--sj-border)] bg-[var(--sj-surface)] p-4 md:flex-row md:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sj-ink-muted)]">
                      <span className="font-semibold text-[var(--sj-accent)]">{catName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatArs(item.price)}</span>
                      {!item.available && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[var(--sj-muted-state)]">
                            Agotado
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-0.5 font-semibold text-[var(--sj-ink)]">{item.name}</h3>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[var(--sj-ink-muted)]">
                      {item.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-2.5">
                      <span className="text-xs font-semibold text-[var(--sj-ink-muted)]">$</span>
                      <input
                        type="number"
                        min={0}
                        step={50}
                        aria-label={`Precio de ${item.name}`}
                        value={draftPrice}
                        onChange={(e) =>
                          setInlinePrices((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        className="h-10 w-24 bg-transparent px-1.5 text-sm font-bold text-[var(--sj-ink)] tabular-nums focus:outline-none"
                      />
                    </div>

                    {priceChanged && (
                      <button
                        type="button"
                        disabled={busyItemId === item.id}
                        onClick={() => handleSaveInlinePrice(item)}
                        className="flex min-h-[40px] items-center gap-1 rounded-xl bg-[var(--sj-ink)] px-3 text-xs font-semibold text-white"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Guardar
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busyItemId === item.id}
                      onClick={() => handleToggleStock(item)}
                      className={`min-h-[44px] rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                        item.available
                          ? 'bg-[var(--sj-success-soft)] text-[var(--sj-success)] hover:bg-[#d9eedf]'
                          : 'bg-[var(--sj-muted-surface)] text-[var(--sj-muted-state)] hover:bg-[#e4dcd0]'
                      }`}
                    >
                      {item.available ? 'Disponible' : 'Agotado'}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditItemForm(item)}
                      aria-label={`Editar ${item.name}`}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--sj-border)] text-[var(--sj-ink-muted)] hover:text-[var(--sj-ink)]"
                    >
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busyItemId === item.id}
                          onClick={() => handleDeleteItem(item.id)}
                          className="min-h-[44px] rounded-xl bg-red-700 px-3 text-xs font-semibold text-white"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[44px] rounded-xl border border-[var(--sj-border)] px-2.5 text-xs font-semibold text-[var(--sj-ink-muted)]"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Eliminar ${item.name}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--sj-border)] text-[var(--sj-ink-muted)] hover:border-red-300 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: DATOS DEL LOCAL */}
      {activeTab === 'business' && (
        <form
          onSubmit={handleSaveBusiness}
          className="mt-6 max-w-2xl rounded-2xl border border-[var(--sj-border)] bg-[var(--sj-surface)] p-5 sm:p-6"
        >
          <h2 className="font-display text-lg font-bold text-[var(--sj-ink)]">
            Información visible en la carta
          </h2>
          <p className="mt-1 text-xs text-[var(--sj-ink-muted)]">
            Estos datos figuran en la cabecera y el pie de página de los clientes.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--sj-ink)]">Nombre</label>
              <input
                type="text"
                value={bizForm.name}
                onChange={(e) => setBizForm({ ...bizForm, name: e.target.value })}
                className="mt-1 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--sj-ink)]">Bajada</label>
              <input
                type="text"
                value={bizForm.tagline}
                onChange={(e) => setBizForm({ ...bizForm, tagline: e.target.value })}
                className="mt-1 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--sj-ink)]">Dirección</label>
              <input
                type="text"
                value={bizForm.address}
                onChange={(e) => setBizForm({ ...bizForm, address: e.target.value })}
                className="mt-1 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--sj-ink)]">Ciudad</label>
              <input
                type="text"
                value={bizForm.city}
                onChange={(e) => setBizForm({ ...bizForm, city: e.target.value })}
                className="mt-1 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--sj-ink)]">Teléfono</label>
              <input
                type="text"
                value={bizForm.phone}
                onChange={(e) => setBizForm({ ...bizForm, phone: e.target.value })}
                className="mt-1 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--sj-ink)]">Instagram</label>
              <input
                type="text"
                value={bizForm.instagram}
                onChange={(e) => setBizForm({ ...bizForm, instagram: e.target.value })}
                className="mt-1 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--sj-ink)]">
                Horario principal
              </label>
              <input
                type="text"
                value={bizForm.hoursPrimary}
                onChange={(e) => setBizForm({ ...bizForm, hoursPrimary: e.target.value })}
                className="mt-1 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--sj-ink)]">
                Horario secundario / cafetería
              </label>
              <input
                type="text"
                value={bizForm.hoursSecondary}
                onChange={(e) => setBizForm({ ...bizForm, hoursSecondary: e.target.value })}
                className="mt-1 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--sj-ink)]">
                Medios de pago aceptados
              </label>
              <input
                type="text"
                value={bizForm.paymentMethods}
                onChange={(e) => setBizForm({ ...bizForm, paymentMethods: e.target.value })}
                className="mt-1 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingBiz}
            className="mt-6 min-h-[44px] rounded-xl bg-[var(--sj-accent)] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--sj-accent-hover)] disabled:opacity-60"
          >
            {savingBiz ? 'Guardando...' : 'Guardar datos del local'}
          </button>
        </form>
      )}

      {/* Modal de creación / edición de producto */}
      {editingForm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="item-form-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => setEditingForm(null)}
        >
          <form
            onSubmit={handleSaveItemForm}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[var(--sj-border)] bg-[var(--sj-surface)] p-5 shadow-xl sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-[var(--sj-border)] pb-3">
              <h2 id="item-form-title" className="font-display text-lg font-bold text-[var(--sj-ink)]">
                {editingForm.id ? 'Editar producto' : 'Nuevo producto'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingForm(null)}
                aria-label="Cerrar formulario"
                className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--sj-ink-muted)] hover:bg-[var(--sj-surface-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[var(--sj-ink)]">
                    Categoría
                  </label>
                  <select
                    value={editingForm.categoryId}
                    onChange={(e) => {
                      const nextCategory = e.target.value as CategoryId;
                      const presetValues = new Set([
                        SHARED_DISH_IMAGE_PATH,
                        ...Object.values(CATEGORY_IMAGES),
                      ]);
                      const shouldUpdateImage =
                        !editingForm.imageUrl.trim() ||
                        presetValues.has(editingForm.imageUrl.trim());
                      setEditingForm({
                        ...editingForm,
                        categoryId: nextCategory,
                        imageUrl: shouldUpdateImage
                          ? getCategoryImage(nextCategory)
                          : editingForm.imageUrl,
                      });
                    }}
                    className="mt-1 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3 text-sm"
                  >
                    {data.categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--sj-ink)]">
                    Precio (ARS $)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={editingForm.price}
                    onChange={(e) => setEditingForm({ ...editingForm, price: e.target.value })}
                    placeholder="8500"
                    className="mt-1 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm tabular-nums"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--sj-ink)]">
                  Nombre del plato o bebida
                </label>
                <input
                  type="text"
                  value={editingForm.name}
                  onChange={(e) => setEditingForm({ ...editingForm, name: e.target.value })}
                  placeholder="Ej. Empanada Jujeña de Carne (Unidad)"
                  className="mt-1 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--sj-ink)]">
                  Descripción breve
                </label>
                <textarea
                  rows={2}
                  value={editingForm.description}
                  onChange={(e) => setEditingForm({ ...editingForm, description: e.target.value })}
                  placeholder="Ingredientes, tamaño o acompañamiento..."
                  className="mt-1 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--sj-ink)]">
                  Ruta de imagen en el proyecto
                </label>
                <input
                  type="text"
                  value={editingForm.imageUrl}
                  onChange={(e) => setEditingForm({ ...editingForm, imageUrl: e.target.value })}
                  placeholder={getCategoryImage(editingForm.categoryId)}
                  className="mt-1 h-11 w-full rounded-xl border border-[var(--sj-border)] bg-[var(--sj-bg)] px-3.5 text-sm"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-[var(--sj-ink)]">
                  Etiquetas informativas
                </span>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {ALL_TAGS.map((tag) => {
                    const selected = editingForm.tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setEditingForm({
                            ...editingForm,
                            tags: selected
                              ? editingForm.tags.filter((t) => t !== tag)
                              : [...editingForm.tags, tag],
                          })
                        }
                        className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
                          selected
                            ? 'border-[var(--sj-accent)] bg-[var(--sj-accent-soft)] text-[var(--sj-accent)]'
                            : 'border-[var(--sj-border)] bg-[var(--sj-bg)] text-[var(--sj-ink-muted)]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm font-medium text-[var(--sj-ink)]">
                <input
                  type="checkbox"
                  checked={editingForm.available}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, available: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--sj-accent)]"
                />
                Disponible para mostrar como activo hoy
              </label>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[var(--sj-border)] pt-4">
              <button
                type="button"
                onClick={() => setEditingForm(null)}
                className="min-h-[44px] rounded-xl border border-[var(--sj-border)] px-4 py-2 text-sm font-semibold text-[var(--sj-ink-muted)]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingItem}
                className="min-h-[44px] rounded-xl bg-[var(--sj-accent)] px-5 py-2 text-sm font-semibold text-white hover:bg-[var(--sj-accent-hover)] disabled:opacity-60"
              >
                {savingItem ? 'Guardando...' : 'Guardar producto'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
