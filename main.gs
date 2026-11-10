// ============================================================
// APPS SCRIPT — LOG PENGUNJUNG LAB KOMPUTER
// File: index.gs (HANYA kode ini)
// ============================================================

function getSpreadsheetId_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('SPREADSHEET_ID belum diatur di Script Properties.');
  return id;
}
const SHEET_LOG = 'Log';
const SHEET_PC = 'PC_Status';
const HEARTBEAT_TIMEOUT_MS = 180000;
const AUTH_RATE_LIMIT = 8;
const AUTH_RATE_WINDOW_SECONDS = 900;
const VISIT_RATE_LIMIT = 50;
const VISIT_RATE_WINDOW_SECONDS = 60;

function verifyGateway_(key) {
  const expected = PropertiesService.getScriptProperties().getProperty('GATEWAY_SECRET');
  return !!expected && String(key || '') === expected;
}

// ============================================================
// ROUTER — doPost
// ============================================================
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'empty post body' });
    }

    const data = JSON.parse(e.postData.contents);
    if (!verifyGateway_(data.gatewayKey)) return jsonResponse({ ok: false, error: 'unauthorized' });
    if (data.type === 'auth_rate_limit') return authRateLimit_(data.ipHash, false);
    if (data.type === 'auth_rate_reset') return authRateLimit_(data.ipHash, true);
    if (data.type === 'visit_rate_limit') return visitRateLimit_(data.ipHash);
    const ss = SpreadsheetApp.openById(getSpreadsheetId_());

    if (data.type === 'pc_heartbeat') {
      heartbeatPc(ss, data.pcId, data.sessionId);
      return jsonResponse({ ok: true });
    }

    if (data.type === 'reset_pc') {
      resetAllPc(ss);
      return jsonResponse({ ok: true });
    }

    if (data.type === 'end') {
      if (!/^S-[A-Za-z0-9-]{8,80}$/.test(String(data.sessionId || ''))) return jsonResponse({ok:false,error:'invalid session'});
      const updated = updateVisitEnd(ss, data.sessionId, data.selesai, data.pcId);
      if (updated && /^PC-(0[1-9]|[1-3][0-9]|4[0-4])$/.test(String(data.pcId || ''))) setPcStatus(ss, data.pcId, hasActiveVisitForPc_(ss, data.pcId) ? 'active' : 'idle');
      return jsonResponse({ ok: updated, updated: updated, error: updated ? undefined : 'session not found' });
    }

    return startVisit(ss, data);

  } catch (err) {
    Logger.log('doPost error: ' + String(err));
    return jsonResponse({ ok: false, error: 'internal server error' });
  }
}

// ============================================================
// ROUTER — doGet
// JANGAN jalankan manual di editor. Test via URL deployment.
// ============================================================
function doGet(e) {
  try {
    const action = (e && e.parameter) ? String(e.parameter.action || '') : '';
    if (!action) { /* public health check */ }
    else if (!verifyGateway_(e.parameter.key)) return jsonResponse({ ok: false, error: 'unauthorized' });

    if (action === 'pcStatus') return getPcStatus();
    if (action === 'stats')    return getStats();
    if (action === 'export')   return getExport();

    // Tanpa action → health check HTML (untuk cek deployment)
    if (!action) {
      const html = '<!DOCTYPE html><html><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<title>Log Lab Visitor API</title>' +
        '<style>body{font-family:system-ui,sans-serif;max-width:560px;margin:40px auto;padding:20px;background:#f5e9d4;color:#111}' +
        'h1{font-size:20px;border-bottom:3px solid #111;padding-bottom:8px}' +
        'code{background:#111;color:#f2c94c;padding:2px 6px;border-radius:3px;font-size:13px}' +
        '.ok{color:#15803d;font-weight:700}' +
        'ul{padding-left:20px;line-height:1.8}</style></head><body>' +
        '<h1>Log Lab Visitor API</h1>' +
        '<p class="ok">API aktif dan berjalan.</p>' +
        '<p>Endpoint tersedia:</p><ul>' +
        '<li><code>?action=pcStatus</code> — status PC</li>' +
        '<li><code>?action=stats</code> — statistik</li>' +
        '<li><code>?action=export</code> — export CSV</li>' +
        '</ul>' +
        '<p>Deployment berhasil. Buka HTML aplikasi untuk mulai pakai.</p>' +
        '</body></html>';
      return ContentService.createTextOutput(html).setMimeType(ContentService.MimeType.HTML);
    }

    return jsonResponse({ ok: false, error: 'unknown action', action: action });

  } catch (err) {
    Logger.log('doGet error: ' + String(err));
    return jsonResponse({ ok: false, error: 'internal server error' });
  }
}

