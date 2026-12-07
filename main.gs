/**
 * ============================================================
 *  SIKLAB — main.gs  (v5.0)  Backend Google Apps Script
 * ============================================================
 *  Dipanggil HANYA oleh server Vercel (bukan browser) memakai GATEWAY_SECRET.
 *
 *  Script Properties yang dibutuhkan (Project Settings → Script Properties):
 *    GATEWAY_SECRET  : wajib. Sama persis dengan GAS_GATEWAY_SECRET di Vercel.
 *    SPREADSHEET_ID  : wajib jika script TIDAK dibuat dari menu
 *                      Extensions → Apps Script di dalam spreadsheet itu sendiri.
 *                      Jika script "terikat" ke spreadsheet, boleh dikosongkan.
 *    TIMEZONE        : opsional, default mengikuti zona waktu spreadsheet
 *                      (disarankan Asia/Jakarta).
 *
 *  Pertama kali: jalankan fungsi  setup()  dari editor Apps Script
 *  (pilih "setup" lalu klik Run). Fungsi itu membuat/memperbaiki sheet
 *  Log, PC_Status, Admin_Log tanpa menghapus data yang sudah ada.
 * ============================================================
 */

const VERSION = '5.0.0';

const SHEET_LOG   = 'Log';
const SHEET_PC    = 'PC_Status';
const SHEET_AUDIT = 'Admin_Log';

const PC_COUNT    = 44;
// PC berstatus "active" tetapi tidak ada sinyal/heartbeat selama ini dianggap kosong lagi
// (mis. siswa menutup browser tanpa mengakhiri sesi).
const PC_STALE_MS = 3 * 60 * 60 * 1000;

const PC_RE   = /^PC-(0[1-9]|[1-3][0-9]|4[0-4])$/;
const SID_RE  = /^S-[A-Za-z0-9-]{8,80}$/;
const SIG_RE  = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/;
const MAX_SIG_LEN = 45000;          // batas sel Google Sheets = 50.000 karakter

// Urutan kolom sheet "Log" (kolom A..P). Jangan ubah nama kunci.
const LOG_KEYS = ['sessionId', 'waktuMulai', 'nama', 'kelas', 'jurusan', 'tujuan', 'pcId',
  'mulaiTime', 'selesaiTime', 'durasi', 'status', 'jenisKunjungan', 'jumlahPc', 'pcIds',
  'groupSessionId', 'paraf'];

// Nama alternatif header yang masih dikenali (sheet lama tidak perlu diubah).
const HEADER_ALIASES = {
  sessionId: ['idsesi', 'session'],
  waktuMulai: ['timestamp', 'waktu', 'tanggal', 'capwaktu'],
  nama: ['name', 'namalengkap'],
  kelas: ['class'],
  jurusan: ['major'],
  tujuan: ['keperluan', 'purpose'],
  pcId: ['pc', 'nopc', 'komputer'],
  mulaiTime: ['mulai', 'jammulai'],
  selesaiTime: ['selesai', 'jamselesai'],
  durasi: ['duration', 'lama'],
  status: [],
  jenisKunjungan: ['jenis', 'mode'],
  jumlahPc: ['jmlpc'],
  pcIds: ['daftarpc', 'pclist'],
  groupSessionId: ['groupid', 'idgrup'],
  paraf: ['ttd', 'tandatangan', 'signature']
};

const PC_HEADERS = ['pcId', 'nama', 'status', 'lastSeen', 'sessionId', 'catatan'];

let _ss = null;

// ------------------------------------------------------------
//  Utilitas dasar
// ------------------------------------------------------------
function getSS_() {
  if (_ss) return _ss;
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (id) {
    _ss = SpreadsheetApp.openById(id);
    return _ss;
  }
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) { _ss = active; return _ss; }
  throw new Error('SPREADSHEET_ID belum diatur di Script Properties.');
}

function tz_() {
  const p = PropertiesService.getScriptProperties().getProperty('TIMEZONE');
  if (p) return p;
  try { return getSS_().getSpreadsheetTimeZone() || 'Asia/Jakarta'; }
  catch (e) { return 'Asia/Jakarta'; }
}

function verifyGateway_(key) {
  const expected = PropertiesService.getScriptProperties().getProperty('GATEWAY_SECRET');
  if (!expected || !key) return false;
  const a = String(expected), b = String(key);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function fail_(msg, extra) { return Object.assign({ ok: false, error: msg }, extra || {}); }

function withLock_(waitMs, fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(waitMs)) return fail_('Server sedang sibuk, coba lagi sebentar.', { retry: true, code: 'BUSY' });
  try { return fn(); }
  finally { try { lock.releaseLock(); } catch (e) { /* abaikan */ } }
}

function normHeader_(h) { return String(h == null ? '' : h).toLowerCase().replace(/[^a-z0-9]/g, ''); }
function pad2_(n) { return String(n).padStart(2, '0'); }

function formatDur_(ms) {
  if (!ms || ms < 0) return '00:00:00';
  const s = Math.floor(ms / 1000);
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map(pad2_).join(':');
}

