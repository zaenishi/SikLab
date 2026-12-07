'use strict';
/**
 * Mode DEMO lokal (tanpa Google & tanpa Vercel):  node scripts/demo-server.js
 * Menjalankan frontend + API sungguhan + main.gs asli di atas spreadsheet tiruan di memori.
 * PIN admin demo: 123456.  Opsi: DEMO_DELAY=1500 (ms, simulasi sinyal lambat), DEMO_FAIL=0.3 (peluang gagal).
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { load } = require('./lib/gas-mock');

const PORT = +process.env.PORT || 3000;
const DELAY = +process.env.DEMO_DELAY || 0;
const FAIL = +process.env.DEMO_FAIL || 0;
const SECRET = 'demo-gateway-secret-demo-gateway-secret';

const gas = load({ GATEWAY_SECRET: SECRET, SPREADSHEET_ID: 'demo' });
gas.call({ type: 'setup' });

// Server Apps Script tiruan
const gasServer = http.createServer((req, res) => {
  let body = '';
  req.on('data', c => body += c);
  req.on('end', () => setTimeout(() => {
    if (Math.random() < FAIL) { res.writeHead(503); return res.end('Service Unavailable'); }
    const out = gas.ctx.doPost({ postData: { contents: body } }).getContent();
    res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(out);
  }, DELAY));
});

gasServer.listen(0, '127.0.0.1', () => {
  const salt = 'demo-salt';
  process.env.GAS_API_URL = 'http://127.0.0.1:' + gasServer.address().port + '/exec';
  process.env.GAS_GATEWAY_SECRET = SECRET;
  process.env.SESSION_SECRET = 'demo-session-secret-demo-session-secret';
  process.env.ADMIN_PIN_HASH = 'scrypt$' + salt + '$' + crypto.scryptSync('123456', salt, 64).toString('hex');

  const root = path.join(__dirname, '..');
  const routes = {
    '/api/visit': require(path.join(root, 'api/visit.js')),
    '/api/public/pc-status': require(path.join(root, 'api/public/pc-status.js'))
  };
  const admin = require(path.join(root, 'api/admin/[action].js'));
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.txt': 'text/plain', '.xml': 'application/xml' };

  http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    res.status = c => { res.statusCode = c; return res; };
    res.json = o => { if (!res.getHeader('Content-Type')) res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    res.send = b => res.end(b);
    req.query = Object.fromEntries(u.searchParams);
    if (u.pathname.startsWith('/api/')) {
      let raw = '';
      req.on('data', c => raw += c);
      req.on('end', async () => {
        req.body = raw ? (() => { try { return JSON.parse(raw); } catch { return {}; } })() : {};
        try {
          if (routes[u.pathname]) return await routes[u.pathname](req, res);
          const m = u.pathname.match(/^\/api\/admin\/([a-z-]+)$/);
          if (m) { req.query.action = m[1]; return await admin(req, res); }
          res.status(404).json({ ok: false, error: 'Tidak ditemukan' });
        } catch (e) { console.error(e); res.status(500).json({ ok: false, error: e.message }); }
      });
      return;
    }
    let p = u.pathname === '/' ? '/index.html' : u.pathname;
    let file = path.join(root, 'public', path.normalize(p));
    if (!fs.existsSync(file) && fs.existsSync(file + '.html')) file += '.html';
    if (!file.startsWith(path.join(root, 'public')) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; return res.end('404'); }
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  }).listen(PORT, () => console.log(`SikLab DEMO berjalan di http://localhost:${PORT}  (PIN admin: 123456)`));
});
