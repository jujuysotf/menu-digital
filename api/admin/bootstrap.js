// server/createApp.ts
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import express from "express";
dotenv.config();
var IS_VERCEL = Boolean(process.env.VERCEL);
var DATA_DIR = IS_VERCEL ? path.resolve("/tmp", "sabores-jujenos-data") : path.resolve(process.cwd(), "data");
var MENU_DATA_PATH = path.resolve(DATA_DIR, "sabores-jujenos-menu.json");
var ADMIN_AUTH_PATH = path.resolve(DATA_DIR, "admin-auth.json");
var AUTH_BLOB_NAME = "sabores-jujenos-auth.json";
var BLOB_ACCESS = "private";
var EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");
var TOKEN_TTL_MS = 1e3 * 60 * 60 * 12;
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
async function saveStoredAdminAuth(auth) {
  if (getBlobToken()) {
    await writeBlobJson(AUTH_BLOB_NAME, auth);
    return;
  }
  writeJsonAtomic(ADMIN_AUTH_PATH, auth);
}
function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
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
async function createSessionToken() {
  const secret = await resolveSessionSecret();
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const nonce = crypto.randomBytes(16).toString("hex");
  const payload = Buffer.from(JSON.stringify({ role: "owner", exp: expiresAt, nonce })).toString(
    "base64url"
  );
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return { token: `${payload}.${sig}`, expiresAt };
}
async function adminBootstrapHandler(req, res) {
  try {
    if (getEnvAdminPassword().length > 0 || await loadStoredAdminAuth() !== null) {
      res.status(409).json({ error: "La contrase\xF1a de administrador ya fue configurada." });
      return;
    }
    const password = typeof req.body?.password === "string" ? req.body.password.trim() : "";
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: "Eleg\xED una contrase\xF1a de entre 6 y 128 caracteres." });
      return;
    }
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = hashPassword(password, salt);
    await saveStoredAdminAuth({
      salt,
      hash,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    const session = await createSessionToken();
    res.status(201).json(session);
  } catch {
    res.status(500).json({ error: "No se pudo guardar la clave inicial." });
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

// server/handlers/adminBootstrap.ts
function POST(request) {
  return runNodeHandler(request, adminBootstrapHandler);
}
export {
  POST
};
