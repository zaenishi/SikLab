'use strict';
/** Uji logika main.gs secara offline.  Jalankan:  node scripts/test-gas.js */
const assert = require('node:assert');
const { load } = require('./lib/gas-mock');

let passed = 0;
function ok(cond, label) { assert.ok(cond, label); passed++; console.log('  ✓ ' + label); }
function eq(a, b, label) { assert.deepStrictEqual(a, b, label + ' (dapat: ' + JSON.stringify(a) + ')'); passed++; console.log('  ✓ ' + label); }

const SIG = 'data:image/png;base64,' + 'iVBORw0KGgo'.repeat(300);
const sid = n => 'S-TESTSESSION-' + String(n).padStart(4, '0');

console.log('\n[1] Keamanan gateway');
{
  const { call, ctx } = load({ GATEWAY_SECRET: 'SECRET-123', SPREADSHEET_ID: 'x' });
  const bad = JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ type: 'pcStatus', gatewayKey: 'salah' }) } }).getContent());
  eq(bad.ok, false, 'request dengan secret salah ditolak');
  eq(call({ type: 'tidak-ada' }).ok, false, 'tipe tidak dikenal ditolak');
  eq(JSON.parse(ctx.doGet({ parameter: {} }).getContent()).ok, true, 'doGet health tanpa data sensitif');
}

console.log('\n[2] Setup struktur sheet');
{
  const { call, ss } = load({ GATEWAY_SECRET: 'SECRET-123', SPREADSHEET_ID: 'x' });
  const r = call({ type: 'setup' });
  eq(r.ok, true, 'setup berhasil dari sheet kosong');
  ok(ss.getSheetByName('Log') && ss.getSheetByName('PC_Status') && ss.getSheetByName('Admin_Log'), 'sheet Log, PC_Status, Admin_Log dibuat');
  eq(ss.getSheetByName('PC_Status').getLastRow(), 45, 'PC_Status berisi header + 44 PC');
  eq(ss.getSheetByName('Log').getRange(1, 16).getValues()[0][0], 'paraf', 'kolom P = paraf');
  const again = call({ type: 'setup' });
  eq(again.report.barisPcDitambahkan, 0, 'setup kedua tidak menggandakan baris PC');
}

console.log('\n[3] Sheet lama (header berbeda urutan) tidak ditimpa');
{
  const { call, ss } = load({ GATEWAY_SECRET: 'SECRET-123', SPREADSHEET_ID: 'x' });
  const log = ss.insertSheet('log');
  ['Timestamp', 'Nama', 'Kelas', 'Tujuan', 'PC', 'Status'].forEach((h, i) => log.getRange(1, i + 1).setValue(h));
  log.appendRow([new Date('2026-11-01T01:00:00Z'), 'Budi', 'X TKRO 1', 'Ujian', 'PC-05', 'Selesai']);
  const r = call({ type: 'start', sessionId: sid(1), mode: 'individual', pcId: 'PC-01', nama: 'Sari', kelas: 'XI TP 2', tujuan: 'Praktik / Tugas' });
  eq(r.ok, true, 'start berhasil di sheet dengan header lama');
  eq(log.getRange(1, 1).getValues()[0][0], 'Timestamp', 'header lama tidak ditimpa');
  eq(log.getRange(2, 2).getValues()[0][0], 'Budi', 'data lama tidak berubah');
  eq(log.getRange(3, 2).getValues()[0][0], 'Sari', 'data baru masuk ke kolom Nama yang benar');
  ok(log.getLastColumn() > 6, 'kolom yang belum ada ditambahkan di kanan');
}

