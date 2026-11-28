import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createInitialMenuData, SHARED_DISH_IMAGE_PATH } from './src/data/initialMenu.ts';
import type { CategoryId, DietaryTag, MenuData, MenuItem } from './src/types/menu.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT =
  process.env.NODE_ENV === 'production' ? Number(process.env.PORT) || 3000 : 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const MENU_DATA_PATH = path.resolve(DATA_DIR, 'menu-data.json');
const ADMIN_AUTH_PATH = path.resolve(DATA_DIR, 'admin-auth.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length > 0
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 horas

const VALID_CATEGORIES = new Set<CategoryId>([
  'menu-diario',
  'empanadas',
  'pizzas',
  'napolitanas',
  'milanesas',
  'cafeteria',
  'bebidas',
]);

const VALID_TAGS = new Set<DietaryTag>([
  'Sugerencia de la casa',
  'Para compartir',
  'Vegetariano',
  'Sin TACC',
  'Picante suave',
  'Clásico',
]);

interface StoredAdminAuth {
  salt: string;
  hash: string;
  createdAt: string;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function writeJsonAtomic(filePath: string, payload: unknown): void {
  ensureDataDir();
  const tmpPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function loadMenuData(): MenuData {
  ensureDataDir();
  if (!fs.existsSync(MENU_DATA_PATH)) {
    const initial = createInitialMenuData();
    writeJsonAtomic(MENU_DATA_PATH, initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(MENU_DATA_PATH, 'utf8');
    return JSON.parse(raw) as MenuData;
  } catch {
    const fallback = createInitialMenuData();
    writeJsonAtomic(MENU_DATA_PATH, fallback);
    return fallback;
  }
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD ?? '').trim();
}

function loadStoredAdminAuth(): StoredAdminAuth | null {
  if (!fs.existsSync(ADMIN_AUTH_PATH)) {
    return null;
  }
  try {
    const raw = fs.readFileSync(ADMIN_AUTH_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StoredAdminAuth;
    if (parsed && typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqualText(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyAdminPassword(candidate: string): boolean {
  const envPass = getEnvAdminPassword();
  if (envPass.length > 0) {
    return safeEqualText(candidate, envPass);
  }
  const stored = loadStoredAdminAuth();
  if (!stored) {
    return false;
  }
  const candidateHash = hashPassword(candidate, stored.salt);
  return safeEqualText(candidateHash, stored.hash);
}

function createSessionToken(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const nonce = crypto.randomBytes(16).toString('hex');
  const payload = Buffer.from(JSON.stringify({ role: 'owner', exp: expiresAt, nonce })).toString(
    'base64url',
  );
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifySessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!safeEqualText(sig, expectedSig)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'owner' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesión requerida para editar el menú.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifySessionToken(token)) {
    res.status(401).json({ error: 'Sesión vencida o inválida. Volvé a ingresar.' });
    return;
  }
  next();
}

function sanitizeUrlInput(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function sanitizeTags(raw: unknown): DietaryTag[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((tag): tag is DietaryTag => typeof tag === 'string' && VALID_TAGS.has(tag as DietaryTag))
    .slice(0, 4);
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Public menu read
  app.get('/api/menu', (_req: Request, res: Response) => {
    const data = loadMenuData();
    res.json(data);
  });

  // Admin auth status
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const usesEnvSecret = getEnvAdminPassword().length > 0;
    const hasStored = loadStoredAdminAuth() !== null;
    res.json({
      configured: usesEnvSecret || hasStored,
      usesEnvSecret,
    });
  });

  // One-time bootstrap when no ADMIN_PASSWORD env var and no saved hash exist
  app.post('/api/admin/bootstrap', (req: Request, res: Response) => {
    if (getEnvAdminPassword().length > 0 || loadStoredAdminAuth() !== null) {
      res.status(409).json({
        error: 'La contraseña de administrador ya fue configurada.',
      });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({
        error: 'Elegí una contraseña de entre 6 y 128 caracteres.',
      });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(password, salt);
    writeJsonAtomic(ADMIN_AUTH_PATH, {
      salt,
      hash,
      createdAt: new Date().toISOString(),
    });
    const session = createSessionToken();
    res.status(201).json(session);
  });

  // Admin login
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const usesEnvSecret = getEnvAdminPassword().length > 0;
    const hasStored = loadStoredAdminAuth() !== null;
    if (!usesEnvSecret && !hasStored) {
      res.status(400).json({
        error: 'Primero configurá la contraseña inicial de administrador.',
      });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password || !verifyAdminPassword(password)) {
      res.status(401).json({ error: 'Contraseña incorrecta.' });
      return;
    }
    const session = createSessionToken();
    res.json(session);
  });

  // Verify active token
  app.get('/api/admin/verify', requireAdminAuth, (_req: Request, res: Response) => {
    res.json({ authenticated: true });
  });

  // Update daily menu date & notes
  app.put('/api/admin/daily-config', requireAdminAuth, (req: Request, res: Response) => {
    const dateLabel =
      typeof req.body?.dateLabel === 'string' ? req.body.dateLabel.trim().slice(0, 80) : '';
    const subtitle =
      typeof req.body?.subtitle === 'string' ? req.body.subtitle.trim().slice(0, 220) : '';
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 220) : '';

    if (!dateLabel) {
      res.status(400).json({ error: 'La fecha del menú diario es obligatoria.' });
      return;
    }

    const data = loadMenuData();
    data.dailyMenuConfig = {
      dateLabel,
      subtitle: subtitle || data.dailyMenuConfig.subtitle,
      note,
    };
    writeJsonAtomic(MENU_DATA_PATH, data);
    res.json(data);
  });

  // Create new menu item
  app.post('/api/admin/items', requireAdminAuth, (req: Request, res: Response) => {
    const categoryId = req.body?.categoryId as CategoryId;
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 120) : '';
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 280) : '';
    const price = Number(req.body?.price);
    const available = typeof req.body?.available === 'boolean' ? req.body.available : true;
    const featured = typeof req.body?.featured === 'boolean' ? req.body.featured : false;
    const tags = sanitizeTags(req.body?.tags);

    if (!VALID_CATEGORIES.has(categoryId)) {
      res.status(400).json({ error: 'Categoría inválida.' });
      return;
    }
    if (!name) {
      res.status(400).json({ error: 'El nombre del producto es obligatorio.' });
      return;
    }
    if (!Number.isFinite(price) || price < 0 || price > 10_000_000) {
      res.status(400).json({ error: 'Ingresá un precio válido en pesos argentinos.' });
      return;
    }

    const data = loadMenuData();
    const newItem: MenuItem = {
      id: `item-${crypto.randomBytes(4).toString('hex')}`,
      categoryId,
      name,
      description,
      price: Math.round(price),
      imageUrl: sanitizeUrlInput(req.body?.imageUrl, data.businessInfo.defaultDishImage || SHARED_DISH_IMAGE_PATH),
      available,
      featured,
      tags,
      updatedAt: new Date().toISOString(),
    };

    data.items.unshift(newItem);
    writeJsonAtomic(MENU_DATA_PATH, data);
    res.status(201).json(data);
  });

  // Update menu item
  app.put('/api/admin/items/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const data = loadMenuData();
    const index = data.items.findIndex((item) => item.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Producto no encontrado.' });
      return;
    }

    const existing = data.items[index];
    const categoryId = (req.body?.categoryId ?? existing.categoryId) as CategoryId;
    const name =
      typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 120) : existing.name;
    const description =
      typeof req.body?.description === 'string'
        ? req.body.description.trim().slice(0, 280)
        : existing.description;
    const price = req.body?.price !== undefined ? Number(req.body.price) : existing.price;

    if (!VALID_CATEGORIES.has(categoryId)) {
      res.status(400).json({ error: 'Categoría inválida.' });
      return;
    }
    if (!name) {
      res.status(400).json({ error: 'El nombre del producto es obligatorio.' });
      return;
    }
    if (!Number.isFinite(price) || price < 0 || price > 10_000_000) {
      res.status(400).json({ error: 'Ingresá un precio válido en pesos argentinos.' });
      return;
    }

    data.items[index] = {
      ...existing,
      categoryId,
      name,
      description,
      price: Math.round(price),
      imageUrl: sanitizeUrlInput(req.body?.imageUrl, existing.imageUrl),
      available: typeof req.body?.available === 'boolean' ? req.body.available : existing.available,
      featured: typeof req.body?.featured === 'boolean' ? req.body.featured : existing.featured,
      tags: req.body?.tags !== undefined ? sanitizeTags(req.body.tags) : existing.tags,
      updatedAt: new Date().toISOString(),
    };

    writeJsonAtomic(MENU_DATA_PATH, data);
    res.json(data);
  });

  // Fast 1-click toggle for "Agotado / Disponible"
  app.patch('/api/admin/items/:id/toggle-stock', requireAdminAuth, (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const data = loadMenuData();
    const index = data.items.findIndex((item) => item.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Producto no encontrado.' });
      return;
    }
    data.items[index] = {
      ...data.items[index],
      available: !data.items[index].available,
      updatedAt: new Date().toISOString(),
    };
    writeJsonAtomic(MENU_DATA_PATH, data);
    res.json(data);
  });

  // Fast inline price update
  app.patch('/api/admin/items/:id/price', requireAdminAuth, (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const price = Number(req.body?.price);
    if (!Number.isFinite(price) || price < 0 || price > 10_000_000) {
      res.status(400).json({ error: 'Precio inválido.' });
      return;
    }
    const data = loadMenuData();
    const index = data.items.findIndex((item) => item.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Producto no encontrado.' });
      return;
    }
    data.items[index] = {
      ...data.items[index],
      price: Math.round(price),
      updatedAt: new Date().toISOString(),
    };
    writeJsonAtomic(MENU_DATA_PATH, data);
    res.json(data);
  });

  // Delete menu item
  app.delete('/api/admin/items/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const data = loadMenuData();
    const nextItems = data.items.filter((item) => item.id !== id);
    if (nextItems.length === data.items.length) {
      res.status(404).json({ error: 'Producto no encontrado.' });
      return;
    }
    data.items = nextItems;
    writeJsonAtomic(MENU_DATA_PATH, data);
    res.json(data);
  });

  // Update business info
  app.put('/api/admin/business', requireAdminAuth, (req: Request, res: Response) => {
    const data = loadMenuData();
    const b = data.businessInfo;
    data.businessInfo = {
      ...b,
      name: typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim().slice(0, 80) : b.name,
      tagline:
        typeof req.body?.tagline === 'string' && req.body.tagline.trim()
          ? req.body.tagline.trim().slice(0, 100)
          : b.tagline,
      address:
        typeof req.body?.address === 'string' && req.body.address.trim()
          ? req.body.address.trim().slice(0, 120)
          : b.address,
      city:
        typeof req.body?.city === 'string' && req.body.city.trim()
          ? req.body.city.trim().slice(0, 100)
          : b.city,
      mapsQuery: sanitizeUrlInput(req.body?.mapsQuery, b.mapsQuery),
      hoursPrimary:
        typeof req.body?.hoursPrimary === 'string' && req.body.hoursPrimary.trim()
          ? req.body.hoursPrimary.trim().slice(0, 140)
          : b.hoursPrimary,
      hoursSecondary:
        typeof req.body?.hoursSecondary === 'string'
          ? req.body.hoursSecondary.trim().slice(0, 140)
          : b.hoursSecondary,
      phone:
        typeof req.body?.phone === 'string' && req.body.phone.trim()
          ? req.body.phone.trim().slice(0, 50)
          : b.phone,
      instagram:
        typeof req.body?.instagram === 'string'
          ? req.body.instagram.trim().slice(0, 60)
          : b.instagram,
      paymentMethods:
        typeof req.body?.paymentMethods === 'string' && req.body.paymentMethods.trim()
          ? req.body.paymentMethods.trim().slice(0, 200)
          : b.paymentMethods,
    };
    writeJsonAtomic(MENU_DATA_PATH, data);
    res.json(data);
  });

  // Vite in dev or static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sabores Jujeños servidor corriendo en http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Error al iniciar el servidor:', err);
  process.exit(1);
});