// Teks dari pengguna: buang karakter kontrol dan cegah "formula injection" di Sheets.
function safeText_(v, max) {
  let s = String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (max && s.length > max) s = s.slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
function unsafeText_(v) { return String(v == null ? '' : v).replace(/^'/, ''); }

function parseKelas_(kelas) {
  const m = String(kelas || '').trim().toUpperCase().match(/^(XII|XI|X)\b[\s\-\/]*([A-Z]+)?/);
  return { tingkat: m ? m[1] : '', jurusan: m && m[2] ? m[2] : '' };
}

function normalizeStatus_(v) {
  const s = String(v == null ? '' : v).trim().toLowerCase();
  if (s === 'aktif' || s === 'active') return 'active';
  if (s === 'selesai' || s === 'finished' || s === 'done') return 'finished';
  return s || 'unknown';
}
function normalizePcStatus_(v) {
  const s = String(v == null ? '' : v).trim().toLowerCase();
  if (s === 'active' || s === 'aktif' || s === 'terpakai' || s === 'busy' || s === 'used') return 'active';
  if (s === 'offline' || s === 'rusak' || s === 'mati' || s === 'maintenance') return 'offline';
  return 'idle';
}

function toDate_(v) {
  if (v instanceof Date && !isNaN(v.getTime())) return v;
  if (typeof v === 'string' && v) { const d = new Date(v); if (!isNaN(d.getTime())) return d; }
  return null;
}

function rateLimit_(key, limit, windowSec) {
  const cache = CacheService.getScriptCache();
  const cur = Number(cache.get(key) || 0);
  if (cur >= limit) return { ok: true, blocked: true, count: cur };
  cache.put(key, String(cur + 1), windowSec);
  return { ok: true, blocked: false, count: cur + 1 };
}

// ------------------------------------------------------------
//  Sheet helper
// ------------------------------------------------------------
function findSheet_(ss, name) {
  const sh = ss.getSheetByName(name);
  if (sh) return sh;
  const want = name.toLowerCase().replace(/[\s_]/g, '');
  const all = ss.getSheets();
  for (let i = 0; i < all.length; i++) {
    if (all[i].getName().toLowerCase().replace(/[\s_]/g, '') === want) return all[i];
  }
  return null;
}

// Ambil sheet Log + peta kolom. Header yang belum ada DITAMBAH di kolom paling kanan,
// header yang sudah ada TIDAK pernah ditimpa. Data lama aman.
function getLogCtx_(ss) {
  let sheet = findSheet_(ss, SHEET_LOG);
  if (!sheet) sheet = ss.insertSheet(SHEET_LOG);
  const lastCol = sheet.getLastColumn();
  const headers = (sheet.getLastRow() >= 1 && lastCol >= 1) ? sheet.getRange(1, 1, 1, lastCol).getValues()[0] : [];
  const map = {};
  // Pass 1: nama kanonik persis
  headers.forEach(function (h, i) {
    const n = normHeader_(h);
    if (!n) return;
    LOG_KEYS.forEach(function (k) { if (!map[k] && n === normHeader_(k)) map[k] = i + 1; });
  });
  // Pass 2: alias
  headers.forEach(function (h, i) {
    const n = normHeader_(h);
    if (!n) return;
    const taken = Object.keys(map).some(function (k) { return map[k] === i + 1; });
    if (taken) return;
    LOG_KEYS.forEach(function (k) {
      if (!map[k] && (HEADER_ALIASES[k] || []).indexOf(n) >= 0) map[k] = i + 1;
    });
  });
  let col = headers.length;
  const added = [];
  LOG_KEYS.forEach(function (k) {
    if (map[k]) return;
    col++;
    sheet.getRange(1, col).setValue(k);
    map[k] = col;
    added.push(k);
  });
  if (added.length) Logger.log('Header ditambahkan: ' + added.join(', '));
  return { sheet: sheet, map: map, lastCol: Math.max(col, lastCol), added: added };
}

// Baca beberapa kolom sekaligus (kolom bersebelahan digabung jadi satu panggilan).
function readCols_(ctx, keys, firstRow, numRows) {
  const out = {};
  keys.forEach(function (k) { out[k] = []; });
  if (numRows <= 0) return out;
  const cols = [];
  keys.forEach(function (k) { if (ctx.map[k] && cols.indexOf(ctx.map[k]) < 0) cols.push(ctx.map[k]); });
  cols.sort(function (a, b) { return a - b; });
  const runs = [];
  cols.forEach(function (c) {
    const last = runs[runs.length - 1];
    if (last && c === last[1] + 1) last[1] = c; else runs.push([c, c]);
  });
  runs.forEach(function (run) {
    const vals = ctx.sheet.getRange(firstRow, run[0], numRows, run[1] - run[0] + 1).getValues();
    keys.forEach(function (k) {
      const c = ctx.map[k];
      if (c && c >= run[0] && c <= run[1]) out[k] = vals.map(function (r) { return r[c - run[0]]; });
    });
  });
  return out;
}

// Tulis beberapa sel di satu baris (kolom bersebelahan digabung).
function writeCells_(ctx, row, obj) {
  const items = Object.keys(obj).filter(function (k) { return ctx.map[k]; })
    .map(function (k) { return { c: ctx.map[k], v: obj[k], k: k }; })
    .sort(function (a, b) { return a.c - b.c; });
  let i = 0;
  while (i < items.length) {
    let j = i;
    while (j + 1 < items.length && items[j + 1].c === items[j].c + 1) j++;
    const slice = items.slice(i, j + 1);
    const rng = ctx.sheet.getRange(row, slice[0].c, 1, slice.length);
    slice.forEach(function (it, idx) {
      if (it.k === 'durasi') ctx.sheet.getRange(row, it.c).setNumberFormat('@');
    });
    rng.setValues([slice.map(function (it) { return it.v; })]);
    i = j + 1;
  }
}

function findSessionRow_(ctx, sessionId) {
  const last = ctx.sheet.getLastRow();
  if (last < 2) return 0;
  const rng = ctx.sheet.getRange(2, ctx.map.sessionId, last - 1, 1);
  const hit = rng.createTextFinder(String(sessionId)).matchEntireCell(true).matchCase(true).findNext();
  return hit ? hit.getRow() : 0;
}

// ------------------------------------------------------------
//  PC_Status
// ------------------------------------------------------------
function pcLabel_(i) { return 'PC-' + pad2_(i); }

function getPcSheet_(ss) {
  let sheet = findSheet_(ss, SHEET_PC);
  if (!sheet) sheet = ss.insertSheet(SHEET_PC);
  if (sheet.getLastRow() < 1) sheet.getRange(1, 1, 1, PC_HEADERS.length).setValues([PC_HEADERS]);
  else {
    // isi header kosong saja (E1, F1 untuk sheet lama yang hanya punya A..D)
    const w = Math.max(sheet.getLastColumn(), PC_HEADERS.length);
    const cur = sheet.getRange(1, 1, 1, w).getValues()[0];
    for (let i = 0; i < PC_HEADERS.length; i++) {
      if (!String(cur[i] || '').trim()) sheet.getRange(1, i + 1).setValue(PC_HEADERS[i]);
    }
  }
  return sheet;
}

function ensurePcRows_(sheet) {
  const last = sheet.getLastRow();
  const have = {};
  if (last >= 2) sheet.getRange(2, 1, last - 1, 1).getValues().forEach(function (r) { have[String(r[0]).trim()] = true; });
  const add = [];
  for (let i = 1; i <= PC_COUNT; i++) {
    const id = pcLabel_(i);
    if (!have[id]) add.push([id, id, 'idle', new Date(), '', '']);
  }
  if (add.length) sheet.getRange(Math.max(sheet.getLastRow(), 1) + 1, 1, add.length, 6).setValues(add);
  return add.length;
}

function readPcRows_(ss) {
  const sheet = getPcSheet_(ss);
  let last = sheet.getLastRow();
  if (last < PC_COUNT + 1) { ensurePcRows_(sheet); last = sheet.getLastRow(); }
  const vals = last >= 2 ? sheet.getRange(2, 1, last - 1, 6).getValues() : [];
  const rows = vals.map(function (r, i) {
    return {
      row: i + 2,
      pcId: String(r[0] || '').trim(),
      nama: String(r[1] || '').trim(),
      status: normalizePcStatus_(r[2]),
      lastSeen: toDate_(r[3]),
      sessionId: String(r[4] || '').trim(),
      catatan: String(r[5] || '')
    };
  }).filter(function (p) { return p.pcId; });
  return { sheet: sheet, rows: rows, count: last - 1 };
}

function effStatus_(p, now) {
  if (p.status === 'offline') return 'offline';
  if (p.status === 'active') {
    if (!p.lastSeen || now - p.lastSeen.getTime() > PC_STALE_MS) return 'idle';
    return 'active';
  }
  return 'idle';
}

// Tulis ulang kolom C..E (status, lastSeen, sessionId) untuk semua baris dalam satu panggilan.
function flushPcRows_(pc) {
  if (!pc.rows.length) return;
  const first = pc.rows[0].row;
  const lastRow = pc.rows[pc.rows.length - 1].row;
  const n = lastRow - first + 1;
  const cur = pc.sheet.getRange(first, 3, n, 3).getValues();
  pc.rows.forEach(function (p) { cur[p.row - first] = [p.status, p.lastSeen || '', p.sessionId]; });
  pc.sheet.getRange(first, 3, n, 3).setValues(cur);
  CacheService.getScriptCache().remove('pcs');
}

function getPcStatus_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('pcs');
  if (hit) { try { return JSON.parse(hit); } catch (e) { /* lanjut baca ulang */ } }
  const ss = getSS_();
  const pc = readPcRows_(ss);
  const now = Date.now();
  const f = tz_();
  const summary = { active: 0, idle: 0, offline: 0 };
  const pcs = pc.rows.map(function (p) {
    const st = effStatus_(p, now);
    summary[st]++;
    return {
      pcId: p.pcId, id: p.pcId, nama: p.nama || p.pcId, name: p.nama || p.pcId,
      status: st,
      lastSeen: p.lastSeen ? Utilities.formatDate(p.lastSeen, f, 'yyyy-MM-dd HH:mm:ss') : '',
      catatan: p.catatan
    };
  });
  const res = { ok: true, pcs: pcs, summary: summary, serverTime: now };
  try { cache.put('pcs', JSON.stringify(res), 5); } catch (e) { /* abaikan */ }
  return res;
}

// ------------------------------------------------------------
//  Router
// ------------------------------------------------------------
function doGet(e) {
  const p = (e && e.parameter) || {};
  const out = { ok: true, app: 'SikLab', version: VERSION, time: Date.now() };
  if (p.key) out.authorized = verifyGateway_(p.key);
  return jsonOut_(out);
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) return jsonOut_(fail_('Body kosong.'));
    let data;
    try { data = JSON.parse(e.postData.contents); }
    catch (err) { return jsonOut_(fail_('JSON tidak valid.')); }
    if (!verifyGateway_(data.gatewayKey)) return jsonOut_(fail_('Gateway key tidak valid.', { code: 'UNAUTHORIZED' }));
    return jsonOut_(route_(data));
  } catch (err) {
    Logger.log('doPost fatal: ' + (err && err.stack ? err.stack : err));
    return jsonOut_(fail_('Kesalahan server: ' + (err && err.message ? err.message : err), { retry: true }));
  }
}