// ============================================================
// TEST FUNCTIONS — untuk debugging di editor
// ============================================================
function testPing() {
  Logger.log('Ping OK — script berjalan tanpa error');
  Logger.log('Waktu: ' + new Date().toString());
  Logger.log('SPREADSHEET_ID configured: ' + !!PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'));
  return 'Pong';
}

function testSetup() {
  try {
    Logger.log('=== TEST SETUP ===');
    Logger.log('SPREADSHEET_ID configured: ' + !!PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'));

    if (!PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID')) {
      Logger.log('❌ SPREADSHEET_ID belum diatur di Script Properties.');
      return 'FAIL: SPREADSHEET_ID belum diatur';
    }

    const ss = SpreadsheetApp.openById(getSpreadsheetId_());
    Logger.log('✓ Spreadsheet: ' + ss.getName());

    const logSheet = ss.getSheetByName(SHEET_LOG);
    if (!logSheet) {
      Logger.log('❌ Sheet "' + SHEET_LOG + '" tidak ditemukan!');
    } else {
      Logger.log('✓ Sheet "' + SHEET_LOG + '" ada — baris: ' + logSheet.getLastRow());
    }

    const pcSheet = ss.getSheetByName(SHEET_PC);
    if (!pcSheet) {
      Logger.log('❌ Sheet "' + SHEET_PC + '" tidak ditemukan!');
    } else {
      Logger.log('✓ Sheet "' + SHEET_PC + '" ada — baris: ' + pcSheet.getLastRow());
    }

    Logger.log('=== SELESAI — kalau ada ✓ semua, tinggal deploy ===');
    return 'OK — cek Execution Log';

  } catch (err) {
    Logger.log('❌ ERROR: ' + String(err));
    return 'FAIL: ' + String(err);
  }
}

function testPcStatus() {
  try {
    const result = getPcStatus();
    Logger.log('PC Status berhasil diambil');
    Logger.log(result.getContent());
    return 'OK';
  } catch (err) {
    Logger.log('ERROR: ' + String(err));
    return 'FAIL: ' + String(err);
  }
}

function testStats() {
  try {
    const result = getStats();
    Logger.log('Stats berhasil diambil');
    Logger.log(result.getContent());
    return 'OK';
  } catch (err) {
    Logger.log('ERROR: ' + String(err));
    return 'FAIL: ' + String(err);
  }
}

// ============================================================
// START VISIT
// ============================================================
function startVisit(ss, data) {
  if (!/^PC-(0[1-9]|[1-3][0-9]|4[0-4])$/.test(String(data.pcId || ''))) return jsonResponse({ok:false,error:'invalid pc'});
  if (String(data.nama || '').trim().length < 2 || String(data.nama || '').length > 60) return jsonResponse({ok:false,error:'invalid name'});
  if (String(data.kelas || '').trim().length < 2 || String(data.kelas || '').length > 24) return jsonResponse({ok:false,error:'invalid class'});
  if (String(data.tujuan || '').trim().length < 2 || String(data.tujuan || '').length > 100) return jsonResponse({ok:false,error:'invalid purpose'});
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
  const sheet = ss.getSheetByName(SHEET_LOG);
  if (!sheet) {
    return jsonResponse({ ok: false, error: 'Sheet "' + SHEET_LOG + '" tidak ditemukan' });
  }

  const now = new Date();
  const mulai = now;
  const sessionId = data.sessionId || ('S-' + now.getTime());
  const kelas = data.kelas || '';
  const jurusan = parseJurusan(kelas);

  sheet.appendRow([
    sessionId, now, sanitizeSheetText_(data.nama || ''), sanitizeSheetText_(kelas), jurusan,
    sanitizeSheetText_(data.tujuan || ''), data.pcId || '', mulai, '', '', 'Aktif'
  ]);

  const lastRow = sheet.getLastRow();
  sheet.getRange(lastRow, 2).setNumberFormat('dd/MM/yyyy');
  sheet.getRange(lastRow, 8).setNumberFormat('HH:mm:ss');
  sheet.getRange(lastRow, 9).setNumberFormat('HH:mm:ss');

  if (data.pcId) {
    const pcSheet = ss.getSheetByName(SHEET_PC);
    if (pcSheet) { const rows = pcSheet.getDataRange().getValues(); for (let i=1;i<rows.length;i++) if (rows[i][0]===data.pcId && rows[i][2]==='active' && (Date.now() - new Date(rows[i][3] || 0).getTime()) <= HEARTBEAT_TIMEOUT_MS) { sheet.deleteRow(lastRow); return jsonResponse({ok:false,error:'pc already active'}); } }
    setPcStatus(ss, data.pcId, 'active');
  }
  return jsonResponse({ ok: true, sessionId: sessionId });
  } finally { lock.releaseLock(); }
}

// ============================================================
// END VISIT
// ============================================================
function updateVisitEnd(ss, sessionId, selesaiISO, pcId) {
  if (!sessionId) return false;

  const sheet = ss.getSheetByName(SHEET_LOG);
  if (!sheet) return false;

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;

  const range = sheet.getRange(2, 1, lastRow - 1, 11);
  const values = range.getValues();
  const selesai = new Date(); // timestamp ditentukan server, bukan browser

  for (let i = 0; i < values.length; i++) {
    if (values[i][0] === sessionId) {
      if (String(values[i][6] || '') !== String(pcId || '')) return false;
      if (String(values[i][10] || '') !== 'Aktif') return false;
      const rowNum = i + 2;
      const mulaiRaw = values[i][7];
      const mulai = mulaiRaw instanceof Date ? mulaiRaw : new Date(mulaiRaw);

      let durasiMs = 0;
      if (mulai instanceof Date && !isNaN(mulai.getTime())) {
        durasiMs = selesai.getTime() - mulai.getTime();
      }

      sheet.getRange(rowNum, 9).setValue(selesai).setNumberFormat('HH:mm:ss');
      sheet.getRange(rowNum, 10).setValue(formatDur(durasiMs));
      sheet.getRange(rowNum, 11).setValue('Selesai');
      return true;
    }
  }
  return false;
}

// ============================================================
// GET PC STATUS
// ============================================================
function getPcStatus() {
  const ss = SpreadsheetApp.openById(getSpreadsheetId_());
  const sheet = ss.getSheetByName(SHEET_PC);
  if (!sheet) {
    return jsonResponse({ ok: false, error: 'Sheet "' + SHEET_PC + '" tidak ditemukan' });
  }

  const values = sheet.getDataRange().getValues();
  const now = Date.now();
  const pcs = [];

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (!row[0]) continue;

    const lastSeen = row[3] ? new Date(row[3]).getTime() : 0;
    const age = now - lastSeen;
    let status = row[2] || 'idle';

    if (status === 'active' && age > HEARTBEAT_TIMEOUT_MS) {
      status = 'offline';
    }

    pcs.push({
      id: row[0],
      name: row[1] || row[0],
      status: status,
      lastSeen: row[3] || null
    });
  }

  return jsonResponse({ ok: true, pcs: pcs });
}

