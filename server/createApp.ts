import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createInitialMenuData, SHARED_DISH_IMAGE_PATH } from '../src/data/initialMenu.ts';
import type { CategoryId, DietaryTag, MenuData, MenuItem } from '../src/types/menu.ts';

dotenv.config();

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL
  ? path.resolve('/tmp', 'sabores-jujenos-data')
  : path.resolve(process.cwd(), 'data');
const MENU_DATA_PATH = path.resolve(DATA_DIR, 'menu-data.json');
const ADMIN_AUTH_PATH = path.resolve(DATA_DIR, 'admin-auth.json');

const MENU_BLOB_NAME = 'sabores-jujenos-menu.json';
const AUTH_BLOB_NAME = 'sabores-jujenos-auth.json';
const BLOB_ACCESS = 'private' as const;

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

function getBlobToken(): string {
  return (process.env.BLOB_READ_WRITE_TOKEN ?? '').trim();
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

async function readBlobJson<T>(blobName: string): Promise<T | null> {
  const token = getBlobToken();
  if (!token) return null;
  try {
    const { get } = await import('@vercel/blob');
    const result = await get(blobName, { access: BLOB_ACCESS, token, useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    const raw = await new Response(result.stream).text();
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function writeBlobJson(blobName: string, payload: unknown): Promise<boolean> {
  const token = getBlobToken();
  if (!token) return false;
  const { put } = await import('@vercel/blob');
  await put(blobName, JSON.stringify(payload, null, 2), {
    access: BLOB_ACCESS,
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    token,
  });
  return true;
}

async function loadMenuData(): Promise<MenuData> {
  if (getBlobToken()) {
    const fromBlob = await readBlobJson<MenuData>(MENU_BLOB_NAME);
    if (fromBlob && Array.isArray(fromBlob.items)) {
      return fromBlob;
    }
    const initial = createInitialMenuData();
    await writeBlobJson(MENU_BLOB_NAME, initial).catch(() => false);
    return initial;
  }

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

async function saveMenuData(data: MenuData): Promise<void> {
  if (getBlobToken()) {
    await writeBlobJson(MENU_BLOB_NAME, data);
    return;
  }
  writeJsonAtomic(MENU_DATA_PATH, data);
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD ?? '').trim();
}

async function loadStoredAdminAuth(): Promise<StoredAdminAuth | null> {
  if (getBlobToken()) {
    const fromBlob = await readBlobJson<StoredAdminAuth>(AUTH_BLOB_NAME);
    if (fromBlob && typeof fromBlob.salt === 'string' && typeof fromBlob.hash === 'string') {
      return fromBlob;
    }
    return null;
  }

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

async function saveStoredAdminAuth(auth: StoredAdminAuth): Promise<void> {
  if (getBlobToken()) {
    await writeBlobJson(AUTH_BLOB_NAME, auth);
    return;
  }
  writeJsonAtomic(ADMIN_AUTH_PATH, auth);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqualText(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

async function verifyAdminPassword(candidate: string): Promise<boolean> {
  const envPass = getEnvAdminPassword();
  if (envPass.length > 0) {
    return safeEqualText(candidate, envPass);
  }
  const stored = await loadStoredAdminAuth();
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

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'ok',
      app: 'Sabores Jujeños',
      storage: getBlobToken() ? 'vercel-blob' : IS_VERCEL ? 'tmp' : 'local-json',
      time: new Date().toISOString(),
    });
  });

  // Public menu read
  app.get('/api/menu', async (_req: Request, res: Response) => {
    try {
      const data = await loadMenuData();
      res.json(data);
    } catch {
      res.status(500).json({ error: 'No se pudo cargar el menú.' });
    }
  });

  // Admin auth status
  app.get('/api/admin/status', async (_req: Request, res: Response) => {
    try {
      const usesEnvSecret = getEnvAdminPassword().length > 0;
      const hasStored = (await loadStoredAdminAuth()) !== null;
      res.json({
        configured: usesEnvSecret || hasStored,
        usesEnvSecret,
      });
    } catch {
      res.status(500).json({ error: 'Error consultando el estado administrativo.' });
    }
  });

  // One-time bootstrap when no ADMIN_PASSWORD env var and no saved hash exist
  app.post('/api/admin/bootstrap', async (req: Request, res: Response) => {
    try {
      if (getEnvAdminPassword().length > 0 || (await loadStoredAdminAuth()) !== null) {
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
      await saveStoredAdminAuth({
        salt,
        hash,
        createdAt: new Date().toISOString(),
      });
      const session = createSessionToken();
      res.status(201).json(session);
    } catch {
      res.status(500).json({ error: 'No se pudo guardar la clave inicial.' });
    }
  });

  // Admin login
  app.post('/api/admin/login', async (req: Request, res: Response) => {
    try {
      const usesEnvSecret = getEnvAdminPassword().length > 0;
      const hasStored = (await loadStoredAdminAuth()) !== null;
      if (!usesEnvSecret && !hasStored) {
        res.status(400).json({
          error: 'Primero configurá la contraseña inicial de administrador.',
        });
        return;
      }
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!password || !(await verifyAdminPassword(password))) {
        res.status(401).json({ error: 'Contraseña incorrecta.' });
        return;
      }
      const session = createSessionToken();
      res.json(session);
    } catch {
      res.status(500).json({ error: 'No se pudo iniciar sesión.' });
    }
  });

  // Verify active token
  app.get('/api/admin/verify', requireAdminAuth, (_req: Request, res: Response) => {
    res.json({ authenticated: true });
  });

  // Update daily menu date & notes
  app.put('/api/admin/daily-config', requireAdminAuth, async (req: Request, res: Response) => {
    try {
      const dateLabel =
        typeof req.body?.dateLabel === 'string' ? req.body.dateLabel.trim().slice(0, 80) : '';
      const subtitle =
        typeof req.body?.subtitle === 'string' ? req.body.subtitle.trim().slice(0, 220) : '';
      const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 220) : '';

      if (!dateLabel) {
        res.status(400).json({ error: 'La fecha del menú diario es obligatoria.' });
        return;
      }

      const data = await loadMenuData();
      data.dailyMenuConfig = {
        dateLabel,
        subtitle: subtitle || data.dailyMenuConfig.subtitle,
        note,
      };
      await saveMenuData(data);
      res.json(data);
    } catch {
      res.status(500).json({ error: 'No se pudo actualizar el menú diario.' });
    }
  });

  // Create new menu item
  app.post('/api/admin/items', requireAdminAuth, async (req: Request, res: Response) => {
    try {
      const categoryId = req.body?.categoryId as CategoryId;
      const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 120) : '';
      const description =
        typeof req.body?.description === 'string'
          ? req.body.description.trim().slice(0, 280)
          : '';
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

      const data = await loadMenuData();
      const newItem: MenuItem = {
        id: `item-${crypto.randomBytes(4).toString('hex')}`,
        categoryId,
        name,
        description,
        price: Math.round(price),
        imageUrl: sanitizeUrlInput(
          req.body?.imageUrl,
          data.businessInfo.defaultDishImage || SHARED_DISH_IMAGE_PATH,
        ),
        available,
        featured,
        tags,
        updatedAt: new Date().toISOString(),
      };

      data.items.unshift(newItem);
      await saveMenuData(data);
      res.status(201).json(data);
    } catch {
      res.status(500).json({ error: 'No se pudo crear el producto.' });
    }
  });

  // Update menu item
  app.put('/api/admin/items/:id', requireAdminAuth, async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '');
      const data = await loadMenuData();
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
        available:
          typeof req.body?.available === 'boolean' ? req.body.available : existing.available,
        featured: typeof req.body?.featured === 'boolean' ? req.body.featured : existing.featured,
        tags: req.body?.tags !== undefined ? sanitizeTags(req.body?.tags) : existing.tags,
        updatedAt: new Date().toISOString(),
      };

      await saveMenuData(data);
      res.json(data);
    } catch {
      res.status(500).json({ error: 'No se pudo actualizar el producto.' });
    }
  });

  // Fast 1-click toggle for "Agotado / Disponible"
  app.patch(
    '/api/admin/items/:id/toggle-stock',
    requireAdminAuth,
    async (req: Request, res: Response) => {
      try {
        const id = String(req.params.id || '');
        const data = await loadMenuData();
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
        await saveMenuData(data);
        res.json(data);
      } catch {
        res.status(500).json({ error: 'No se pudo actualizar el stock.' });
      }
    },
  );

  // Fast inline price update
  app.patch('/api/admin/items/:id/price', requireAdminAuth, async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '');
      const price = Number(req.body?.price);
      if (!Number.isFinite(price) || price < 0 || price > 10_000_000) {
        res.status(400).json({ error: 'Precio inválido.' });
        return;
      }
      const data = await loadMenuData();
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
      await saveMenuData(data);
      res.json(data);
    } catch {
      res.status(500).json({ error: 'No se pudo actualizar el precio.' });
    }
  });

  // Delete menu item
  app.delete('/api/admin/items/:id', requireAdminAuth, async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '');
      const data = await loadMenuData();
      const nextItems = data.items.filter((item) => item.id !== id);
      if (nextItems.length === data.items.length) {
        res.status(404).json({ error: 'Producto no encontrado.' });
        return;
      }
      data.items = nextItems;
      await saveMenuData(data);
      res.json(data);
    } catch {
      res.status(500).json({ error: 'No se pudo eliminar el producto.' });
    }
  });

  // Update business info
  app.put('/api/admin/business', requireAdminAuth, async (req: Request, res: Response) => {
    try {
      const data = await loadMenuData();
      const b = data.businessInfo;
      data.businessInfo = {
        ...b,
        name:
          typeof req.body?.name === 'string' && req.body.name.trim()
            ? req.body.name.trim().slice(0, 80)
            : b.name,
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
      await saveMenuData(data);
      res.json(data);
    } catch {
      res.status(500).json({ error: 'No se pudieron actualizar los datos del local.' });
    }
  });

  return app;
}
