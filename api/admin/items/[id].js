// server/createApp.ts
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import express from "express";

// src/data/initialMenu.ts
var SHARED_LOGO_PATH = "/assets/aistudio/dreamina-2026-11-27-6790-Flat_vector_combination_logo__warm_terra..._7a0f187f.jpeg";
var SHARED_DISH_IMAGE_PATH = "/assets/plato-ejemplo.jpg";
function formatTodayLabelEsAR(date = /* @__PURE__ */ new Date()) {
  const formatted = new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}
function createInitialMenuData() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return {
    businessInfo: {
      name: "Sabores Juje\xF1os",
      tagline: "Comida casera y minutas",
      address: "Lavalle 428, Centro",
      city: "San Salvador de Jujuy, Jujuy",
      mapsQuery: "https://maps.google.com/?q=Lavalle+428+San+Salvador+de+Jujuy",
      hoursPrimary: "Lunes a s\xE1bados de 08:30 a 15:30 y de 18:30 a 00:00",
      hoursSecondary: "Domingos de 11:00 a 16:00 \xB7 Cafeter\xEDa todo el d\xEDa",
      phone: "+54 9 388 452-8910",
      instagram: "@saboresjujenos.ok",
      paymentMethods: "Efectivo (10% off en mostrador), Transferencia, Mercado Pago, D\xE9bito y Cr\xE9dito",
      logoPath: SHARED_LOGO_PATH,
      defaultDishImage: SHARED_DISH_IMAGE_PATH
    },
    dailyMenuConfig: {
      dateLabel: formatTodayLabelEsAR(),
      subtitle: "Platos caseros preparados cada ma\xF1ana con ingredientes frescos de la quebrada y los valles.",
      note: "Incluye pan casero. Consult\xE1 en mostrador por la opci\xF3n vegetariana del d\xEDa."
    },
    categories: [
      {
        id: "menu-diario",
        name: "Men\xFA Diario",
        description: "Platos del d\xEDa con precio actualizado en jornada.",
        order: 1
      },
      {
        id: "empanadas",
        name: "Empanadas",
        description: "Masa casera, repulgue artesanal y cocci\xF3n al horno o fritas.",
        order: 2
      },
      {
        id: "pizzas",
        name: "Pizzas",
        description: "Masa a la piedra con muzzarella seleccionada, en tama\xF1o individual o grande.",
        order: 3
      },
      {
        id: "napolitanas",
        name: "Napolitanas",
        description: "Cubiertas con salsa de tomate casera, muzzarella fundida y guarnici\xF3n.",
        order: 4
      },
      {
        id: "milanesas",
        name: "Milanesas",
        description: "De ternera o suprema, tiernas y crocantes, al plato o en s\xE1ndwich.",
        order: 5
      },
      {
        id: "cafeteria",
        name: "Cafeter\xEDa",
        description: "Caf\xE9 com\xFAn, caf\xE9 silvestre tradicional, submarino e infusiones norte\xF1as.",
        order: 6
      },
      {
        id: "bebidas",
        name: "Bebidas",
        description: "Gaseosas, aguas saborizadas y agua mineral bien fr\xEDas.",
        order: 7
      }
    ],
    items: [
      // MENÚ DIARIO
      {
        id: "md-1",
        categoryId: "menu-diario",
        name: "Locro Pulsudo Juje\xF1o",
        description: "Ma\xEDz blanco, porotos, zapallo criollo, panceta, chorizo colorado y salsa picante aparte.",
        price: 11800,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: true,
        tags: ["Sugerencia de la casa", "Sin TACC"],
        updatedAt: now
      },
      {
        id: "md-2",
        categoryId: "menu-diario",
        name: "Guiso de Quinoa y Verduras de la Quebrada",
        description: "Quinoa real cocida a fuego lento con papas andinas, choclo, morr\xF3n y queso de cabra.",
        price: 9600,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: true,
        tags: ["Vegetariano", "Sin TACC"],
        updatedAt: now
      },
      {
        id: "md-3",
        categoryId: "menu-diario",
        name: "Cazuela de Cordero al Malbec",
        description: "Cocci\xF3n lenta de 4 horas con papas r\xFAsticas, zanahorias y romero fresco.",
        price: 13400,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Sugerencia de la casa"],
        updatedAt: now
      },
      {
        id: "md-4",
        categoryId: "menu-diario",
        name: "Humita en Chala (2 unidades)",
        description: "Choclo rallado, albahaca, cebolla rehogada y queso fresco, servida con salsa criolla.",
        price: 8900,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Vegetariano", "Sin TACC"],
        updatedAt: now
      },
      {
        id: "md-5",
        categoryId: "menu-diario",
        name: "Pollo al Horno con Papas Doradas",
        description: "Cuarto trasero marinado al lim\xF3n y piment\xF3n dulce, acompa\xF1ado con ensalada mixta.",
        price: 10200,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: false,
        featured: false,
        tags: ["Cl\xE1sico"],
        updatedAt: now
      },
      // EMPANADAS
      {
        id: "emp-1",
        categoryId: "empanadas",
        name: "Empanada Juje\xF1a de Carne Cortada a Cuchillo (Unidad)",
        description: "Carne vacuna, papa en cubos peque\xF1os, verdeo, comino y piment\xF3n de Cachi.",
        price: 1600,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: true,
        tags: ["Sugerencia de la casa"],
        updatedAt: now
      },
      {
        id: "emp-2",
        categoryId: "empanadas",
        name: "Media Docena de Empanadas Surtidas (6 unidades)",
        description: "Eleg\xED entre carne cortada a cuchillo, pollo desmenuzado, jam\xF3n y queso o queso y cebolla.",
        price: 9e3,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Para compartir"],
        updatedAt: now
      },
      {
        id: "emp-3",
        categoryId: "empanadas",
        name: "Docena de Empanadas Juje\xF1as (12 unidades)",
        description: "Horneadas o fritas al momento. Incluye yasgua casera (salsa de tomate picante).",
        price: 17200,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: true,
        tags: ["Para compartir", "Sugerencia de la casa"],
        updatedAt: now
      },
      {
        id: "emp-4",
        categoryId: "empanadas",
        name: "Empanada de Queso de Cabra y Choclo (Unidad)",
        description: "Relleno cremoso con queso artesanal, granos de choclo dulce y albahaca.",
        price: 1650,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Vegetariano"],
        updatedAt: now
      },
      {
        id: "emp-5",
        categoryId: "empanadas",
        name: "Empanada de Pollo al Verdeo (Unidad)",
        description: "Pechuga desmenuzada lentamente con cebolla de verdeo, morr\xF3n rojo y caldo casero.",
        price: 1550,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Cl\xE1sico"],
        updatedAt: now
      },
      // PIZZAS
      {
        id: "piz-1",
        categoryId: "pizzas",
        name: "Pizza Muzzarella Individual (4 porciones)",
        description: "Salsa de tomate natural, abundante muzzarella, or\xE9gano serrano y aceitunas verdes.",
        price: 7800,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Vegetariano", "Cl\xE1sico"],
        updatedAt: now
      },
      {
        id: "piz-2",
        categoryId: "pizzas",
        name: "Pizza Muzzarella Grande (8 porciones)",
        description: "Ideal para compartir: masa crocante, salsa casera, muzzarella fundida y aceitunas.",
        price: 13500,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Para compartir", "Vegetariano"],
        updatedAt: now
      },
      {
        id: "piz-3",
        categoryId: "pizzas",
        name: "Pizza Especial Juje\xF1a Grande (8 porciones)",
        description: "Muzzarella, jam\xF3n cocido, morrones asados al horno de barro y huevo rallado.",
        price: 15900,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: true,
        tags: ["Para compartir", "Sugerencia de la casa"],
        updatedAt: now
      },
      {
        id: "piz-4",
        categoryId: "pizzas",
        name: "Pizza Fugazzeta Rellena (8 porciones)",
        description: "Doble masa rellena con muzzarella y cebolla caramelizada con pimienta negra.",
        price: 16400,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Para compartir", "Vegetariano"],
        updatedAt: now
      },
      // NAPOLITANAS
      {
        id: "nap-1",
        categoryId: "napolitanas",
        name: "Milanesa Napolitana Individual con Fritas",
        description: "Nalga de ternera con salsa filetto casera, jam\xF3n, muzzarella y papas fritas bast\xF3n.",
        price: 12900,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: true,
        tags: ["Cl\xE1sico"],
        updatedAt: now
      },
      {
        id: "nap-2",
        categoryId: "napolitanas",
        name: "Napolitana XL para Compartir (2 a 3 personas)",
        description: "Porci\xF3n generosa cubierta con tomate en rodajas, ajo perejil, muzzarella y lluvia de papas.",
        price: 22500,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: true,
        tags: ["Para compartir", "Sugerencia de la casa"],
        updatedAt: now
      },
      {
        id: "nap-3",
        categoryId: "napolitanas",
        name: "Suprema Napolitana con Pur\xE9 Mixto",
        description: "Pechuga de pollo empanada con salsa suave, muzzarella y pur\xE9 de papa y calabaza.",
        price: 12200,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Cl\xE1sico"],
        updatedAt: now
      },
      // MILANESAS
      {
        id: "mil-1",
        categoryId: "milanesas",
        name: "Milanesa Cl\xE1sica de Ternera al Plato",
        description: "Acompa\xF1ada a elecci\xF3n con papas fritas caseras, pur\xE9 o ensalada completa.",
        price: 10900,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Cl\xE1sico"],
        updatedAt: now
      },
      {
        id: "mil-2",
        categoryId: "milanesas",
        name: "Milanesa a Caballo con Papas R\xFAsticas",
        description: "Milanesa de carne coronada con dos huevos fritos de campo y papas al piment\xF3n.",
        price: 12400,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Sugerencia de la casa"],
        updatedAt: now
      },
      {
        id: "mil-3",
        categoryId: "milanesas",
        name: "S\xE1ndwich de Milanesa Completo (Pan Casero)",
        description: "Pan reci\xE9n horneado, milanesa tierna, lechuga, tomate, jam\xF3n, queso y mayonesa casera.",
        price: 9800,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: true,
        tags: ["Cl\xE1sico"],
        updatedAt: now
      },
      {
        id: "mil-4",
        categoryId: "milanesas",
        name: "Milanesa de Berenjena Gratinada",
        description: "Opci\xF3n vegetariana rebozada en avena y pan rallado, gratinada con queso y ensalada verde.",
        price: 9400,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Vegetariano"],
        updatedAt: now
      },
      // CAFETERÍA
      {
        id: "caf-1",
        categoryId: "cafeteria",
        name: "Caf\xE9 Com\xFAn (Pocillo / Jarrito)",
        description: "Cl\xE1sico caf\xE9 de m\xE1quina tostado equilibrado, servido bien caliente.",
        price: 2600,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Cl\xE1sico"],
        updatedAt: now
      },
      {
        id: "caf-2",
        categoryId: "cafeteria",
        name: "Caf\xE9 Silvestre (El de Siempre)",
        description: "Taza grande tradicional estilo norte\xF1o: caf\xE9 filtrado suave, arom\xE1tico y rendidor.",
        price: 3100,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: true,
        tags: ["Sugerencia de la casa"],
        updatedAt: now
      },
      {
        id: "caf-3",
        categoryId: "cafeteria",
        name: "Submarino Cl\xE1sico",
        description: "Vaso alto de leche espumada bien caliente con barra entera de chocolate semiamargo.",
        price: 4200,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: true,
        tags: ["Sin TACC", "Cl\xE1sico"],
        updatedAt: now
      },
      {
        id: "caf-4",
        categoryId: "cafeteria",
        name: "Caf\xE9 con Leche + 2 Tortillas Juje\xF1as",
        description: "Taz\xF3n de caf\xE9 con leche acompa\xF1ado de dos tortillas caseras tibias.",
        price: 4900,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Sugerencia de la casa"],
        updatedAt: now
      },
      {
        id: "caf-5",
        categoryId: "cafeteria",
        name: "T\xE9 de Hierbas Andinas / Mate Cocido",
        description: "Infusi\xF3n caliente con selecci\xF3n de mu\xF1a, cedr\xF3n, coca o mate cocido tradicional.",
        price: 2400,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Vegetariano", "Sin TACC"],
        updatedAt: now
      },
      // BEBIDAS
      {
        id: "beb-1",
        categoryId: "bebidas",
        name: "Coca-Cola Original / Sin Az\xFAcar (500 ml)",
        description: "Botella individual bien fr\xEDa.",
        price: 2900,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Sin TACC"],
        updatedAt: now
      },
      {
        id: "beb-2",
        categoryId: "bebidas",
        name: "Coca-Cola Familiar (1,5 L)",
        description: "Botella grande para compartir en la mesa.",
        price: 5400,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Para compartir", "Sin TACC"],
        updatedAt: now
      },
      {
        id: "beb-3",
        categoryId: "bebidas",
        name: "Sprite / Fanta Naranja (500 ml)",
        description: "Gaseosa individual fr\xEDa en botella.",
        price: 2900,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Sin TACC"],
        updatedAt: now
      },
      {
        id: "beb-4",
        categoryId: "bebidas",
        name: "Agua Saborizada Aquarius (500 ml)",
        description: "Sabores disponibles: manzana, pomelo o pera.",
        price: 2700,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Sin TACC"],
        updatedAt: now
      },
      {
        id: "beb-5",
        categoryId: "bebidas",
        name: "Agua Mineral Con o Sin Gas (500 ml)",
        description: "Agua pura de vertiente, con o sin gas.",
        price: 2300,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: false,
        tags: ["Sin TACC"],
        updatedAt: now
      },
      {
        id: "beb-6",
        categoryId: "bebidas",
        name: "Limonada Casera con Jengibre y Menta (Jarra 1 L)",
        description: "Exprimida al instante con hielo, rodajas de lim\xF3n y menta fresca.",
        price: 5200,
        imageUrl: SHARED_DISH_IMAGE_PATH,
        available: true,
        featured: true,
        tags: ["Para compartir", "Sin TACC", "Vegetariano"],
        updatedAt: now
      }
    ]
  };
}