// ============================================================
// GET STATISTICS
// ============================================================
function getStats() {
  const ss = SpreadsheetApp.openById(getSpreadsheetId_());
  const sheet = ss.getSheetByName(SHEET_LOG);
  if (!sheet) {
    return jsonResponse({ ok: false, error: 'Sheet "' + SHEET_LOG + '" tidak ditemukan' });
  }

  const values = sheet.getDataRange().getValues();

  if (values.length < 2) {
    return jsonResponse({
      ok: true, total: 0, uniqueStudents: 0,
      avgPerKelas: '0.0', avgPerStudent: '0.0',
      topKelas: [], topStudents: [], topPc: [], jurusanDist: [], tujuanDist: []
    });
  }

  const rows = values.slice(1).filter(function(r) { return r[2]; });
  const total = rows.length;

  const studentSet = {};
  const kelasCount = {};
  const siswaCount = {};
  const pcCount = {};
  const jurusanCount = {};
  const tujuanCount = {};

  rows.forEach(function(r) {
    const nama = String(r[2] || '').trim();
    const kelas = String(r[3] || '').trim();
    const jurusan = String(r[4] || parseJurusan(kelas)).trim();
    const pc = String(r[6] || '').trim();
    const tujuan = String(r[5] || '').trim();

    if (nama && kelas) {
      studentSet[(nama + '|' + kelas).toLowerCase()] = true;
      const pairKey = nama + '|' + kelas;
      siswaCount[pairKey] = (siswaCount[pairKey] || 0) + 1;
    }
    if (kelas) kelasCount[kelas] = (kelasCount[kelas] || 0) + 1;
    if (pc) pcCount[pc] = (pcCount[pc] || 0) + 1;
    if (jurusan) jurusanCount[jurusan] = (jurusanCount[jurusan] || 0) + 1;
    if (tujuan) tujuanCount[tujuan] = (tujuanCount[tujuan] || 0) + 1;
  });

  const uniqueStudents = Object.keys(studentSet).length;
  const uniqueKelas = Object.keys(kelasCount).length;

  function sortTop(obj, n) {
    return Object.keys(obj)
      .map(function(k) { return [k, obj[k]]; })
      .sort(function(a, b) { return b[1] - a[1]; })
      .slice(0, n);
  }

  return jsonResponse({
    ok: true,
    total: total,
    uniqueStudents: uniqueStudents,
    avgPerKelas: uniqueKelas ? (total / uniqueKelas).toFixed(1) : '0.0',
    avgPerStudent: uniqueStudents ? (total / uniqueStudents).toFixed(1) : '0.0',
    topKelas: sortTop(kelasCount, 5).map(function(e) { return { kelas: e[0], count: e[1] }; }),
    topStudents: sortTop(siswaCount, 5).map(function(e) {
      const parts = e[0].split('|');
      return { nama: parts[0], kelas: parts[1], count: e[1] };
    }),
    topPc: sortTop(pcCount, 5).map(function(e) { return { id: e[0], count: e[1] }; }),
    jurusanDist: sortTop(jurusanCount, 6).map(function(e) {
      return { jurusan: e[0], count: e[1], pct: total ? Math.round(e[1] / total * 100) : 0 };
    }),
    tujuanDist: sortTop(tujuanCount, 6).map(function(e) {
      return { tujuan: e[0], count: e[1], pct: total ? Math.round(e[1] / total * 100) : 0 };
    })
  });
}

