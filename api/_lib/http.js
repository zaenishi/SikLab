'use strict';
const { securityHeaders } = require('./security');

// Cek method + pasang header keamanan. Mengembalikan false jika sudah membalas 405.
function method(req, res, allowed, cache) {
  securityHeaders(res, cache);
  if (!allowed.includes(req.method)) {
    res.setHeader('Allow', allowed.join(', '));
    res.status(405).json({ ok: false, error: 'Method tidak diizinkan.' });
    return false;
  }
  return true;
}

function jsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch { return {}; }
}

// Ubah balasan Apps Script { ok:false, code } menjadi status HTTP yang bermakna.
function statusFor(data) {
  if (!data || data.ok !== false) return 200;
  if (data.retry || data.code === 'BUSY') return 503;
  switch (data.code) {
    case 'PC_BUSY': case 'PC_OFFLINE': case 'NO_PC': return 409;
    case 'RATE_LIMIT': return 429;
    case 'NOT_FOUND': return 404;
    case 'UNAUTHORIZED': return 502;
    default: return 422;
  }
}

// Kirim kesalahan dari pemanggilan Apps Script dengan pesan ramah.
function sendGasError(res, e) {
  const status = e && e.status && e.status >= 400 ? e.status : 502;
  const timeout = e && e.code === 'TIMEOUT';
  res.status(timeout ? 504 : status).json({
    ok: false,
    code: (e && e.code) || 'UPSTREAM',
    retry: !!(e && e.retryable !== false),
    error: timeout ? 'Server spreadsheet lambat merespons. Coba lagi.' : (e && e.message) || 'Layanan spreadsheet tidak dapat dihubungi.'
  });
}

module.exports = { method, jsonBody, statusFor, sendGasError };