console.log('\n[4] Alur individu: mulai → status PC → selesai');
{
  const { call, ss } = load({ GATEWAY_SECRET: 'SECRET-123', SPREADSHEET_ID: 'x' });
  call({ type: 'setup' });
  const s = call({ type: 'start', sessionId: sid(1), mode: 'individual', pcId: 'PC-07', nama: 'Andi Wijaya', kelas: 'XII TEI 3', tujuan: 'Ujian', paraf: SIG, ipHash: 'h1' });
  eq(s.ok, true, 'start berhasil'); eq(s.pcIds, ['PC-07'], 'PC yang dialokasikan benar');
  const st = call({ type: 'pcStatus' });
  eq(st.pcs.find(p => p.pcId === 'PC-07').status, 'active', 'PC-07 tampil terpakai');
  eq(st.pcs.find(p => p.pcId === 'PC-08').status, 'idle', 'PC lain tetap kosong');
  ok(st.pcs[0].id && st.pcs[0].name, 'respons memuat id & name (kompatibel frontend)');

  const dup = call({ type: 'start', sessionId: sid(1), mode: 'individual', pcId: 'PC-07', nama: 'Andi Wijaya', kelas: 'XII TEI 3', tujuan: 'Ujian', paraf: SIG });
  eq(dup.ok && dup.duplicate, true, 'kirim ulang sessionId yang sama bersifat idempoten');
  eq(ss.getSheetByName('Log').getLastRow(), 2, 'tidak ada baris ganda di Log');

  const busy = call({ type: 'start', sessionId: sid(2), mode: 'individual', pcId: 'PC-07', nama: 'Dewi', kelas: 'X TP 1', tujuan: 'Ujian' });
  eq(busy.ok, false, 'PC yang sedang dipakai ditolak server'); eq(busy.code, 'PC_BUSY', 'kode PC_BUSY');

  const log = ss.getSheetByName('Log');
  eq(log.getRange(2, 5).getValues()[0][0], 'TEI', 'jurusan diambil dari kelas (TEI)');
  ok(String(log.getRange(2, 16).getValues()[0][0]).startsWith('data:image/png'), 'tanda tangan tersimpan di kolom paraf');
  eq(log.getRange(2, 11).getValues()[0][0], 'Aktif', 'status Log = Aktif');

  const e = call({ type: 'end', sessionId: sid(1), selesai: new Date().toISOString(), pcId: 'PC-07', mode: 'individual' });
  eq(e.ok && e.updated, true, 'end berhasil');
  eq(log.getRange(2, 11).getValues()[0][0], 'Selesai', 'status Log = Selesai');
  ok(/^\d\d:\d\d:\d\d$/.test(log.getRange(2, 10).getValues()[0][0]), 'durasi tercatat');
  eq(call({ type: 'pcStatus' }).pcs.find(p => p.pcId === 'PC-07').status, 'idle', 'PC-07 kembali kosong');
  const e2 = call({ type: 'end', sessionId: sid(1) });
  eq(e2.ok && e2.already, true, 'end kedua idempoten');
  eq(call({ type: 'end', sessionId: sid(999) }).notFound, true, 'end untuk sesi tak dikenal ditandai notFound');
}

console.log('\n[5] Perwakilan kelas (multi-PC)');
{
  const { call } = load({ GATEWAY_SECRET: 'SECRET-123', SPREADSHEET_ID: 'x' });
  call({ type: 'setup' });
  call({ type: 'set_pc', pcId: 'PC-02', status: 'offline' });
  const r = call({ type: 'start', sessionId: sid(10), mode: 'representative', jumlahPc: 3, nama: 'Ketua Kelas', kelas: 'XI TKRO 4', tujuan: 'Ujian' });
  eq(r.pcIds, ['PC-01', 'PC-03', 'PC-04'], 'PC offline dilewati, 3 PC kosong dipilih');
  const hb = call({ type: 'pc_heartbeat', sessionId: sid(10) });
  eq(hb.alive, true, 'heartbeat tunggal untuk semua PC sesi');
  const tooMany = call({ type: 'start', sessionId: sid(11), mode: 'representative', jumlahPc: 44, nama: 'X Y', kelas: 'X TP 1', tujuan: 'Ujian' });
  eq(tooMany.code, 'NO_PC', 'permintaan melebihi PC kosong ditolak');
  const e = call({ type: 'end', sessionId: sid(10), mode: 'representative' });
  eq(e.ok, true, 'akhiri sesi perwakilan');
  const sum = call({ type: 'pcStatus' }).summary;
  eq(sum, { active: 0, idle: 43, offline: 1 }, 'semua PC dibebaskan, yang offline tetap offline');
}