// ============================================================
// GET EXPORT
// ============================================================
function getExport() {
  const ss = SpreadsheetApp.openById(getSpreadsheetId_());
  const sheet = ss.getSheetByName(SHEET_LOG);
  if (!sheet) {
    return jsonResponse({ ok: false, error: 'Sheet "' + SHEET_LOG + '" tidak ditemukan' });
  }

  const values = sheet.getDataRange().getValues();
  const headers = values[0] || [];
  const rows = values.slice(1).map(function(r) {
    return r.map(function(cell) {
      if (cell instanceof Date) return cell.toISOString();
      return cell;
    });
  });

  return jsonResponse({ ok: true, headers: headers, rows: rows });
}


function sanitizeSheetText_(value) {
  const text = String(value == null ? '' : value).trim();
  return /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
}

function hasActiveVisitForPc_(ss, pcId) {
  const sheet = ss.getSheetByName(SHEET_LOG);
  if (!sheet || sheet.getLastRow() < 2) return false;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 11).getValues();
  return rows.some(function(row) { return String(row[6]) === String(pcId) && String(row[10]) === 'Aktif'; });
}

// ============================================================
// PC STATUS HELPERS
// ============================================================
function setPcStatus(ss, pcId, status) {
  if (!pcId) return;
  const sheet = ss.getSheetByName(SHEET_PC);
  if (!sheet) return;

  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === pcId) {
      sheet.getRange(i + 1, 3).setValue(status);
      sheet.getRange(i + 1, 4).setValue(new Date());
      return;
    }
  }
  sheet.appendRow([pcId, pcId, status, new Date()]);
}

