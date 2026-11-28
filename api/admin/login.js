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
function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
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
async function verifyAdminPassword(candidate) {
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
async function adminLoginHandler(req, res) {
  try {
    const usesEnvSecret = getEnvAdminPassword().length > 0;
    const hasStored = await loadStoredAdminAuth() !== null;
    if (!usesEnvSecret && !hasStored) {
      res.status(400).json({ error: "Primero configur\xE1 la contrase\xF1a inicial de administrador." });
      return;
    }
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!password || !await verifyAdminPassword(password)) {
      res.status(401).json({ error: "Contrase\xF1a incorrecta." });
      return;
    }
    const session = await createSessionToken();
    res.status(200).json(session);
  } catch {
    res.status(500).json({ error: "No se pudo iniciar sesi\xF3n." });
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

// server/handlers/adminLogin.ts
function POST(request) {
  return runNodeHandler(request, adminLoginHandler);
}
export {
  POST
};