console.log('\n[6] Tanda tangan & input berbahaya');
{
  const { call, ss } = load({ GATEWAY_SECRET: 'SECRET-123', SPREADSHEET_ID: 'x' });
  call({ type: 'setup' });
  const big = 'data:image/png;base64,' + 'A'.repeat(60000);
  const r = call({ type: 'start', sessionId: sid(20), mode: 'individual', pcId: 'PC-10', nama: '=IMPORTXML("http://x")', kelas: 'X TP 1', tujuan: '+cmd', paraf: big });
  eq(r.ok, true, 'paraf terlalu besar tidak menggagalkan kunjungan');
  eq(r.warn, 'paraf_dropped', 'paraf besar dibuang dengan peringatan');
  const log = ss.getSheetByName('Log');
  ok(String(log.getRange(2, 3).getValues()[0][0]).startsWith("'="), 'rumus di nama dinetralkan');
  const r2 = call({ type: 'start', sessionId: sid(21), mode: 'individual', pcId: 'PC-11', nama: 'Rina', kelas: 'X TP 1', tujuan: 'Ujian', paraf: 'javascript:alert(1)' });
  eq(r2.warn, 'paraf_dropped', 'paraf non-gambar ditolak');
}

console.log('\n[7] Export + deduplikasi tanda tangan');
{
  const { call } = load({ GATEWAY_SECRET: 'SECRET-123', SPREADSHEET_ID: 'x' });
  call({ type: 'setup' });
  for (let i = 1; i <= 6; i++) {
    call({ type: 'start', sessionId: sid(30 + i), mode: 'individual', pcId: 'PC-' + String(i).padStart(2, '0'), nama: 'Siswa ' + i, kelas: i % 2 ? 'X TKRO 1' : 'XI TP 2', tujuan: i % 3 ? 'Ujian' : 'Lainnya: coba', paraf: i <= 5 ? SIG : '' });
    call({ type: 'end', sessionId: sid(30 + i) });
  }
  const ex = call({ type: 'export', month: String(new Date(Date.now() + 7 * 3600000).getUTCMonth() + 1), year: String(new Date().getUTCFullYear()) });
  eq(ex.ok, true, 'export ok'); eq(ex.rows.length, 6, '6 baris diekspor');
  eq(ex.sigs.length, 1, '5 tanda tangan identik disimpan sekali (dedup)');
  eq(ex.sigIdx, [0, 0, 0, 0, 0, -1], 'indeks tanda tangan per baris benar');
  eq(ex.rows[0].length, ex.headers.length, 'jumlah kolom = jumlah header');
  const none = call({ type: 'export', startDate: '2001-01-01', endDate: '2001-01-02' });
  eq(none.rows.length, 0, 'filter rentang tanggal tanpa hasil');
}

