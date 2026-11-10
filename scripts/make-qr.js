const fs = require('node:fs');
const path = require('node:path');

let QRCode;
try {
  QRCode = require('qrcode');
} catch {
  console.error('Dependensi QR belum terpasang. Jalankan: npm install');
  process.exit(1);
}

const url = process.argv[2];
if (!url || !/^https:\/\//i.test(url)) {
  console.error('Penggunaan: node scripts/make-qr.js https://domain-anda.vercel.app');
  process.exit(1);
}

QRCode.toString(url, {
  type: 'svg',
  errorCorrectionLevel: 'H',
  margin: 2,
  width: 320,
  color: { dark: '#111111', light: '#ffffff' }
}, (error, qrSvg) => {
  if (error) throw error;
  const match = qrSvg.match(/<svg[^>]*viewBox="([^"]+)"[^>]*>([\s\S]*)<\/svg>/);
  if (!match) throw new Error('Format QR SVG tidak dikenali.');

  const viewBox = match[1];
  const qrContent = match[2];
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 480" role="img" aria-label="QR Code SikLab">
  <rect width="420" height="480" rx="28" fill="#f5e9d4"/>
  <rect x="18" y="18" width="384" height="444" rx="18" fill="#ffffff" stroke="#111111" stroke-width="6"/>
  <path d="M36 108V54h54M384 108V54h-54M36 372v54h54M384 372v54h-54" fill="none" stroke="#e85d2f" stroke-width="8" stroke-linecap="square"/>
  <text x="210" y="58" text-anchor="middle" font-family="Arial,sans-serif" font-size="28" font-weight="800" letter-spacing="3" fill="#111111">SIKLAB</text>
  <text x="210" y="84" text-anchor="middle" font-family="Arial,sans-serif" font-size="12" font-weight="700" letter-spacing="2" fill="#555555">SCAN TO VISIT THE LAB</text>
  <svg x="50" y="105" width="320" height="320" viewBox="${viewBox}" shape-rendering="crispEdges">${qrContent}</svg>
  <text x="210" y="449" text-anchor="middle" font-family="Arial,sans-serif" font-size="11" fill="#111111">Sistem Informasi Kunjungan Laboratorium</text>
</svg>`;

  const destination = path.join(__dirname, '..', 'public', 'qr-code.svg');
  fs.writeFileSync(destination, svg, 'utf8');
  console.log(`QR Code dibuat: ${destination}`);
  console.log(`Tujuan QR: ${url}`);
});
