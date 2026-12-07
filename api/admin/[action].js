'use strict';
/**
 * Semua endpoint admin dalam SATU fungsi serverless (batas paket Hobby Vercel = 12 fungsi):
 *   POST login | logout | change-pin | reset-pc | set-pc | reset-log | setup
 *   GET  session | stats | export | health
 */
const { gas } = require('../_lib/gas');
const { method, jsonBody, statusFor, sendGasError } = require('../_lib/http');
const S = require('../_lib/security');

const PC_RE = /^PC-(0[1-9]|[1-3][0-9]|4[0-4])$/;

const relay = (res, data) => res.status(statusFor(data)).json(data);

const handlers = {
  // ---------- sesi ----------
  async login(req, res) {
    const pin = String(jsonBody(req).pin || '').trim();
    if (!/^\d{6,12}$/.test(pin)) return res.status(400).json({ ok: false, error: 'PIN harus 6–12 digit angka.' });
    const key = S.ipHash(req);
    if (S.localLimit(key)) return res.status(429).json({ ok: false, error: 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' });

    // Pembatas bersama di Apps Script berjalan paralel dengan verifikasi PIN (tidak menambah waktu tunggu).
    const limitCheck = gas({ type: 'auth_rate_limit', ipHash: key }, { timeoutMs: 6000, retries: 0 }).catch(() => null);
    const valid = await S.verifyPin(pin);
    const limit = await limitCheck;
    if (limit && limit.blocked) return res.status(429).json({ ok: false, error: 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' });
    if (!valid) return res.status(401).json({ ok: false, error: 'PIN salah.' });

    S.setSession(req, res, S.createSession());
    return res.status(200).json({ ok: true, ttl: S.SESSION_TTL });
  },
  async logout(req, res) { S.clearSession(req, res); return res.status(200).json({ ok: true }); },
  async session(req, res) {
    const s = S.readSession(req);
    if (!s) return res.status(401).json({ ok: false, code: 'NO_SESSION', error: 'Belum login.' });
    return res.status(200).json({ ok: true, role: 'admin', ttl: S.SESSION_TTL, expiresIn: Math.max(0, s.exp - Math.floor(Date.now() / 1000)) });
  },
  async 'change-pin'(req, res) {
    const pin = String(jsonBody(req).newPin || '');
    if (!/^\d{6,12}$/.test(pin)) return res.status(400).json({ ok: false, error: 'PIN baru harus 6–12 digit.' });
    const pinHash = await S.hashPin(pin);
    S.clearSession(req, res);
    return res.status(200).json({ ok: true, pinHash, notice: 'Salin pinHash ke Environment Variables Vercel sebagai ADMIN_PIN_HASH, lalu Redeploy.' });
  },

  // ---------- data ----------
  async stats(req, res) {
    const days = Math.max(0, Math.min(3650, parseInt(req.query.days, 10) || 0));
    return relay(res, await gas({ type: 'stats', days }, { timeoutMs: 20000, retries: 1 }));
  },
  async export(req, res) {
    const q = {};
    ['month', 'year', 'startDate', 'endDate'].forEach(k => { if (req.query[k]) q[k] = String(req.query[k]); });
    const data = await gas({ type: 'export', ...q }, { timeoutMs: 25000, retries: 1 });
    if (!data || data.ok === false) return relay(res, data || { ok: false, error: 'Export gagal.' });

    if (req.query.format === 'xlsx') {
      const XLSX = require('xlsx'); // dimuat hanya saat dibutuhkan
      const headers = Array.isArray(data.headers) ? data.headers : [];
      const rows = Array.isArray(data.rows) ? data.rows : [];
      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      const widths = { Tanggal: 12, Jam: 7, Nama: 26, Kelas: 12, Jurusan: 10, Tujuan: 30, PC: 18, Mulai: 10, Selesai: 10, Durasi: 10, Status: 9, Jenis: 11, Paraf: 7 };
      ws['!cols'] = headers.map(h => ({ wch: widths[h] || 12 }));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Rekap Lab');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="rekap-lab-${new Date().toISOString().slice(0, 10)}.xlsx"`);
      return res.status(200).send(buffer);
    }
    return res.status(200).json(data);
  },

  // ---------- tindakan admin ----------
  async 'reset-pc'(req, res) {
    const b = jsonBody(req);
    return relay(res, await gas({ type: 'reset_pc', closeLogs: b.closeLogs !== false, includeOffline: !!b.includeOffline }, { timeoutMs: 25000, retries: 0 }));
  },
  async 'set-pc'(req, res) {
    const b = jsonBody(req);
    if (!PC_RE.test(String(b.pcId || ''))) return res.status(400).json({ ok: false, error: 'PC tidak valid.' });
    if (!['idle', 'offline'].includes(b.status)) return res.status(400).json({ ok: false, error: 'Status harus idle atau offline.' });
    return relay(res, await gas({ type: 'set_pc', pcId: b.pcId, status: b.status, catatan: String(b.catatan || '').slice(0, 120) }, { timeoutMs: 25000, retries: 0 }));
  },
  async 'reset-log'(req, res) {
    const b = jsonBody(req);
    if (b.confirm !== 'RESET') return res.status(400).json({ ok: false, error: 'Ketik RESET untuk mengonfirmasi.' });
    return relay(res, await gas({ type: 'reset_log', backup: b.backup !== false }, { timeoutMs: 28000, retries: 0 }));
  },
  async setup(req, res) { return relay(res, await gas({ type: 'setup' }, { timeoutMs: 25000, retries: 0 })); },

  // ---------- diagnosa koneksi ----------
  async health(req, res) {
    const env = {};
    ['GAS_API_URL', 'GAS_GATEWAY_SECRET', 'SESSION_SECRET', 'ADMIN_PIN_HASH'].forEach(k => { env[k] = !!process.env[k]; });
    const t0 = Date.now();
    let gasInfo;
    try { gasInfo = await gas({ type: 'health' }, { timeoutMs: 12000, retries: 0 }); }
    catch (e) { gasInfo = { ok: false, error: e.message }; }
    return res.status(200).json({ ok: true, env, gas: gasInfo, latencyMs: Date.now() - t0 });
  }
};

const rules = {
  login: ['POST', false], logout: ['POST', false], 'change-pin': ['POST', true],
  session: ['GET', false],
  stats: ['GET', true], export: ['GET', true], health: ['GET', true],
  'reset-pc': ['POST', true], 'set-pc': ['POST', true], 'reset-log': ['POST', true], setup: ['POST', true]
};

module.exports = async (req, res) => {
  const action = String((req.query && req.query.action) || '');
  const rule = rules[action];
  if (!rule) { S.securityHeaders(res); return res.status(404).json({ ok: false, error: 'Endpoint tidak ditemukan.' }); }
  if (!method(req, res, [rule[0]])) return;
  if (rule[1] && !S.requireAdmin(req, res)) return;
  try {
    await handlers[action](req, res);
  } catch (e) {
    if (res.headersSent) return;
    if (e && (e.code === 'TIMEOUT' || e.code === 'UPSTREAM' || e.code === 'BAD_RESPONSE' || e.retryable !== undefined)) return sendGasError(res, e);
    console.error('[admin:' + action + ']', e && e.message);
    return res.status(500).json({ ok: false, error: /Environment variable|ADMIN_PIN_HASH/.test(String(e && e.message)) ? e.message : 'Terjadi kesalahan server.' });
  }
};