console.log('\n[8] Statistik');
{
  const { call } = load({ GATEWAY_SECRET: 'SECRET-123', SPREADSHEET_ID: 'x' });
  call({ type: 'setup' });
  for (let i = 1; i <= 4; i++) {
    call({ type: 'start', sessionId: sid(40 + i), mode: 'individual', pcId: 'PC-0' + i, nama: i < 3 ? 'Budi' : 'Sari', kelas: i < 3 ? 'X TKRO 1' : 'XI TP 2', tujuan: 'Ujian' });
    if (i < 4) call({ type: 'end', sessionId: sid(40 + i) });
  }
  const s = call({ type: 'stats' });
  eq(s.total, 4, 'total 4'); eq(s.active, 1, '1 aktif'); eq(s.finished, 3, '3 selesai'); eq(s.today, 4, 'hari ini 4');
  eq(s.uniqueStudents, 2, 'siswa unik 2');
  eq(s.topStudents[0].count, 2, 'siswa teraktif punya 2 kunjungan');
  ok(s.jurusanDist.some(j => j.jurusan === 'TKRO') && s.jurusanDist.some(j => j.jurusan === 'TP'), 'distribusi jurusan');
  eq(s.perDay.length, 14, 'seri 14 hari'); eq(s.perDay[13].count, 4, 'hari ini di seri = 4');
  eq(s.perHour.reduce((a, b) => a + b, 0), 4, 'distribusi jam konsisten');
}

console.log('\n[9] Admin: set PC, reset PC, reset Log (dengan backup)');
{
  const { call, ss } = load({ GATEWAY_SECRET: 'SECRET-123', SPREADSHEET_ID: 'x' });
  call({ type: 'setup' });
  call({ type: 'start', sessionId: sid(50), mode: 'individual', pcId: 'PC-20', nama: 'Tono', kelas: 'X TP 1', tujuan: 'Ujian' });
  const sp = call({ type: 'set_pc', pcId: 'PC-20', status: 'idle' });
  eq(sp.closedSessions, 1, 'membebaskan PC menutup sesi individu yang menempel');
  call({ type: 'start', sessionId: sid(51), mode: 'individual', pcId: 'PC-21', nama: 'Tini', kelas: 'X TP 1', tujuan: 'Ujian' });
  const rp = call({ type: 'reset_pc', closeLogs: true });
  eq(rp.resetPcs, 1, 'reset PC mengosongkan 1 PC aktif'); eq(rp.closedSessions, 1, 'dan menutup sesi Log yang tersisa');
  const rl = call({ type: 'reset_log', backup: true });
  ok(rl.ok && rl.backup.startsWith('Backup_Log_'), 'reset Log membuat sheet cadangan');
  eq(ss.getSheetByName('Log').getLastRow(), 1, 'Log kosong (hanya header) setelah reset');
  ok(ss.getSheets().some(s => s.getName() === rl.backup), 'sheet backup ada');
  ok(ss.getSheetByName('Admin_Log').getLastRow() >= 4, 'tindakan admin tercatat di Admin_Log');
}

console.log('\n[10] PC "active" lama otomatis dianggap kosong (stale)');
{
  const { call, ss, cacheStore } = load({ GATEWAY_SECRET: 'SECRET-123', SPREADSHEET_ID: 'x' });
  call({ type: 'setup' });
  const pc = ss.getSheetByName('PC_Status');
  pc.getRange(5, 3).setValue('active'); pc.getRange(5, 4).setValue(new Date(Date.now() - 5 * 3600000)); cacheStore.clear();
  eq(call({ type: 'pcStatus' }).pcs.find(p => p.pcId === 'PC-04').status, 'idle', 'active yang basi → idle');
  const r = call({ type: 'start', sessionId: sid(60), mode: 'individual', pcId: 'PC-04', nama: 'Gita', kelas: 'X TP 1', tujuan: 'Ujian' });
  eq(r.ok, true, 'PC basi bisa dipakai lagi');
}

console.log('\n[11] Rate limit login');
{
  const { call } = load({ GATEWAY_SECRET: 'SECRET-123', SPREADSHEET_ID: 'x' });
  let blocked = 0;
  for (let i = 0; i < 10; i++) if (call({ type: 'auth_rate_limit', ipHash: 'abc' }).blocked) blocked++;
  eq(blocked, 2, '8 percobaan diizinkan, sisanya diblokir');
}

console.log('\n' + passed + ' pemeriksaan lulus.\n');
