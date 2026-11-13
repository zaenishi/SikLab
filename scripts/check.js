const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const required = [
  'public/index.html',
  'public/styles.css',
  'public/api-client.js',
  'public/config.js',
  'main.gs',
  'vercel.json',
  'api/visit.js',
  'api/admin/login.js',
  'api/admin/logout.js',
  'api/admin/stats.js',
  'api/admin/session.js',
  'api/admin/export.js'
];
let bad = false;
for (const f of required) {
  const ok = fs.existsSync(path.join(root, f));
  console.log((ok ? 'OK ' : 'MISSING ') + f);
  if (!ok) bad = true;
}

const jsDir = path.join(root, 'public', 'js');
const files = fs.readdirSync(jsDir).filter(f => f.endsWith('.js')).sort();
if (files.length < 5) { console.log('MISSING frontend modules'); bad = true; }
const unsafe = ['API_URL', 'DEFAULT_PIN', '2468', 'no-cors', 'adminPin', 'GAS_GATEWAY_SECRET', 'SESSION_SECRET'];
for (const f of files) {
  const text = fs.readFileSync(path.join(jsDir, f), 'utf8');
  for (const token of unsafe) {
    if (text.includes(token)) {
      console.log('UNSAFE TOKEN ' + token + ' in ' + f);
      bad = true;
    }
  }
  console.log('OK public/js/' + f);
}

// Representative mode present?
const html = fs.readFileSync(path.join(root, 'public', 'index.html'), 'utf8');
if (!/data-mode="representative"/.test(html)) { console.log('MISSING representative mode toggle in index.html'); bad = true; }
else console.log('OK representative mode toggle');
if (!/exportXlsxBtn/.test(html)) { console.log('MISSING exportXlsxBtn in index.html'); bad = true; }
else console.log('OK export XLSX button');
if (!/adminLogoutBtn/.test(html)) { console.log('MISSING adminLogoutBtn in index.html'); bad = true; }
else console.log('OK explicit admin logout button');

// Visit API validates representative mode?
const visit = fs.readFileSync(path.join(root, 'api', 'visit.js'), 'utf8');
if (!/representative/.test(visit)) { console.log('MISSING representative validation in api/visit.js'); bad = true; }
else console.log('OK representative validation in api/visit.js');

// GAS uses LockService and multi-PC allocation
const gas = fs.readFileSync(path.join(root, 'main.gs'), 'utf8');
if (!/LockService/.test(gas)) { console.log('MISSING LockService in main.gs'); bad = true; }
else console.log('OK LockService in main.gs');
if (!/startRepresentativeVisit/.test(gas)) { console.log('MISSING startRepresentativeVisit in main.gs'); bad = true; }
else console.log('OK startRepresentativeVisit in main.gs');

// package.json has xlsx dependency
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
if (!pkg.dependencies || !pkg.dependencies.xlsx) { console.log('MISSING xlsx dependency in package.json'); bad = true; }
else console.log('OK xlsx dependency');

process.exit(bad ? 1 : 0);