// server/createApp.ts
dotenv.config();
var IS_VERCEL = Boolean(process.env.VERCEL);
var DATA_DIR = IS_VERCEL ? path.resolve("/tmp", "sabores-jujenos-data") : path.resolve(process.cwd(), "data");
var MENU_DATA_PATH = path.resolve(DATA_DIR, "sabores-jujenos-menu.json");
var ADMIN_AUTH_PATH = path.resolve(DATA_DIR, "admin-auth.json");
var MENU_BLOB_NAME = "sabores-jujenos-menu.json";
var AUTH_BLOB_NAME = "sabores-jujenos-auth.json";
var BLOB_ACCESS = "private";
var EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");
var TOKEN_TTL_MS = 1e3 * 60 * 60 * 12;
var VALID_CATEGORIES = /* @__PURE__ */ new Set([
  "menu-diario",
  "empanadas",
  "pizzas",
  "napolitanas",
  "milanesas",
  "cafeteria",
  "bebidas"
]);
var VALID_TAGS = /* @__PURE__ */ new Set([
  "Sugerencia de la casa",
  "Para compartir",
  "Vegetariano",
  "Sin TACC",
  "Picante suave",
  "Cl\xE1sico"
]);
function getBlobToken() {
  return (process.env.BLOB_READ_WRITE_TOKEN ?? "").trim();
}
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}
function writeJsonAtomic(filePath, payload) {
  ensureDataDir();
  const tmpPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), "utf8");
  fs.renameSync(tmpPath, filePath);
}
async function readBlobJson(blobName) {
  const token = getBlobToken();
  if (!token) return null;
  try {
    const { get } = await import("@vercel/blob");
    const result = await get(blobName, { access: BLOB_ACCESS, token, useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    const raw = await new Response(result.stream).text();
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
async function writeBlobJson(blobName, payload) {
  const token = getBlobToken();
  if (!token) return false;
  const { put } = await import("@vercel/blob");
  await put(blobName, JSON.stringify(payload, null, 2), {
    access: BLOB_ACCESS,
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    token
  });
  return true;
}
async function loadMenuData() {
  if (getBlobToken()) {
    const fromBlob = await readBlobJson(MENU_BLOB_NAME);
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
    const raw = fs.readFileSync(MENU_DATA_PATH, "utf8");
    return JSON.parse(raw);
  } catch {
    const fallback = createInitialMenuData();
    writeJsonAtomic(MENU_DATA_PATH, fallback);
    return fallback;
  }
}
async function saveMenuData(data) {
  if (getBlobToken()) {
    await writeBlobJson(MENU_BLOB_NAME, data);
    return;
  }
  writeJsonAtomic(MENU_DATA_PATH, data);
}
function getEnvAdminPassword() {
  return (process.env.ADMIN_PASSWORD ?? "").trim();
}
async function loadStoredAdminAuth() {
  if (getBlobToken()) {
    const fromBlob = await readBlobJson(AUTH_BLOB_NAME);
    if (fromBlob && typeof fromBlob.salt === "string" && typeof fromBlob.hash === "string") {
      return fromBlob;
    }
    return null;
  }
  if (!fs.existsSync(ADMIN_AUTH_PATH)) {
    return null;
  }
  try {
    const raw = fs.readFileSync(ADMIN_AUTH_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.salt === "string" && typeof parsed.hash === "string") {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}
function safeEqualText(a, b) {
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}
async function resolveSessionSecret() {
  const explicit = (process.env.SESSION_SECRET ?? "").trim();
  if (explicit) return explicit;
  const envPass = getEnvAdminPassword();
  if (envPass) {
    return crypto.createHmac("sha256", envPass).update("sabores-jujenos-session-key").digest("hex");
  }
  const stored = await loadStoredAdminAuth();
  if (stored) {
    return crypto.createHmac("sha256", stored.hash).update(`sabores-jujenos:${stored.salt}`).digest("hex");
  }
  return EPHEMERAL_FALLBACK_SECRET;
}
async function verifySessionToken(token) {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const secret = await resolveSessionSecret();
  const expectedSig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  if (!safeEqualText(sig, expectedSig)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return decoded.role === "owner" && typeof decoded.exp === "number" && decoded.exp > Date.now();
  } catch {
    return false;
  }
}
async function ensureAdminAuthorized(req, res) {
  const rawHeader = req.headers.authorization;
  const authHeader = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Sesi\xF3n requerida para editar el men\xFA." });
    return false;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!await verifySessionToken(token)) {
    res.status(401).json({ error: "Sesi\xF3n vencida o inv\xE1lida. Volv\xE9 a ingresar." });
    return false;
  }
  return true;
}
function sanitizeUrlInput(raw, fallback) {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}
function sanitizeTags(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((tag) => typeof tag === "string" && VALID_TAGS.has(tag)).slice(0, 4);
}
async function adminUpdateItemHandler(req, res) {
  if (!await ensureAdminAuthorized(req, res)) return;
  try {
    const id = String(req.params?.id || "");
    const data = await loadMenuData();
    const index = data.items.findIndex((item) => item.id === id);
    if (index === -1) {
      res.status(404).json({ error: "Producto no encontrado." });
      return;
    }
    const existing = data.items[index];
    const categoryId = req.body?.categoryId ?? existing.categoryId;
    const name = typeof req.body?.name === "string" ? req.body.name.trim().slice(0, 120) : existing.name;
    const description = typeof req.body?.description === "string" ? req.body.description.trim().slice(0, 280) : existing.description;
    const price = req.body?.price !== void 0 ? Number(req.body.price) : existing.price;
    if (!VALID_CATEGORIES.has(categoryId)) {
      res.status(400).json({ error: "Categor\xEDa inv\xE1lida." });
      return;
    }
    if (!name) {
      res.status(400).json({ error: "El nombre del producto es obligatorio." });
      return;
    }
    if (!Number.isFinite(price) || price < 0 || price > 1e7) {
      res.status(400).json({ error: "Ingres\xE1 un precio v\xE1lido en pesos argentinos." });
      return;
    }
    data.items[index] = {
      ...existing,
      categoryId,
      name,
      description,
      price: Math.round(price),
      imageUrl: sanitizeUrlInput(req.body?.imageUrl, existing.imageUrl),
      available: typeof req.body?.available === "boolean" ? req.body.available : existing.available,
      featured: typeof req.body?.featured === "boolean" ? req.body.featured : existing.featured,
      tags: req.body?.tags !== void 0 ? sanitizeTags(req.body?.tags) : existing.tags,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await saveMenuData(data);
    res.status(200).json(data);
  } catch {
    res.status(500).json({ error: "No se pudo actualizar el producto." });
  }
}
async function adminDeleteItemHandler(req, res) {
  if (!await ensureAdminAuthorized(req, res)) return;
  try {
    const id = String(req.params?.id || "");
    const data = await loadMenuData();
    const nextItems = data.items.filter((item) => item.id !== id);
    if (nextItems.length === data.items.length) {
      res.status(404).json({ error: "Producto no encontrado." });
      return;
    }
    data.items = nextItems;
    await saveMenuData(data);
    res.status(200).json(data);
  } catch {
    res.status(500).json({ error: "No se pudo eliminar el producto." });
  }
}

// server/handlers/http.ts
function extractParamsFromPath(pathname) {
  const segments = pathname.split("/").filter(Boolean);
  if (segments[0] === "api" && segments[1] === "admin" && segments[2] === "items" && segments[3]) {
    return { id: decodeURIComponent(segments[3]) };
  }
  return {};
}
async function runNodeHandler(request, handler) {
  const url = new URL(request.url);
  let statusCode = 200;
  let payload = null;
  const responseHeaders = new Headers();
  const req = {
    params: extractParamsFromPath(url.pathname),
    query: Object.fromEntries(url.searchParams.entries()),
    headers: Object.fromEntries(request.headers.entries()),
    body: void 0
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    try {
      req.body = await request.json();
    } catch {
      req.body = {};
    }
  }
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      payload = body;
      return this;
    },
    setHeader(name, value) {
      responseHeaders.set(name, value);
    }
  };
  await handler(req, res);
  responseHeaders.set("Content-Type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(payload), {
    status: statusCode,
    headers: responseHeaders
  });
}

// server/handlers/adminItemById.ts
function PUT(request) {
  return runNodeHandler(request, adminUpdateItemHandler);
}
function DELETE(request) {
  return runNodeHandler(request, adminDeleteItemHandler);
}
export {
  DELETE,
  PUT
};