function route_(data) {
  switch (data.type) {
    case 'pcStatus':          return getPcStatus_();
    case 'stats':             return getStats_(data);
    case 'export':            return getExport_(data);
    case 'start':             return startVisit_(data);
    case 'end':               return endVisit_(data);
    case 'pc_heartbeat':      return heartbeat_(data);
    case 'auth_rate_limit':   return data.ipHash ? rateLimit_('auth:' + data.ipHash, 8, 900) : fail_('ipHash wajib.');
    case 'reset_pc':          return resetPc_(data);
    case 'set_pc':            return setPc_(data);
    case 'reset_log':         return resetLog_(data);
    case 'setup':             return setupSheets_();
    case 'health':            return health_();
    default:                  return fail_('Tipe request tidak dikenal: ' + data.type);
  }
}

// ------------------------------------------------------------
//  Mulai kunjungan
// ------------------------------------------------------------
function startVisit_(data) {
  return withLock_(25000, function () {
    const ss = getSS_();
    const ctx = getLogCtx_(ss);
    const sessionId = String(data.sessionId || '');
    if (!SID_RE.test(sessionId)) return fail_('ID sesi tidak valid.');

    // Idempoten: request yang sama (mis. diulang karena sinyal jelek) tidak membuat baris ganda.
    const existing = findSessionRow_(ctx, sessionId);
    if (existing) {
      const got = readCols_(ctx, ['pcIds', 'pcId'], existing, 1);
      const list = String(got.pcIds[0] || got.pcId[0] || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      return { ok: true, sessionId: sessionId, pcIds: list, duplicate: true };
    }

    if (data.ipHash) {
      const lim = rateLimit_('visit:' + data.ipHash, 120, 600);
      if (lim.blocked) return fail_('Terlalu banyak pengiriman dari jaringan ini. Coba lagi sebentar.', { code: 'RATE_LIMIT' });
    }

    const now = new Date();
    const nowMs = now.getTime();
    const nama = safeText_(data.nama, 60);
    const kelas = safeText_(data.kelas, 24);
    const tujuan = safeText_(data.tujuan, 100);
    if (nama.length < 2) return fail_('Nama tidak valid.');
    const jur = parseKelas_(kelas).jurusan;
    let paraf = String(data.paraf || '');
    let warn = '';
    if (paraf && (paraf.length > MAX_SIG_LEN || !SIG_RE.test(paraf))) { paraf = ''; warn = 'paraf_dropped'; }

    const pc = readPcRows_(ss);
    let chosen = [];
    const mode = data.mode === 'representative' ? 'representative' : 'individual';

    if (mode === 'representative') {
      const n = Number(data.jumlahPc);
      if (!Number.isInteger(n) || n < 1 || n > PC_COUNT) return fail_('Jumlah PC tidak valid.');
      pc.rows.forEach(function (p) {
        if (chosen.length < n && effStatus_(p, nowMs) === 'idle') chosen.push(p);
      });
      if (chosen.length < n) {
        return fail_('PC kosong tidak cukup (tersedia ' + chosen.length + ' dari ' + n + ' yang diminta).',
          { code: 'NO_PC', available: chosen.length });
      }
    } else {
      const id = String(data.pcId || '');
      if (!PC_RE.test(id)) return fail_('PC tidak valid.');
      const p = pc.rows.filter(function (x) { return x.pcId === id; })[0];
      if (!p) return fail_('PC tidak ditemukan di sheet PC_Status.', { code: 'NO_PC' });
      const st = effStatus_(p, nowMs);
      if (st === 'active') return fail_(id + ' baru saja dipakai orang lain. Pilih PC lain.', { code: 'PC_BUSY' });
      if (st === 'offline') return fail_(id + ' sedang offline/tidak tersedia.', { code: 'PC_OFFLINE' });
      chosen = [p];
    }

    const ids = chosen.map(function (p) { return p.pcId; });
    const row = new Array(ctx.lastCol).fill('');
    const put = function (k, v) { if (ctx.map[k]) row[ctx.map[k] - 1] = v; };
    put('sessionId', sessionId);
    put('waktuMulai', now);
    put('nama', nama);
    put('kelas', kelas);
    put('jurusan', jur);
    put('tujuan', tujuan);
    put('pcId', mode === 'individual' ? ids[0] : '');
    put('mulaiTime', now);
    put('status', 'Aktif');
    put('jenisKunjungan', mode);
    put('jumlahPc', ids.length);
    put('pcIds', ids.join(','));
    put('groupSessionId', sessionId);
    put('paraf', paraf);
    ctx.sheet.appendRow(row);

    chosen.forEach(function (p) { p.status = 'active'; p.lastSeen = now; p.sessionId = sessionId; });
    flushPcRows_(pc);

    const res = { ok: true, sessionId: sessionId, pcIds: ids };
    if (warn) res.warn = warn;
    return res;
  });
}

// ------------------------------------------------------------
//  Akhiri kunjungan
// ------------------------------------------------------------
function releasePcsForSession_(ss, sessionId, pcList, now) {
  const pc = readPcRows_(ss);
  let changed = false;
  pc.rows.forEach(function (p) {
    const mine = (p.sessionId && p.sessionId === sessionId) || (!p.sessionId && pcList.indexOf(p.pcId) >= 0);
    if (mine && p.status === 'active') {
      p.status = 'idle'; p.lastSeen = now; p.sessionId = ''; changed = true;
    }
  });
  if (changed) flushPcRows_(pc);
  return changed;
}

function endVisit_(data) {
  return withLock_(25000, function () {
    const ss = getSS_();
    const ctx = getLogCtx_(ss);
    const sessionId = String(data.sessionId || '');
    if (!SID_RE.test(sessionId)) return fail_('ID sesi tidak valid.');
    const row = findSessionRow_(ctx, sessionId);
    if (!row) return fail_('Sesi tidak ditemukan.', { code: 'NOT_FOUND', notFound: true });

    const cur = readCols_(ctx, ['mulaiTime', 'status', 'pcIds', 'pcId'], row, 1);
    const pcList = String(cur.pcIds[0] || cur.pcId[0] || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    const now = new Date();

    if (normalizeStatus_(cur.status[0]) === 'finished') {
      releasePcsForSession_(ss, sessionId, pcList, now);
      return { ok: true, updated: false, already: true };
    }

    const mulai = toDate_(cur.mulaiTime[0]);
    let selesai = data.selesai ? new Date(data.selesai) : now;
    // Waktu dari perangkat hanya dipercaya jika masuk akal (setelah mulai, tidak di masa depan).
    if (isNaN(selesai.getTime()) || selesai.getTime() > now.getTime() + 60000 ||
        (mulai && selesai.getTime() < mulai.getTime())) selesai = now;

    writeCells_(ctx, row, {
      selesaiTime: selesai,
      durasi: mulai ? formatDur_(selesai.getTime() - mulai.getTime()) : '',
      status: 'Selesai'
    });
    releasePcsForSession_(ss, sessionId, pcList, now);
    return { ok: true, updated: true };
  });
}

// ------------------------------------------------------------
//  Heartbeat (satu request untuk semua PC milik satu sesi)
// ------------------------------------------------------------
function heartbeat_(data) {
  const sessionId = String(data.sessionId || '');
  if (!SID_RE.test(sessionId)) return fail_('ID sesi tidak valid.');
  return withLock_(4000, function () {
    const ss = getSS_();
    const pc = readPcRows_(ss);
    const now = new Date();
    let alive = false, changed = false;
    pc.rows.forEach(function (p) {
      if (p.sessionId === sessionId && p.status === 'active') { p.lastSeen = now; alive = true; changed = true; }
    });
    if (changed) flushPcRows_(pc);
    return { ok: true, alive: alive };
  });
}

// ------------------------------------------------------------
//  Admin: reset / set PC / reset Log
// ------------------------------------------------------------
function audit_(ss, aksi, detail) {
  try {
    let sh = findSheet_(ss, SHEET_AUDIT);
    if (!sh) { sh = ss.insertSheet(SHEET_AUDIT); sh.getRange(1, 1, 1, 3).setValues([['waktu', 'aksi', 'detail']]); }
    sh.appendRow([new Date(), aksi, String(detail || '').slice(0, 500)]);
  } catch (e) { Logger.log('audit gagal: ' + e); }
}

// Tutup semua baris Log berstatus Aktif (atau hanya satu sessionId).
function closeActiveLogs_(ctx, onlySessionId) {
  const last = ctx.sheet.getLastRow();
  if (last < 2) return 0;
  const n = last - 1;
  const cols = readCols_(ctx, ['sessionId', 'status', 'mulaiTime'], 2, n);
  const now = new Date();
  let closed = 0;
  for (let i = 0; i < n; i++) {
    if (normalizeStatus_(cols.status[i]) !== 'active') continue;
    if (onlySessionId && String(cols.sessionId[i]) !== onlySessionId) continue;
    const mulai = toDate_(cols.mulaiTime[i]);
    writeCells_(ctx, i + 2, { selesaiTime: now, durasi: mulai ? formatDur_(now.getTime() - mulai.getTime()) : '', status: 'Selesai' });
    closed++;
  }
  return closed;
}

function resetPc_(data) {
  return withLock_(25000, function () {
    const ss = getSS_();
    const pc = readPcRows_(ss);
    const now = new Date();
    let n = 0;
    pc.rows.forEach(function (p) {
      if (p.status === 'offline' && !data.includeOffline) return;
      if (p.status !== 'idle' || p.sessionId) n++;
      p.status = 'idle'; p.lastSeen = now; p.sessionId = '';
    });
    flushPcRows_(pc);
    let closed = 0;
    if (data.closeLogs !== false) closed = closeActiveLogs_(getLogCtx_(ss), '');
    audit_(ss, 'reset_pc', 'PC dikosongkan: ' + n + ', sesi Log ditutup: ' + closed);
    return { ok: true, resetPcs: n, closedSessions: closed };
  });
}

function setPc_(data) {
  const id = String(data.pcId || '');
  if (!PC_RE.test(id)) return fail_('PC tidak valid.');
  const st = String(data.status || '');
  if (st !== 'idle' && st !== 'offline') return fail_('Status harus idle atau offline.');
  return withLock_(25000, function () {
    const ss = getSS_();
    const pc = readPcRows_(ss);
    const p = pc.rows.filter(function (x) { return x.pcId === id; })[0];
    if (!p) return fail_('PC tidak ditemukan.');
    const oldSid = p.sessionId;
    p.status = st; p.lastSeen = new Date(); p.sessionId = '';
    if (data.catatan != null) pc.sheet.getRange(p.row, 6).setValue(safeText_(data.catatan, 120));
    flushPcRows_(pc);
    let closed = 0;
    if (oldSid) {
      const ctx = getLogCtx_(ss);
      const row = findSessionRow_(ctx, oldSid);
      if (row) {
        const jenis = readCols_(ctx, ['jenisKunjungan'], row, 1).jenisKunjungan[0];
        if (String(jenis) !== 'representative') closed = closeActiveLogs_(ctx, oldSid);
      }
    }
    audit_(ss, 'set_pc', id + ' → ' + st + (closed ? ' (sesi Log ditutup)' : ''));
    return { ok: true, pcId: id, status: st, closedSessions: closed };
  });
}

function resetLog_(data) {
  return withLock_(30000, function () {
    const ss = getSS_();
    const ctx = getLogCtx_(ss);
    const last = ctx.sheet.getLastRow();
    const rows = Math.max(0, last - 1);
    let backupName = '';
    if (data.backup !== false && rows > 0) {
      backupName = 'Backup_Log_' + Utilities.formatDate(new Date(), tz_(), 'yyyyMMdd_HHmmss');
      const copy = ctx.sheet.copyTo(ss);
      copy.setName(backupName);
    }
    if (rows > 0) {
      ctx.sheet.getRange(2, 1, rows, Math.max(ctx.lastCol, 1)).clearContent();
      if (rows > 1000) { try { ctx.sheet.deleteRows(3, rows - 1); } catch (e) { /* abaikan */ } }
    }
    const pc = readPcRows_(ss);
    const now = new Date();
    pc.rows.forEach(function (p) { if (p.status !== 'offline') { p.status = 'idle'; p.lastSeen = now; p.sessionId = ''; } });
    flushPcRows_(pc);
    audit_(ss, 'reset_log', 'Baris dihapus: ' + rows + (backupName ? ', backup: ' + backupName : ', tanpa backup'));
    return { ok: true, deletedRows: rows, backup: backupName };
  });
}

// ------------------------------------------------------------
//  Statistik
// ------------------------------------------------------------
function topN_(counter, n) {
  return Object.keys(counter).map(function (k) { return { key: k, count: counter[k] }; })
    .sort(function (a, b) { return b.count - a.count || (a.key < b.key ? -1 : 1); }).slice(0, n);
}

function getStats_(params) {
  const ss = getSS_();
  const ctx = getLogCtx_(ss);
  const last = ctx.sheet.getLastRow();
  const n = Math.max(0, last - 1);
  const c = readCols_(ctx, ['waktuMulai', 'nama', 'kelas', 'jurusan', 'tujuan', 'pcId', 'pcIds', 'mulaiTime', 'selesaiTime', 'status', 'jumlahPc'], 2, n);
  const f = tz_();
  const days = Math.max(0, Math.min(3650, Number(params.days) || 0));
  const now = Date.now();
  const fromMs = days ? now - days * 86400000 : 0;
  const today = Utilities.formatDate(new Date(now), f, 'yyyy-MM-dd');

  const r = { total: 0, active: 0, finished: 0, today: 0, last7: 0, last30: 0 };
  const students = {}, kelasC = {}, jurC = {}, tujC = {}, pcC = {}, studentKelas = {};
  const perDay = {}, perHour = [];
  for (let h = 0; h < 24; h++) perHour.push(0);
  let durSum = 0, durN = 0, pcVisits = 0;

  for (let i = 0; i < n; i++) {
    const nama = unsafeText_(c.nama[i]).trim();
    if (!nama) continue;
    const d = toDate_(c.waktuMulai[i]) || toDate_(c.mulaiTime[i]);
    if (!d) continue;
    const t = d.getTime();
    if (fromMs && t < fromMs) continue;
    r.total++;
    const st = normalizeStatus_(c.status[i]);
    if (st === 'active') r.active++; else if (st === 'finished') r.finished++;
    const dayKey = Utilities.formatDate(d, f, 'yyyy-MM-dd');
    if (dayKey === today) r.today++;
    if (now - t <= 7 * 86400000) r.last7++;
    if (now - t <= 30 * 86400000) r.last30++;
    perDay[dayKey] = (perDay[dayKey] || 0) + 1;
    perHour[Number(Utilities.formatDate(d, f, 'H'))]++;

    const kelas = unsafeText_(c.kelas[i]).trim();
    const key = nama.toLowerCase() + '|' + kelas.toLowerCase();
    students[key] = (students[key] || 0) + 1;
    studentKelas[key] = { nama: nama, kelas: kelas };
    if (kelas) kelasC[kelas] = (kelasC[kelas] || 0) + 1;
    const jur = unsafeText_(c.jurusan[i]).trim() || parseKelas_(kelas).jurusan || 'Lainnya';
    jurC[jur] = (jurC[jur] || 0) + 1;
    let tuj = unsafeText_(c.tujuan[i]).trim() || '-';
    if (/^lainnya/i.test(tuj)) tuj = 'Lainnya';
    tujC[tuj] = (tujC[tuj] || 0) + 1;

    const ids = String(c.pcIds[i] || c.pcId[i] || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    ids.forEach(function (id) { pcC[id] = (pcC[id] || 0) + 1; pcVisits++; });

    const m = toDate_(c.mulaiTime[i]), e = toDate_(c.selesaiTime[i]);
    if (m && e && e.getTime() >= m.getTime() && e.getTime() - m.getTime() < 24 * 3600000) { durSum += e.getTime() - m.getTime(); durN++; }
  }

  const pctList = function (counter, field, nTop) {
    return topN_(counter, nTop).map(function (x) {
      const o = { count: x.count, pct: r.total ? Math.round(x.count * 1000 / r.total) / 10 : 0 };
      o[field] = x.key; return o;
    });
  };
  const series = [];
  for (let k = 13; k >= 0; k--) {
    const dk = Utilities.formatDate(new Date(now - k * 86400000), f, 'yyyy-MM-dd');
    series.push({ date: dk, count: perDay[dk] || 0 });
  }
  const kelasCount = Object.keys(kelasC).length;
  const pcNow = getPcStatus_();

  return {
    ok: true,
    period: days || 'all',
    total: r.total, active: r.active, finished: r.finished,
    today: r.today, last7: r.last7, last30: r.last30,
    uniqueStudents: Object.keys(students).length,
    avgPerKelas: kelasCount ? Math.round(r.total * 10 / kelasCount) / 10 : 0,
    avgDurasiMenit: durN ? Math.round(durSum / durN / 60000) : 0,
    topKelas: topN_(kelasC, 5).map(function (x) { return { kelas: x.key, count: x.count }; }),
    topStudents: topN_(students, 5).map(function (x) { return { nama: studentKelas[x.key].nama, kelas: studentKelas[x.key].kelas, count: x.count }; }),
    jurusanDist: pctList(jurC, 'jurusan', 8),
    tujuanDist: pctList(tujC, 'tujuan', 8),
    perDay: series,
    perHour: perHour,
    pcUsage: topN_(pcC, 5).map(function (x) { return { pcId: x.key, count: x.count }; }),
    pcVisits: pcVisits,
    pcSummary: pcNow.summary
  };
}

// ------------------------------------------------------------
//  Export / Rekap  (tanda tangan di-deduplikasi agar respons kecil)
// ------------------------------------------------------------
function getExport_(params) {
  const ss = getSS_();
  const ctx = getLogCtx_(ss);
  const last = ctx.sheet.getLastRow();
  const n = Math.max(0, last - 1);
  const f = tz_();
  const headers = ['Tanggal', 'Jam', 'Nama', 'Kelas', 'Jurusan', 'Tujuan', 'PC', 'Mulai', 'Selesai', 'Durasi', 'Status', 'Jenis', 'Paraf'];
  if (n === 0) return { ok: true, headers: headers, rows: [], sigIdx: [], sigs: [], total: 0 };

  const c = readCols_(ctx, ['waktuMulai', 'nama', 'kelas', 'jurusan', 'tujuan', 'pcId', 'pcIds', 'mulaiTime', 'selesaiTime', 'durasi', 'status', 'jenisKunjungan', 'jumlahPc'], 2, n);
  const start = /^\d{4}-\d{2}-\d{2}$/.test(String(params.startDate || '')) ? params.startDate : '';
  const end = /^\d{4}-\d{2}-\d{2}$/.test(String(params.endDate || '')) ? params.endDate : '';
  const month = /^\d{1,2}$/.test(String(params.month || '')) ? pad2_(Number(params.month)) : '';
  const year = /^\d{4}$/.test(String(params.year || '')) ? String(params.year) : '';

  const picked = [];
  for (let i = 0; i < n; i++) {
    const nama = unsafeText_(c.nama[i]).trim();
    if (!nama) continue;
    const d = toDate_(c.waktuMulai[i]) || toDate_(c.mulaiTime[i]);
    if (!d) continue;
    const day = Utilities.formatDate(d, f, 'yyyy-MM-dd');
    if (start && end) { if (day < start || day > end) continue; }
    else if (year || month) {
      if (year && day.slice(0, 4) !== year) continue;
      if (month && day.slice(5, 7) !== month) continue;
    }
    picked.push({ i: i, d: d, day: day });
  }
  picked.sort(function (a, b) { return a.d.getTime() - b.d.getTime(); });
  const LIMIT = 6000;
  const truncated = picked.length > LIMIT;
  const use = truncated ? picked.slice(picked.length - LIMIT) : picked;

  // Baca kolom paraf hanya dari rentang baris yang terpakai.
  let parafCol = [], parafBase = 0;
  if (use.length && ctx.map.paraf) {
    let lo = Infinity, hi = -Infinity;
    use.forEach(function (p) { if (p.i < lo) lo = p.i; if (p.i > hi) hi = p.i; });
    parafBase = lo;
    parafCol = ctx.sheet.getRange(2 + lo, ctx.map.paraf, hi - lo + 1, 1).getValues();
  }
  const sigs = [], sigIndex = {}, sigIdx = [];
  const durFmt = function (v) {
    if (v instanceof Date) return Utilities.formatDate(v, f, 'HH:mm:ss');
    return String(v == null ? '' : v);
  };
  const rows = use.map(function (p) {
    const i = p.i;
    const m = toDate_(c.mulaiTime[i]), e = toDate_(c.selesaiTime[i]);
    const pcs = String(c.pcIds[i] || c.pcId[i] || '');
    const jenis = String(c.jenisKunjungan[i] || '');
    const sv = parafCol.length ? String(parafCol[i - parafBase][0] || '') : '';
    let si = -1;
    if (sv && SIG_RE.test(sv)) {
      if (sigIndex[sv] === undefined) { sigIndex[sv] = sigs.length; sigs.push(sv); }
      si = sigIndex[sv];
    }
    sigIdx.push(si);
    const st = normalizeStatus_(c.status[i]);
    return [
      p.day,
      Utilities.formatDate(p.d, f, 'HH:mm'),
      unsafeText_(c.nama[i]),
      unsafeText_(c.kelas[i]),
      unsafeText_(c.jurusan[i]) || parseKelas_(c.kelas[i]).jurusan,
      unsafeText_(c.tujuan[i]),
      jenis === 'representative' ? (String(c.jumlahPc[i] || '') + ' PC: ' + pcs) : pcs,
      m ? Utilities.formatDate(m, f, 'HH:mm:ss') : '',
      e ? Utilities.formatDate(e, f, 'HH:mm:ss') : '',
      durFmt(c.durasi[i]),
      st === 'active' ? 'Aktif' : (st === 'finished' ? 'Selesai' : String(c.status[i] || '')),
      jenis === 'representative' ? 'Perwakilan' : 'Individu',
      si >= 0 ? 'Ada' : ''
    ];
  });
  return { ok: true, headers: headers, rows: rows, sigIdx: sigIdx, sigs: sigs, total: picked.length, truncated: truncated };
}

// ------------------------------------------------------------
//  Setup, diagnosa, kesehatan
// ------------------------------------------------------------
function diagnose_() {
  const ss = getSS_();
  const ctx = getLogCtx_(ss);
  const pc = readPcRows_(ss);
  const sheets = ss.getSheets().map(function (s) { return { name: s.getName(), rows: s.getLastRow(), cols: s.getLastColumn() }; });
  return {
    version: VERSION,
    spreadsheet: ss.getName(),
    timezone: tz_(),
    sheets: sheets,
    logRows: Math.max(0, ctx.sheet.getLastRow() - 1),
    logColumns: ctx.map,
    pcRows: pc.rows.length
  };
}

function setupSheets_() {
  const ss = getSS_();
  const ctx = getLogCtx_(ss);
  const pcSheet = getPcSheet_(ss);
  const addedPc = ensurePcRows_(pcSheet);
  let audit = findSheet_(ss, SHEET_AUDIT);
  let createdAudit = false;
  if (!audit) {
    audit = ss.insertSheet(SHEET_AUDIT);
    audit.getRange(1, 1, 1, 3).setValues([['waktu', 'aksi', 'detail']]);
    createdAudit = true;
  }
  try {
    ctx.sheet.setFrozenRows(1);
    pcSheet.setFrozenRows(1);
    ctx.sheet.getRange(1, 1, 1, ctx.lastCol).setFontWeight('bold');
    pcSheet.getRange('A1:F1').setFontWeight('bold');
    audit.getRange('A1:C1').setFontWeight('bold');
    if (ctx.map.paraf) ctx.sheet.setColumnWidth(ctx.map.paraf, 90);
  } catch (e) { Logger.log('format: ' + e); }
  CacheService.getScriptCache().remove('pcs');
  const info = diagnose_();
  info.ok = true;
  info.report = {
    headerDitambahkan: ctx.added,
    barisPcDitambahkan: addedPc,
    sheetAdminLogDibuat: createdAudit
  };
  return info;
}

function health_() {
  const ss = getSS_();
  return { ok: true, version: VERSION, spreadsheet: ss.getName(), timezone: tz_(), time: Date.now() };
}

// ------------------------------------------------------------
//  Fungsi yang dijalankan manual dari editor / menu spreadsheet
// ------------------------------------------------------------
function setup() {
  const res = setupSheets_();
  Logger.log(JSON.stringify(res, null, 2));
  return res;
}

function testConnection() {
  const out = {
    gatewaySecretSet: !!PropertiesService.getScriptProperties().getProperty('GATEWAY_SECRET'),
    spreadsheetIdSet: !!PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'),
    health: health_()
  };
  Logger.log(JSON.stringify(out, null, 2));
  return out;
}

function onOpen() {
  try {
    SpreadsheetApp.getUi().createMenu('SikLab')
      .addItem('Perbaiki / buat struktur sheet', 'setup')
      .addItem('Kosongkan semua status PC', 'menuResetPc_')
      .addToUi();
  } catch (e) { /* script tidak terikat ke spreadsheet */ }
}
function menuResetPc_() { resetPc_({ closeLogs: true }); }
