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
async function adminVerifyHandler(req, res) {
  if (!await ensureAdminAuthorized(req, res)) return;
  res.status(200).json({ authenticated: true });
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

// server/handlers/adminVerify.ts
function GET(request) {
  return runNodeHandler(request, adminVerifyHandler);
}
export {
  GET
};