function heartbeatPc(ss, pcId, sessionId) {
  if (!/^PC-(0[1-9]|[1-3][0-9]|4[0-4])$/.test(String(pcId || ''))) return;
  if (!/^S-[A-Za-z0-9-]{8,80}$/.test(String(sessionId || ''))) return;
  const log = ss.getSheetByName(SHEET_LOG);
  if (!log || log.getLastRow() < 2) return;
  const logs = log.getRange(2, 1, log.getLastRow() - 1, 11).getValues();
  const validSession = logs.some(function(row) {
    return String(row[0]) === String(sessionId) && String(row[6]) === String(pcId) && String(row[10]) === 'Aktif';
  });
  if (!validSession) return;
  const sheet = ss.getSheetByName(SHEET_PC);
  if (!sheet) return;
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === pcId) {
      sheet.getRange(i + 1, 3).setValue('active');
      sheet.getRange(i + 1, 4).setValue(new Date());
      return;
    }
  }
  sheet.appendRow([pcId, pcId, 'active', new Date()]);
}

function resetAllPc(ss) {
  const sheet = ss.getSheetByName(SHEET_PC);
  if (!sheet) return;

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const range = sheet.getRange(2, 3, lastRow - 1, 1);
  const statuses = range.getValues();
  for (let i = 0; i < statuses.length; i++) statuses[i][0] = 'idle';
  range.setValues(statuses);

  const now = new Date();
  const lastSeenRange = sheet.getRange(2, 4, lastRow - 1, 1);
  const lastSeenVals = lastSeenRange.getValues();
  for (let i = 0; i < lastSeenVals.length; i++) lastSeenVals[i][0] = now;
  lastSeenRange.setValues(lastSeenVals);
}



function visitRateLimit_(ipHash) {
  if (!/^[a-f0-9]{16,64}$/.test(String(ipHash || ''))) return jsonResponse({ok:false,error:'invalid rate key'});
  const cache = CacheService.getScriptCache();
  const key = 'visit_submit_' + ipHash;
  const lock = LockService.getScriptLock(); lock.waitLock(5000);
  try {
    const count = Number(cache.get(key) || 0) + 1;
    cache.put(key, String(count), VISIT_RATE_WINDOW_SECONDS);
    return jsonResponse({ok:true, blocked:count > VISIT_RATE_LIMIT, attempts:count});
  } finally { lock.releaseLock(); }
}

// Rate limit login admin disimpan di Script Cache agar berlaku lintas instance GAS.
function authRateLimit_(ipHash, reset) {
  if (!/^[a-f0-9]{16,64}$/.test(String(ipHash || ''))) return jsonResponse({ok:false,error:'invalid rate key'});
  const cache = CacheService.getScriptCache();
  const key = 'admin_login_' + ipHash;
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    if (reset) { cache.remove(key); return jsonResponse({ok:true}); }
    const count = Number(cache.get(key) || 0) + 1;
    cache.put(key, String(count), AUTH_RATE_WINDOW_SECONDS);
    return jsonResponse({ok:true, blocked:count > AUTH_RATE_LIMIT, attempts:count});
  } finally { lock.releaseLock(); }
}

// ============================================================
// UTILITY
// ============================================================
function parseJurusan(kelas) {
  if (!kelas) return '';
  const parts = String(kelas).trim().split(/\s+/);
  if (parts.length >= 2) {
    const j = parts[1].toUpperCase();
    if (['TKRO', 'TP', 'TEI'].indexOf(j) !== -1) return j;
  }
  return '';
}

function formatDur(ms) {
  if (!ms || ms < 0) return '00:00:00';
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return pad(h) + ':' + pad(m) + ':' + pad(sec);
}

function pad(n) {
  return String(n).padStart(2, '0');
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}