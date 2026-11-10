const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.join(__dirname, '..');
const raw = process.argv[2];
if (!raw || !/^https:\/\//i.test(raw)) {
  console.error('Penggunaan: node scripts/set-domain.js https://domain-anda.vercel.app');
  process.exit(1);
}
const url = new URL(raw).origin + '/';
const htmlPath = path.join(root, 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
html = html.replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
fs.writeFileSync(htmlPath, html);
fs.writeFileSync(path.join(root, 'public', 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}</loc></url></urlset>\n`);
const result = spawnSync(process.execPath, [path.join(__dirname, 'make-qr.js'), url], { stdio: 'inherit' });
if (result.status !== 0) process.exit(result.status || 1);
console.log(`Canonical URL dan sitemap diperbarui: ${url}`);
