'use strict';
/**
 * Tiruan layanan Apps Script (SpreadsheetApp, CacheService, LockService, dst.) di memori,
 * dipakai untuk menguji main.gs tanpa Google dan untuk mode demo lokal.
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');

// ---------- tiruan layanan Apps Script ----------
class Range {
  constructor(sheet, r, c, nr, nc) { Object.assign(this, { sheet, r, c, nr, nc }); }
  getRow() { return this.r; }
  getValues() {
    const out = [];
    for (let i = 0; i < this.nr; i++) {
      const row = [];
      for (let j = 0; j < this.nc; j++) row.push(this.sheet.get(this.r + i, this.c + j));
      out.push(row);
    }
    return out;
  }
  setValues(v) {
    assert.strictEqual(v.length, this.nr, 'setValues: jumlah baris tidak cocok');
    v.forEach((row, i) => { assert.strictEqual(row.length, this.nc, 'setValues: jumlah kolom tidak cocok'); row.forEach((x, j) => this.sheet.set(this.r + i, this.c + j, x)); });
    return this;
  }
  setValue(x) { for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) this.sheet.set(this.r + i, this.c + j, x); return this; }
  clearContent() { for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) this.sheet.set(this.r + i, this.c + j, ''); return this; }
  setNumberFormat() { return this; }
  setFontWeight() { return this; }
  offset(dr, dc, nr, nc) { return new Range(this.sheet, this.r + dr, this.c + dc, nr || this.nr, nc || this.nc); }
  createTextFinder(text) {
    const self = this; let entire = false, matchCase = false;
    const tf = {
      matchEntireCell(b) { entire = b; return tf; },
      matchCase(b) { matchCase = b; return tf; },
      findNext() {
        for (let i = 0; i < self.nr; i++) for (let j = 0; j < self.nc; j++) {
          let v = String(self.sheet.get(self.r + i, self.c + j));
          let t = String(text);
          if (!matchCase) { v = v.toLowerCase(); t = t.toLowerCase(); }
          if (entire ? v === t : v.includes(t)) return new Range(self.sheet, self.r + i, self.c + j, 1, 1);
        }
        return null;
      }
    };
    return tf;
  }
}
class Sheet {
  constructor(ss, name) { this.ss = ss; this.name = name; this.cells = new Map(); this.maxR = 0; this.maxC = 0; this.calls = 0; }
  key(r, c) { return r + ':' + c; }
  get(r, c) { const v = this.cells.get(this.key(r, c)); return v === undefined ? '' : v; }
  set(r, c, v) {
    if (typeof v === 'string' && v.length > 50000) throw new Error('Your input contains more than the maximum of 50000 characters in a single cell.');
    this.calls++;
    if (v === '' ) { this.cells.delete(this.key(r, c)); } else { this.cells.set(this.key(r, c), v); if (r > this.maxR) this.maxR = r; if (c > this.maxC) this.maxC = c; }
  }
  getName() { return this.name; }
  setName(n) { this.name = n; return this; }
  getLastRow() { let m = 0; for (const k of this.cells.keys()) m = Math.max(m, +k.split(':')[0]); return m; }
  getLastColumn() { let m = 0; for (const k of this.cells.keys()) m = Math.max(m, +k.split(':')[1]); return m; }
  getRange(r, c, nr, nc) {
    if (typeof r === 'string') { // 'A1:F1'
      const m = r.match(/^([A-Z])(\d+):([A-Z])(\d+)$/); const c1 = m[1].charCodeAt(0) - 64, c2 = m[3].charCodeAt(0) - 64;
      return new Range(this, +m[2], c1, +m[4] - +m[2] + 1, c2 - c1 + 1);
    }
    assert(r >= 1 && c >= 1, 'getRange indeks < 1');
    nr = nr === undefined ? 1 : nr; nc = nc === undefined ? 1 : nc;
    assert(nr >= 1 && nc >= 1, 'getRange ukuran < 1 (r=' + r + ',c=' + c + ',nr=' + nr + ',nc=' + nc + ')');
    return new Range(this, r, c, nr, nc);
  }
  appendRow(arr) { const r = this.getLastRow() + 1; arr.forEach((v, i) => this.set(r, i + 1, v)); }
  setFrozenRows() {} setColumnWidth() {}
  deleteRows(start, n) { for (const k of [...this.cells.keys()]) { const [r] = k.split(':').map(Number); if (r >= start && r < start + n) this.cells.delete(k); } }
  copyTo(ss) { const s = new Sheet(ss, 'Copy of ' + this.name); this.cells.forEach((v, k) => s.cells.set(k, v)); ss.sheets.push(s); return s; }
}
class Spreadsheet {
  constructor() { this.sheets = []; }
  getSheetByName(n) { return this.sheets.find(s => s.name === n) || null; }
  getSheets() { return this.sheets; }
  insertSheet(n) { const s = new Sheet(this, n); this.sheets.push(s); return s; }
  getSpreadsheetTimeZone() { return 'Asia/Jakarta'; }
  getName() { return 'Tes SikLab'; }
}

function makeEnv(props) {
  const ss = new Spreadsheet();
  const cacheStore = new Map();
  const propStore = Object.assign({}, props);
  const pad = n => String(n).padStart(2, '0');
  const env = {
    console, Logger: { log() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => propStore[k] || null }) },
    SpreadsheetApp: { openById: () => ss, getActiveSpreadsheet: () => null, getUi: () => { throw new Error('no ui'); } },
    CacheService: { getScriptCache: () => ({ get: k => cacheStore.get(k) ?? null, put: (k, v) => cacheStore.set(k, v), remove: k => cacheStore.delete(k) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ s, setMimeType() { return this; }, getContent() { return s; } }) },
    Utilities: {
      formatDate(d, tz, fmt) { // Asia/Jakarta = UTC+7 saja
        const x = new Date(d.getTime() + 7 * 3600000);
        const map = { yyyy: x.getUTCFullYear(), MM: pad(x.getUTCMonth() + 1), dd: pad(x.getUTCDate()), HH: pad(x.getUTCHours()), mm: pad(x.getUTCMinutes()), ss: pad(x.getUTCSeconds()), H: x.getUTCHours() };
        return fmt.replace(/yyyy|MM|dd|HH|mm|ss|H/g, t => map[t]);
      }
    }
  };
  return { env, ss, cacheStore };
}

function load(props) {
  const { env, ss, cacheStore } = makeEnv(props);
  const ctx = vm.createContext(env);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', 'main.gs'), 'utf8'), ctx, { filename: 'main.gs' });
  const call = (body) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ gatewayKey: 'SECRET-123' }, body)) } }).getContent());
  return { ctx, ss, call, cacheStore };
}


module.exports = { load };
