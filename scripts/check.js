'use strict';
/** Pemeriksaan cepat sebelum deploy:  npm run check */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const root = path.join(__dirname, '..');
let bad = false;
const ok = m => console.log('OK      ' + m);
const no = m => { console.log('GAGAL   ' + m); bad = true; };

const required = ['public/index.html', 'public/styles.css', 'public/api-client.js', 'public/config.js', 'main.gs', 'vercel.json',
  'api/visit.js', 'api/public/pc-status.js', 'api/admin/[action].js', 'api/_lib/gas.js', 'api/_lib/security.js', 'api/_lib/http.js'];
required.forEach(f => (fs.existsSync(path.join(root, f)) ? ok(f) : no('tidak ada: ' + f)));

// sintaks semua JavaScript (frontend, API, skrip) + main.gs
const jsFiles = [];
(function walk(d) {
  for (const n of fs.readdirSync(d)) {
    if (n === 'node_modules' || n.startsWith('.')) continue;
    const full = path.join(d, n);
    if (fs.statSync(full).isDirectory()) walk(full);
    else if (/\.(js|gs)$/.test(n)) jsFiles.push(full);
  }
})(root);
jsFiles.forEach(f => {
  try { new vm.Script(fs.readFileSync(f, 'utf8'), { filename: f }); ok('sintaks ' + path.relative(root, f)); }
  catch (e) { no('sintaks ' + path.relative(root, f) + ': ' + e.message); }
});

// rahasia tidak boleh muncul di kode browser
const unsafe = ['GAS_GATEWAY_SECRET', 'SESSION_SECRET', 'GAS_API_URL', 'script.google.com'];
for (const f of fs.readdirSync(path.join(root, 'public', 'js')).concat(['../api-client.js', '../config.js', '../index.html'])) {
  const t = fs.readFileSync(path.join(root, 'public', 'js', f), 'utf8');
  unsafe.forEach(tok => { if (t.includes(tok)) no(`token rahasia "${tok}" di public/js/${f}`); });
}
ok('tidak ada rahasia di kode browser');

// jumlah fungsi serverless (batas Hobby = 12)
let fn = 0;
(function walk(d) { for (const n of fs.readdirSync(d)) { if (n.startsWith('_')) continue; const full = path.join(d, n); if (fs.statSync(full).isDirectory()) walk(full); else if (n.endsWith('.js')) fn++; } })(path.join(root, 'api'));
fn <= 12 ? ok(`fungsi serverless: ${fn} (maks 12 di paket Hobby)`) : no(`fungsi serverless ${fn} > 12`);

const html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
['id="adminBtn"', 'id="adminModal"', 'data-mode="representative"', 'id="printArea"', 'id="cachedSigBox"'].forEach(s => html.includes(s) ? ok('index.html memuat ' + s) : no('index.html tanpa ' + s));
if (/id="statsModal"|id="menuPopover"/.test(html)) no('sisa tombol Statistik/menu lama di index.html'); else ok('hanya satu tombol Admin');

// uji logika main.gs
const t = spawnSync(process.execPath, [path.join(__dirname, 'test-gas.js')], { encoding: 'utf8' });
t.status === 0 ? ok('uji logika main.gs: ' + (t.stdout.match(/(\d+) pemeriksaan lulus/) || [])[0]) : no('uji main.gs gagal:\n' + t.stdout + t.stderr);

process.exit(bad ? 1 : 0);
