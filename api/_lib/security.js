'use strict';
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);

const COOKIE = 'siklab_admin';
const SESSION_TTL = 30 * 60; // detik

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Environment variable ${name} belum diatur di Vercel.`);
  return value;
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function getIp(req) {
  const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return xff || String(req.headers['x-real-ip'] || '') || 'unknown';
}
function ipHash(req) {
  return crypto.createHash('sha256').update(getIp(req)).digest('hex').slice(0, 32);
}

// ---------- PIN ----------
async function verifyPin(pin) {
  const stored = required('ADMIN_PIN_HASH');
  const [scheme, salt, digest] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !digest) throw new Error('Format ADMIN_PIN_HASH tidak valid (harus scrypt$SALT$HASH).');
  const actual = (await scrypt(String(pin), salt, 64)).toString('hex');
  return safeEqual(actual, digest);
}
async function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = (await scrypt(String(pin), salt, 64)).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

// ---------- Sesi admin (cookie bertanda tangan HMAC) ----------
function sign(value) {
  return crypto.createHmac('sha256', required('SESSION_SECRET')).update(value).digest('base64url');
}
function createSession() {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL;
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp, nonce: crypto.randomBytes(12).toString('hex') })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}
function readSession(req) {
  const raw = String(req.headers.cookie || '').split(';').map(v => v.trim())
    .find(v => v.startsWith(COOKIE + '='));
  if (!raw) return null;
  const token = raw.slice(COOKIE.length + 1);
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  try {
    if (!safeEqual(signature, sign(payload))) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (data.role !== 'admin' || !(data.exp > Date.now() / 1000)) return null;
    return data;
  } catch { return null; }
}
function cookieFlags(req) {
  const host = String(req.headers.host || '');
  const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(host);
  return `HttpOnly; SameSite=Strict; Path=/;${local ? '' : ' Secure;'}`;
}
function setSession(req, res, token) {
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; ${cookieFlags(req)} Max-Age=${SESSION_TTL}`);
}
function clearSession(req, res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; ${cookieFlags(req)} Max-Age=0`);
}
function requireAdmin(req, res) {
  const s = readSession(req);
  if (!s) {
    res.status(401).json({ ok: false, code: 'NO_SESSION', error: 'Sesi admin tidak valid atau sudah berakhir. Login kembali.' });
    return null;
  }
  return s;
}

// ---------- Pembatas percobaan login (per-instance, pelengkap pembatas di Apps Script) ----------
const attempts = new Map();
function localLimit(key, limit = 12, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const cur = attempts.get(key);
  if (!cur || now - cur.t > windowMs) { attempts.set(key, { t: now, n: 1 }); return false; }
  cur.n++;
  if (attempts.size > 500) for (const [k, v] of attempts) if (now - v.t > windowMs) attempts.delete(k);
  return cur.n > limit;
}

function securityHeaders(res, cache) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cache-Control', cache || 'no-store');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
}

module.exports = {
  required, safeEqual, getIp, ipHash, verifyPin, hashPin,
  createSession, readSession, setSession, clearSession, requireAdmin,
  localLimit, securityHeaders, SESSION_TTL
};
