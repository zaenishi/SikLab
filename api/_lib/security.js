const crypto = require('node:crypto');
const COOKIE = 'siklab_admin';
const SESSION_TTL = 30 * 60;
function required(name) { const value = process.env[name]; if (!value) throw new Error(`Environment variable ${name} belum diatur.`); return value; }
function safeEqual(a, b) { const x = Buffer.from(String(a)); const y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); }
function verifyPin(pin) {
  const stored = required('ADMIN_PIN_HASH');
  const [scheme, salt, digest] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !digest) throw new Error('ADMIN_PIN_HASH tidak valid.');
  const actual = crypto.scryptSync(String(pin), salt, 64).toString('hex');
  return safeEqual(actual, digest);
}
function sign(value) { return crypto.createHmac('sha256', required('SESSION_SECRET')).update(value).digest('base64url'); }
function createSession() {
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp: Math.floor(Date.now()/1000) + SESSION_TTL, nonce: crypto.randomBytes(16).toString('hex') })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}
function verifySession(req) {
  const raw = (req.headers.cookie || '').split(';').map(v => v.trim()).find(v => v.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  if (!raw) return false;
  const [payload, signature] = raw.split('.');
  if (!payload || !signature || !safeEqual(signature, sign(payload))) return false;
  try { const data = JSON.parse(Buffer.from(payload, 'base64url').toString()); return data.role === 'admin' && data.exp > Date.now()/1000; } catch { return false; }
}
function setSession(res, token) { res.setHeader('Set-Cookie', `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL}`); }
function clearSession(res) { res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`); }
function requireAdmin(req, res) { if (!verifySession(req)) { res.status(401).json({ ok:false, error:'Sesi admin tidak valid atau sudah berakhir. Login kembali.' }); return false; } return true; }
function securityHeaders(res) {
  res.setHeader('X-Content-Type-Options','nosniff'); res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin'); res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'" );
}
module.exports = { required, verifyPin, createSession, setSession, clearSession, requireAdmin, securityHeaders, SESSION_TTL };
