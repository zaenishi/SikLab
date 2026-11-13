# SIKLAB — DOKUMENTASI HANDOFF PROYEK LENGKAP

Dokumen ini berisi **struktur folder dan isi lengkap setiap file teks/source** dari arsip SikLab.

> **Penting:** spesifikasi perbaikan pada dokumen ini menjelaskan perubahan yang diminta dan rancangan implementasinya. Jangan menganggap fitur baru sudah diterapkan hanya karena sudah didokumentasikan. Implementasi harus dilakukan pada source, lalu diuji.

## 1. Ringkasan proyek

SikLab adalah aplikasi pencatatan kunjungan laboratorium komputer. Berdasarkan struktur source, sistem menggunakan:
- Frontend HTML, CSS, dan JavaScript modular.
- API serverless Node.js untuk deployment Vercel.
- Google Apps Script sebagai gateway ke Google Sheets.
- Google Sheets sebagai penyimpanan data.
- Autentikasi admin berbasis PIN dan cookie sesi.

Fungsi utama baseline:
- Mencatat pengunjung, kelas, tujuan, PC, waktu mulai, dan waktu selesai.
- Menampilkan status PC.
- Mengelola statistik dan fungsi admin.
- Mengirim data frontend melalui API Vercel ke Google Apps Script.
- Mengekspor data kunjungan ke CSV.

## 2. Struktur folder lengkap

```text
siklab/
├── .env.example
├── .gitignore
├── README.md
├── api/_lib/gas.js
├── api/_lib/http.js
├── api/_lib/security.js
├── api/admin/change-pin.js
├── api/admin/export.js
├── api/admin/login.js
├── api/admin/logout.js
├── api/admin/reset-pc.js
├── api/admin/stats.js
├── api/public/pc-status.js
├── api/visit.js
├── main.gs
├── package.json
├── public/api-client.js
├── public/config.js
├── public/favicon.svg
├── public/index.html
├── public/js/00-bootstrap.js
├── public/js/00-core.js
├── public/js/01-mascots.js
├── public/js/02-activity.js
├── public/js/03-form-data.js
├── public/js/04-attendance.js
├── public/js/05-session.js
├── public/js/06-pc-panel.js
├── public/js/07-admin.js
├── public/js/08-ui-effects.js
├── public/robots.txt
├── public/site.webmanifest
├── public/sitemap.xml
├── public/styles.css
├── scripts/check.js
├── scripts/hash-pin.js
├── scripts/make-qr.js
├── scripts/set-domain.js
├── vercel.json
```

## 3. Daftar file

- `.env.example`
- `.gitignore`
- `README.md`
- `api/_lib/gas.js`
- `api/_lib/http.js`
- `api/_lib/security.js`
- `api/admin/change-pin.js`
- `api/admin/export.js`
- `api/admin/login.js`
- `api/admin/logout.js`
- `api/admin/reset-pc.js`
- `api/admin/stats.js`
- `api/public/pc-status.js`
- `api/visit.js`
- `main.gs`
- `package.json`
- `public/api-client.js`
- `public/config.js`
- `public/favicon.svg`
- `public/index.html`
- `public/js/00-bootstrap.js`
- `public/js/00-core.js`
- `public/js/01-mascots.js`
- `public/js/02-activity.js`
- `public/js/03-form-data.js`
- `public/js/04-attendance.js`
- `public/js/05-session.js`
- `public/js/06-pc-panel.js`
- `public/js/07-admin.js`
- `public/js/08-ui-effects.js`
- `public/robots.txt`
- `public/site.webmanifest`
- `public/sitemap.xml`
- `public/styles.css`
- `scripts/check.js`
- `scripts/hash-pin.js`
- `scripts/make-qr.js`
- `scripts/set-domain.js`
- `vercel.json`

## 4. Arsitektur dan alur sistem

### Frontend
- `public/index.html`: struktur halaman aplikasi, form kunjungan, panel, dan modal.
- `public/styles.css`: styling antarmuka.
- `public/api-client.js`: helper komunikasi API.
- `public/config.js`: konfigurasi publik.
- `public/js/00-bootstrap.js` sampai `08-ui-effects.js`: modul frontend yang dipisahkan berdasarkan fungsi.

### Backend Vercel
- `api/visit.js`: endpoint pencatatan aktivitas kunjungan.
- `api/public/pc-status.js`: endpoint status PC publik.
- `api/admin/*`: endpoint yang membutuhkan autentikasi admin.
- `api/_lib/security.js`: fungsi keamanan dan autentikasi.
- `api/_lib/gas.js`: komunikasi backend dengan Google Apps Script.
- `api/_lib/http.js`: helper HTTP.

### Google Apps Script
- `main.gs`: gateway yang membaca dan memperbarui spreadsheet. Rahasia gateway harus diperiksa di sisi server.

### Alur kunjungan baseline
1. Pengunjung mengisi nama, kelas, tujuan, dan memilih PC.
2. Browser membuat ID sesi.
3. Frontend mengirim data ke API Vercel.
4. API memvalidasi request lalu meneruskan request ke Apps Script menggunakan secret server.
5. Apps Script memperbarui spreadsheet dan status PC.
6. Frontend menampilkan sesi berjalan dan menyimpan konteks sesi lokal untuk pemulihan tampilan.

### Alur admin baseline
1. Admin membuka menu admin/statistik.
2. Frontend meminta PIN.
3. `api/admin/login.js` memverifikasi PIN dan menerbitkan cookie.
4. Endpoint admin memeriksa cookie sesi.
5. Pada source baseline, event penutupan modal admin/statistik dapat memanggil endpoint logout. Ini menjadi salah satu hal yang harus diubah untuk kebutuhan autentikasi satu kali.

## 5. Konfigurasi dan deployment

Periksa `.env.example`, `README.md`, `package.json`, `vercel.json`, `api/_lib/security.js`, dan `main.gs` untuk nama variabel serta setup yang benar-benar dipakai oleh baseline.

Prinsip keamanan:
- Jangan commit `.env` atau secret.
- Jangan mengirim `GAS_GATEWAY_SECRET`, `SESSION_SECRET`, atau hash PIN ke browser.
- Endpoint admin harus selalu memverifikasi sesi di backend.
- Gunakan spreadsheet backup/staging ketika menguji perubahan skema.

## 6. Fitur yang sudah terlihat pada baseline

- Form pengunjung individu.
- Pemilihan satu PC.
- Pencatatan dan pengelolaan sesi.
- Status PC.
- Statistik/admin.
- Login admin PIN.
- Ubah PIN.
- Reset PC.
- Export CSV.
- Animasi dan elemen maskot UI.

## 7. Perbaikan yang diminta — spesifikasi implementasi

### 7.1 Form kunjungan perwakilan ketua kelas

Dua mode:
- **Individu:** pertahankan perilaku form lama.
- **Perwakilan kelas:** input nama ketua/wakil, kelas, tujuan kunjungan, dan jumlah PC yang dipakai.

Ketentuan:
1. Nama perwakilan wajib.
2. Kelas wajib.
3. Tujuan wajib.
4. Jumlah PC harus integer positif dan tidak melebihi jumlah PC yang tersedia/terkonfigurasi.
5. Backend menentukan PC idle dan mengalokasikan sebanyak yang diminta.
6. Alokasi wajib atomik menggunakan `LockService` di Apps Script agar dua rombongan tidak memperoleh PC yang sama.
7. Jika PC idle tidak cukup, batalkan seluruh alokasi. Jangan membuat status parsial.
8. Simpan satu `groupSessionId` dan hubungan semua PC dengan sesi grup.
9. Ketika sesi grup berakhir, seluruh PC yang terkait harus kembali idle.
10. Data lama dan mode individu tetap kompatibel.

Payload konseptual mode perwakilan:
```json
{
  "type": "start",
  "mode": "representative",
  "sessionId": "GROUP-SESSION-ID",
  "nama": "Nama Ketua / Wakil",
  "kelas": "XI TP 1",
  "tujuan": "Praktik",
  "jumlahPc": 6,
  "mulai": "2026-11-13T01:00:00.000Z"
}
```
Jangan menerima `pcIds` dari browser sebagai sumber kebenaran. Backend harus memilih PC yang benar-benar kosong.

Data log sebaiknya memiliki kolom tambahan yang kompatibel:
- `jenisKunjungan`
- `jumlahPc`
- `pcIds` atau relasi tabel/detail terpisah
- `groupSessionId`

Jangan menghapus atau menggeser data lama. Deteksi header berdasarkan nama kolom, tambahkan kolom baru di ujung, dan baca record lama dengan fallback.

### 7.2 Admin autentikasi satu kali

Target perilaku:
- PIN dimasukkan satu kali.
- Admin dapat membuka dashboard dan statistik selama sesi masih valid.
- Menutup modal tidak melakukan logout.
- Tambahkan tombol **Keluar Admin** yang memanggil logout eksplisit.
- Cookie tetap memiliki TTL dan atribut keamanan.
- Setelah sesi kedaluwarsa, frontend meminta autentikasi ulang.
- Jangan menyimpan PIN/token di `localStorage`.

Perubahan:
1. Tambahkan endpoint pemeriksaan sesi, misalnya `GET /api/admin/session`, yang memeriksa cookie di backend.
2. Saat menu admin/statistik dibuka, cek sesi. Jika valid, langsung buka halaman; jika tidak, minta PIN.
3. Hapus logout otomatis dari event close modal.
4. Panggil logout hanya dari tombol logout eksplisit.
5. Semua endpoint admin tetap memanggil middleware/fungsi pemeriksaan admin.
6. Hindari request login paralel berulang dengan satu promise autentikasi bersama.

### 7.3 Export spreadsheets

Baseline memiliki export CSV. CSV dapat dibuka di Excel/Google Sheets, tetapi bukan workbook `.xlsx` asli.

Target:
- Tombol **Export Excel (.xlsx)**.
- CSV boleh tetap tersedia sebagai alternatif.
- XLSX harus workbook valid, bukan CSV yang diberi ekstensi `.xlsx`.
- Export mencakup record individu dan perwakilan.
- Kolom jumlah PC dan daftar PC ikut diekspor.
- Data lama tetap masuk dengan nilai kosong/default yang aman.
- Endpoint export harus tetap dilindungi sesi admin.
- Tampilkan status loading, sukses, gagal, dan jumlah baris.
- Cegah klik ganda selama export.
- Proteksi formula injection untuk CSV (nilai teks yang diawali `=`, `+`, `-`, `@` harus diperlakukan sebagai teks).

Implementasi XLSX dapat memakai library yang benar-benar mendukung workbook, misalnya `xlsx` atau `exceljs`, dengan dependency tercatat di `package.json` dan kompatibel dengan Vercel. Jangan sekadar mengganti nama file CSV.

## 8. File yang kemungkinan perlu diperbarui

| File | Tujuan |
|---|---|
| `public/index.html` | Pilihan mode, input jumlah PC, tombol export XLSX dan logout |
| `public/styles.css` | Styling input dan tampilan responsif |
| `public/js/03-form-data.js` | Toggle mode dan validasi |
| `public/js/04-attendance.js` | Payload mode perwakilan dan alur submit |
| `public/js/06-pc-panel.js` | Integrasi status autentikasi admin bila diperlukan |
| `public/js/07-admin.js` | Sesi admin reusable, logout eksplisit, export XLSX |
| `api/visit.js` | Validasi payload perwakilan |
| `main.gs` | LockService, alokasi banyak PC, group session, pelepasan PC |
| `api/admin/session.js` | Pemeriksaan sesi admin |
| `api/admin/export.js` | Pengambilan data export yang aman |
| `package.json` | Dependency XLSX jika diperlukan |
| `scripts/check.js` | Pemeriksaan tambahan |

## 9. Pengujian wajib

### Mode individu
- Form lama tetap bekerja.
- PC aktif tidak dapat dipilih.
- Mulai dan selesai sesi bekerja.
- Data lama tetap dapat diekspor.

### Mode perwakilan
- Nama, kelas, tujuan, dan jumlah PC wajib.
- Tolak jumlah nol, negatif, desimal, teks, atau melebihi kapasitas.
- PC yang dialokasikan harus idle sebelum transaksi.
- Jika kapasitas kurang, tidak ada perubahan status.
- Dua submit bersamaan tidak boleh memperoleh PC yang sama.
- Menyelesaikan sesi melepaskan seluruh PC rombongan.

### Admin
- PIN salah ditolak.
- Login benar memberi cookie.
- Berpindah menu tidak meminta PIN ulang selama sesi valid.
- Menutup modal tidak logout.
- Tombol logout mengakhiri sesi.
- Sesi kedaluwarsa memerlukan login ulang.
- API admin tanpa cookie ditolak.

### Export
- XLSX valid dan bisa dibuka.
- Data lama dan baru masuk.
- Kolom rombongan lengkap.
- Export tidak bisa diakses publik.
- CSV aman dari formula injection.

### Regresi
- `npm run check` lulus.
- Tidak ada error console.
- Tidak ada endpoint 404/500.
- Uji Android dan desktop.
- Uji minimal dua perangkat.
- Gunakan spreadsheet staging/backup.

## 10. Instruksi untuk AI/developer penerus

Implementasikan fitur pada proyek yang sudah ada, jangan membangun ulang dari nol. Pertahankan desain visual, animasi, maskot, struktur modul, dan fitur yang tidak berkaitan. Jangan menghapus data lama atau mengubah kontrak API lama tanpa migrasi kompatibel.

Output implementasi harus mencakup:
1. Source code lengkap yang sudah diperbarui.
2. Ringkasan file yang berubah.
3. Penjelasan migrasi spreadsheet.
4. Hasil pengujian.
5. Instruksi deployment Vercel dan Apps Script.

---

# 11. SOURCE CODE BASELINE — ISI LENGKAP SEMUA FILE

Bagian ini menyertakan isi seluruh file yang terdapat dalam ZIP. Path di judul setiap bagian adalah path relatif dari root proyek.


## `.env.example`

```text
# Server-only secrets. JANGAN gunakan prefix VITE_/NEXT_PUBLIC_ dan jangan commit .env
GAS_API_URL=https://script.google.com/macros/s/DEPLOYMENT_ID/exec
GAS_GATEWAY_SECRET=generate-a-long-random-secret-at-least-32-bytes
SESSION_SECRET=generate-another-independent-random-secret-at-least-32-bytes
ADMIN_PIN_HASH=scrypt$SALT_HEX$64_BYTE_HASH_HEX
```


## `.gitignore`

```text
node_modules/
.vercel/
.env
.env.*
!.env.example
.DS_Store
*.log
```


## `README.md`

````markdown
# SikLab 2.0 — Modular & Secure Deployment

SikLab adalah aplikasi pencatatan kunjungan laboratorium komputer. Versi ini memisahkan frontend dari API, mempertahankan Google Sheets sebagai penyimpanan yang sudah digunakan, dan menempatkan akses Apps Script di belakang API Vercel.

## Struktur

```text
api/
  _lib/                 # autentikasi, validasi HTTP, gateway GAS
  public/               # endpoint data publik non-sensitif (status PC)
  admin/                # login, export, reset, ubah PIN, logout
  visit.js              # mulai/akhiri sesi dan heartbeat
public/                 # HTML, CSS, API client, konfigurasi publik, ikon
  js/                   # modul browser berurutan: core, maskot, form, sesi, admin, UI
main.gs                 # backend Google Apps Script yang diperkeras
public/config.js        # konfigurasi publik UI (bukan rahasia)
vercel.json             # konfigurasi deployment dan security headers
```

## Keputusan arsitektur

- Aplikasi tetap online agar status 44 PC dan data kunjungan dapat disinkronkan antarperangkat.
- Browser hanya memanggil `/api/*` pada domain Vercel. URL Apps Script dan gateway secret hanya berada di server.
- Google Sheets dipertahankan agar data historis tidak perlu migrasi.
- PIN admin diverifikasi di server dengan `scrypt`; sesi menggunakan cookie `HttpOnly`, `Secure`, dan `SameSite=Strict`.
- Statistik (termasuk nama siswa), export, dan reset dilindungi sesi admin.
- Apps Script menolak request tanpa `GATEWAY_SECRET`.

## Persiapan Google Apps Script

1. Buka project Apps Script yang saat ini dipakai oleh SikLab.
2. Ganti seluruh isi file backend lama dengan isi `main.gs` pada folder proyek ini.
3. Pada **Project Settings → Script Properties**, tambahkan `GATEWAY_SECRET` dengan nilai acak panjang (minimal 32 byte).
4. Pada **Project Settings → Script Properties**, tambahkan `SPREADSHEET_ID` dengan ID spreadsheet lama agar data historis tetap dipakai. `SHEET_LOG` dan `SHEET_PC` tetap mengikuti nama sheet yang sudah ada.
5. Deploy sebagai **Web app**, Execute as: **Me**, Who has access: **Anyone**. Akses publik tetap diperlukan agar Vercel dapat memanggil web app; operasi selain health check tetap ditolak tanpa gateway secret.
6. Salin URL deployment `/exec`.

## Persiapan Vercel

Tambahkan Environment Variables berikut di Project Settings → Environment Variables:

- `GAS_API_URL`: URL Web App Apps Script yang baru.
- `GAS_GATEWAY_SECRET`: harus sama persis dengan Script Property `GATEWAY_SECRET`.
- `SESSION_SECRET`: rahasia acak lain, jangan samakan dengan gateway secret.
- `ADMIN_PIN_HASH`: hash scrypt dari PIN admin, bukan PIN mentah.

Generate secret dengan Termux:

```bash
openssl rand -hex 32
```

Jalankan generator hash PIN dari komputer/Termux setelah Node.js tersedia:

```bash
node scripts/hash-pin.js
```

Masukkan PIN admin 6–12 digit yang tidak mudah ditebak, lalu simpan output `ADMIN_PIN_HASH` di Vercel. Jangan kirim PIN atau hash ke chat, dan jangan memasukkannya ke `config.js`.

## Deploy

```bash
npm install -g vercel
vercel login
vercel
```

Setelah mengatur environment variables, deploy production:

```bash
vercel --prod
```

## Pengaturan tampilan

`public/config.js` berisi pengaturan non-rahasia seperti jumlah PC dan cooldown. Ubah jumlah PC hanya jika konfigurasi spreadsheet `PC_Status` juga disesuaikan.

## QR Code

URL deployment belum diketahui ketika proyek ini disiapkan, jadi QR final sengaja tidak dibuat dengan URL tebakan. Setelah mendapatkan domain Vercel, jalankan:

```bash
node scripts/set-domain.js https://DOMAIN-ANDA.vercel.app
```

Perintah tersebut memperbarui canonical URL, sitemap, dan membuat `public/qr-code.svg` dengan desain SikLab. QR menggunakan URL persis yang diberikan.

## Catatan keamanan penting

- Jangan pernah commit `.env` atau membagikan nilai `GATEWAY_SECRET`, `SESSION_SECRET`, dan `ADMIN_PIN_HASH`.
- Setelah mengganti backend, uji di deployment staging terlebih dahulu.
- Rate limit login dan pengiriman kunjungan disimpan di Apps Script Cache dan dapat kedaluwarsa sesuai TTL. Pembatasan kunjungan dibuat longgar untuk menghindari pemblokiran siswa yang memakai satu jaringan sekolah bersama.
- Google Apps Script dan Google Sheets tetap merupakan dependensi eksternal; aplikasi tidak berjalan tanpa internet.
- Fitur ubah PIN menghasilkan hash baru yang ditampilkan pada panel admin. Salin hash itu ke `ADMIN_PIN_HASH` di Vercel Environment Variables, lalu deploy ulang. Jangan membagikan hash tersebut.
- Lakukan backup spreadsheet sebelum migrasi/deploy.

## Pemeriksaan

```bash
npm run check
```
````


## `api/_lib/gas.js`

```javascript
const { required } = require('./security');
async function gasPost(payload) {
  const url = required('GAS_API_URL');
  const secret = required('GAS_GATEWAY_SECRET');
  const response = await fetch(url, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({ ...payload, gatewayKey:secret }) });
  const text = await response.text();
  let data; try { data = JSON.parse(text); } catch { throw new Error('Google Apps Script mengembalikan respons tidak valid.'); }
  if (!response.ok || !data.ok) throw new Error(data.error || `Google Apps Script HTTP ${response.status}`);
  return data;
}
async function gasGet(action, extra = {}) {
  const url = new URL(required('GAS_API_URL'));
  url.searchParams.set('action', action); url.searchParams.set('key', required('GAS_GATEWAY_SECRET'));
  Object.entries(extra).forEach(([k,v]) => url.searchParams.set(k, String(v)));
  const response = await fetch(url, { cache:'no-store' });
  const data = await response.json();
  if (!response.ok || !data.ok) throw new Error(data.error || `Google Apps Script HTTP ${response.status}`);
  return data;
}
module.exports = { gasPost, gasGet };
```


## `api/_lib/http.js`

```javascript
const { securityHeaders } = require('./security');
function method(req, res, allowed) { securityHeaders(res); if (!allowed.includes(req.method)) { res.setHeader('Allow', allowed.join(', ')); res.status(405).json({ok:false,error:'Method tidak diizinkan.'}); return false; } return true; }
function jsonBody(req) { if (typeof req.body === 'object' && req.body) return req.body; try { return JSON.parse(req.body || '{}'); } catch { return {}; } }
module.exports = { method, jsonBody };
```


## `api/_lib/security.js`

```javascript
const crypto = require('node:crypto');
const COOKIE = 'siklab_admin';
const SESSION_TTL = 30 * 60;
function required(name) { const value = process.env[name]; if (!value) throw new Error(`Environment variable ${name} belum diatur.`); return value; }
function safeEqual(a, b) { const x = Buffer.from(String(a)); const y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); }
function verifyPin(pin) {
  const stored = required('ADMIN_PIN_HASH');
  const [scheme, salt, digest] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !digest) throw new Error('ADMIN_PIN_HASH tidak valid.');
  const actual = crypto.scryptSync(String(pin), salt, 64).toString('hex');
  return safeEqual(actual, digest);
}
function sign(value) { return crypto.createHmac('sha256', required('SESSION_SECRET')).update(value).digest('base64url'); }
function createSession() {
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp: Math.floor(Date.now()/1000) + SESSION_TTL, nonce: crypto.randomBytes(16).toString('hex') })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}
function verifySession(req) {
  const raw = (req.headers.cookie || '').split(';').map(v => v.trim()).find(v => v.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  if (!raw) return false;
  const [payload, signature] = raw.split('.');
  if (!payload || !signature || !safeEqual(signature, sign(payload))) return false;
  try { const data = JSON.parse(Buffer.from(payload, 'base64url').toString()); return data.role === 'admin' && data.exp > Date.now()/1000; } catch { return false; }
}
function setSession(res, token) { res.setHeader('Set-Cookie', `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL}`); }
function clearSession(res) { res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`); }
function requireAdmin(req, res) { if (!verifySession(req)) { res.status(401).json({ ok:false, error:'Sesi admin tidak valid atau sudah berakhir. Login kembali.' }); return false; } return true; }
function securityHeaders(res) {
  res.setHeader('X-Content-Type-Options','nosniff'); res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin'); res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'" );
}
module.exports = { required, verifyPin, createSession, setSession, clearSession, requireAdmin, securityHeaders, SESSION_TTL };
```


## `api/admin/change-pin.js`

```javascript
const crypto=require('node:crypto'); const {required,requireAdmin,clearSession}=require('../_lib/security'); const {method,jsonBody}=require('../_lib/http');
module.exports=async(req,res)=>{if(!method(req,res,['POST'])||!requireAdmin(req,res))return;try{const pin=String(jsonBody(req).newPin||'');if(!/^\d{6,12}$/.test(pin))return res.status(400).json({ok:false,error:'PIN baru harus 6–12 digit.'});const salt=crypto.randomBytes(16).toString('hex');const hash=crypto.scryptSync(pin,salt,64).toString('hex');const pinHash=`scrypt$${salt}$${hash}`;clearSession(res);res.status(200).json({ok:true,pinHash,notice:'Salin pinHash ke Environment Variables Vercel sebagai ADMIN_PIN_HASH, lalu deploy ulang.'});}catch(e){res.status(500).json({ok:false,error:'PIN tidak dapat diperbarui.'});}};
```


## `api/admin/export.js`

```javascript
const {gasGet}=require('../_lib/gas'); const {requireAdmin}=require('../_lib/security'); const {method}=require('../_lib/http');
module.exports=async(req,res)=>{if(!method(req,res,['GET'])||!requireAdmin(req,res))return;try{res.status(200).json(await gasGet('export'));}catch(e){res.status(502).json({ok:false,error:'Export gagal dimuat.'});}};
```


## `api/admin/login.js`

```javascript
const crypto=require('node:crypto'); const {verifyPin,createSession,setSession,securityHeaders}=require('../_lib/security'); const {gasPost}=require('../_lib/gas'); const {method,jsonBody}=require('../_lib/http');
module.exports=async(req,res)=>{if(!method(req,res,['POST']))return;try{const b=jsonBody(req);const pin=String(b.pin||'');if(!/^\d{6,12}$/.test(pin))return res.status(400).json({ok:false,error:'PIN harus 6–12 digit.'});const ip=String(req.headers['x-forwarded-for']||'unknown').split(',')[0].trim();const ipHash=crypto.createHash('sha256').update(ip).digest('hex').slice(0,32);const gate=await gasPost({type:'auth_rate_limit',ipHash});if(gate.blocked)return res.status(429).json({ok:false,error:'Terlalu banyak percobaan. Coba lagi dalam 15 menit.'});if(!verifyPin(pin))return res.status(401).json({ok:false,error:'PIN salah.'});await gasPost({type:'auth_rate_reset',ipHash});setSession(res,createSession());return res.status(200).json({ok:true});}catch(e){return res.status(500).json({ok:false,error:'Autentikasi belum siap. Periksa konfigurasi server.'});}};
```


## `api/admin/logout.js`

```javascript
const {clearSession}=require('../_lib/security'); const {method}=require('../_lib/http');
module.exports=(req,res)=>{if(!method(req,res,['POST']))return;clearSession(res);res.status(200).json({ok:true});};
```


## `api/admin/reset-pc.js`

```javascript
const {gasPost}=require('../_lib/gas'); const {requireAdmin}=require('../_lib/security'); const {method}=require('../_lib/http');
module.exports=async(req,res)=>{if(!method(req,res,['POST'])||!requireAdmin(req,res))return;try{res.status(200).json(await gasPost({type:'reset_pc'}));}catch(e){res.status(502).json({ok:false,error:'Reset PC gagal.'});}};
```


## `api/admin/stats.js`

```javascript
const {gasGet}=require('../_lib/gas'); const {requireAdmin}=require('../_lib/security'); const {method}=require('../_lib/http');
module.exports=async(req,res)=>{if(!method(req,res,['GET'])||!requireAdmin(req,res))return;try{res.status(200).json(await gasGet('stats'));}catch(e){res.status(502).json({ok:false,error:'Statistik tidak dapat dimuat.'});}};
```


## `api/public/pc-status.js`

```javascript
const { gasGet } = require('../_lib/gas'); const { method } = require('../_lib/http');
module.exports = async (req,res)=>{ if(!method(req,res,['GET']))return; try{res.status(200).json(await gasGet('pcStatus'));}catch(e){res.status(502).json({ok:false,error:'Status PC tidak dapat dimuat.'});} };
```


## `api/visit.js`

```javascript
const crypto = require('node:crypto'); const { gasPost } = require('./_lib/gas'); const { method, jsonBody } = require('./_lib/http');
module.exports = async (req,res)=>{ if(!method(req,res,['POST']))return; try{
 const b=jsonBody(req); const type=String(b.type||'');
 if(!['start','end','pc_heartbeat'].includes(type)) return res.status(400).json({ok:false,error:'Jenis request tidak valid.'});
 if(type==='start'){
  const ip=String(req.headers['x-forwarded-for']||'unknown').split(',')[0].trim();
  const ipHash=crypto.createHash('sha256').update(ip).digest('hex').slice(0,32);
  const limit=await gasPost({type:'visit_rate_limit',ipHash});
  if(limit.blocked) return res.status(429).json({ok:false,error:'Terlalu banyak pengiriman dari jaringan ini. Coba lagi sebentar.'});
  if(!/^S-[A-Za-z0-9-]{8,80}$/.test(String(b.sessionId||''))) return res.status(400).json({ok:false,error:'ID sesi tidak valid.'});
  if(String(b.nama||'').trim().length<2 || String(b.nama||'').length>60) return res.status(400).json({ok:false,error:'Nama harus 2–60 karakter.'});
  if(!/^[A-Z0-9 /-]{2,24}$/i.test(String(b.kelas||''))) return res.status(400).json({ok:false,error:'Kelas tidak valid.'});
  if(String(b.tujuan||'').trim().length<2 || String(b.tujuan||'').length>100) return res.status(400).json({ok:false,error:'Tujuan tidak valid.'});
  if(!/^PC-(0[1-9]|[1-3][0-9]|4[0-4])$/.test(String(b.pcId||''))) return res.status(400).json({ok:false,error:'Pilihan PC tidak valid.'});
  b.nama=String(b.nama).trim(); b.kelas=String(b.kelas).trim(); b.tujuan=String(b.tujuan).trim();
 }
 if((type==='end' || type==='pc_heartbeat') && (!/^S-[A-Za-z0-9-]{8,80}$/.test(String(b.sessionId||'')) || !/^PC-(0[1-9]|[1-3][0-9]|4[0-4])$/.test(String(b.pcId||'')))) return res.status(400).json({ok:false,error:'Data sesi tidak valid.'});
 const data=await gasPost(b); res.status(200).json(data);
 }catch(e){res.status(502).json({ok:false,error:e.message||'Permintaan gagal diproses.'});} };
```


## `main.gs`

```javascript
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
```


## `package.json`

```json
{
  "name": "siklab-secure",
  "version": "2.0.0",
  "private": true,
  "description": "SikLab modular web application for Vercel",
  "engines": {
    "node": ">=20"
  },
  "scripts": {
    "dev": "vercel dev",
    "check": "node scripts/check.js",
    "hash-pin": "node scripts/hash-pin.js",
    "qr": "node scripts/make-qr.js",
    "set-domain": "node scripts/set-domain.js"
  },
  "dependencies": {
    "qrcode": "^1.5.4"
  }
}
```


## `public/api-client.js`

```javascript
async function apiRequest(url, options = {}) {
  const response = await fetch(url, { cache: 'no-store', credentials: 'same-origin', ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({ ok: false, error: 'Respons server tidak valid.' }));
  if (!response.ok || data?.ok === false) throw new Error(data?.error || `HTTP ${response.status}`);
  return { ok: true, status: response.status, json: async () => data, data };
}
function apiGet(action) { const route = action === 'pcStatus' ? 'pc-status' : action; return apiRequest(`/api/public/${route}`); }
function apiPost(payload) { return apiRequest('/api/visit', { method: 'POST', body: JSON.stringify(payload) }); }
async function adminApi(url, options = {}) {
  const response = await apiRequest(url, { ...options, method: options.method || 'GET' });
  return response;
}
```


## `public/config.js`

```javascript
window.SIKLAB_CONFIG = Object.freeze({ pcCount: 44, cooldownMs: 60000, appName: 'SikLab', version: '2.0.0' });
```


## `public/favicon.svg`

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="2" y="2" width="60" height="60" rx="12" fill="#f2c94c" stroke="#111" stroke-width="4"/><path d="M12 31c2-13 12-20 20-20s18 7 20 20H12Z" fill="#e85d2f" stroke="#111" stroke-width="3"/><path d="M26 31v19h12V31" fill="#fff" stroke="#111" stroke-width="3"/><circle cx="25" cy="24" r="3" fill="#fff"/><circle cx="40" cy="19" r="3" fill="#fff"/></svg>
```


## `public/index.html`

```html
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SikLab — Sistem Informasi Kunjungan Laboratorium</title>
<meta name="description" content="SikLab membantu pencatatan kunjungan laboratorium komputer, pemantauan status PC, dan administrasi lab secara terstruktur.">
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#f2c94c">
<meta property="og:type" content="website">
<meta property="og:title" content="SikLab — Sistem Informasi Kunjungan Laboratorium">
<meta property="og:description" content="Pencatatan kunjungan dan pemantauan status PC laboratorium komputer.">
<meta property="og:site_name" content="SikLab">
<meta name="twitter:card" content="summary">
<link rel="canonical" href="https://siklab-three.vercel.app/">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Public+Sans:wght@400;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles.css">

</head>
<body>
<main>
  <header>
    <h1>Daftar Pengunjung</h1>
    <div class="header-right">
      <div class="meta-badge" id="clock" aria-label="Jam sistem">--:--:--</div>
      <button class="menu-btn" id="menuBtn" aria-label="Menu">⋯</button>
    </div>
  </header>

  <div class="menu-popover" id="menuPopover">
    <button data-action="stats">Statistik</button>
    <button data-action="admin">Admin</button>
  </div>

  <section class="page active" id="pageForm" aria-label="Formulir kunjungan">
    <div class="page-inner">
      <div class="mascot-box">
        <div class="mascot-pals">
          <div class="mascot-stage" data-mascot id="robotStage" title="Klik aku!"></div>
          <div class="mushroom-stage" data-mushroom id="mushroomStage" title="Klik Momo!"></div>
        </div>
        <div class="mascot-text" id="mascotSpeech" aria-live="polite">Halo! Isi datamu sebelum masuk lab.</div>
      </div>

      <form id="f" autocomplete="off" novalidate>
        <div class="row-fields">
          <div class="field-group"><label for="tgl">Tanggal</label><input id="tgl" readonly tabindex="-1" placeholder="Tanggal"></div>
          <div class="field-group"><label for="jam">Jam</label><input id="jam" readonly tabindex="-1" placeholder="Jam"></div>
        </div>
        <div class="field-group"><label for="inputNama">Nama Lengkap</label><input name="nama" id="inputNama" required maxlength="60" placeholder="Nama sesuai presensi"></div>
        <div class="row-fields">
          <div class="field-group"><label for="inputKelas">Kelas</label><select name="kelas" id="inputKelas" required><option value="">Pilih kelas</option></select></div>
          <div class="field-group"><label for="inputTujuan">Tujuan</label><select name="tujuan" id="inputTujuan" required><option value="">Pilih tujuan</option><option>Pembelajaran</option><option>Praktik / Tugas</option><option>Ujian</option><option>Ekskul</option><option>Mengerjakan Proyek</option><option>Lainnya</option></select></div>
        </div>
        <div class="field-group">
          <label for="inputPc">Pilih PC</label>
          <select name="pc" id="inputPc" required><option value="">Pilih PC</option></select>
          <div class="pc-hint" id="pcHint">Memuat status PC...</div>
        </div>
        <div id="lain-wrap"><div class="inner"><div class="field-group" style="padding-top:2px;"><label for="inputLain">Tujuan Lainnya</label><input name="tujuan_lain" id="inputLain" maxlength="80" placeholder="Jelaskan secara ringkas"></div></div></div>
        <input class="hp" name="website" tabindex="-1" aria-hidden="true" autocomplete="off">
        <button id="btn" class="action-btn" type="submit">Kirim Kehadiran</button>
        <div id="msg" role="status" aria-live="polite"></div>
      </form>
    </div>
  </section>

  <section class="page" id="pageSession" aria-label="Sesi aktif">
    <div class="page-inner">
      <div class="session-header">
        <div class="mascot-pals">
          <div class="mascot-stage" data-mascot style="cursor:default;"></div>
        </div>
        <div class="session-info"><h2 class="session-name" id="sesName">—</h2><div class="session-class" id="sesClass">—</div></div>
      </div>
      <div class="timer-display" aria-label="Durasi sesi"><span class="timer-label">DURASI SESI</span><span class="timer-value" id="timerValue">00:00:00</span></div>
      <div class="session-meta">
        <div class="meta-card"><div class="k">PC</div><div class="v" id="sesPc">—</div></div>
        <div class="meta-card"><div class="k">Mulai</div><div class="v" id="sesMulai">—</div></div>
        <div class="meta-card" style="grid-column:1/-1"><div class="k">Tujuan</div><div class="v" id="sesTujuan">—</div></div>
      </div>
      <button id="btnEnd" class="action-btn" type="button">Akhiri Sesi</button>
    </div>
  </section>

  <div class="toolbar">
    <div class="conn-status"><span class="conn-dot" id="connDot"></span><span id="connText">STATUS: <span id="connState">ONLINE</span> | KUNJUNGAN #<span class="badge-flip" id="visitCount">1</span></span></div>
    <button type="button" class="history-toggle" id="toggleHistory" aria-expanded="false">Riwayat [0]</button>
  </div>

  <div class="history-panel-wrap" id="histWrap"><div class="inner"><div class="history-panel"><div class="history-head"><h3>Log Perangkat Ini</h3><button type="button" class="small-btn danger" id="clearHistBtn">Hapus</button></div><div id="historyList">Belum ada riwayat tercatat.</div></div></div></div>
</main>

<button class="pc-toggle" id="pcToggle" aria-expanded="false" aria-label="Buka status PC lab"><span class="pc-toggle-arrow" aria-hidden="true">◀</span><span>PC</span></button>
<aside class="pc-panel" id="pcPanel" aria-hidden="true" aria-label="Status PC lab">
  <div class="pc-panel-head"><h3>Status PC Lab</h3><button id="pcClose" aria-label="Tutup panel">×</button></div>
  <div class="pc-panel-body"><div class="pc-grid" id="pcGrid"><div class="pc-loading">Memuat...</div></div></div>
  <div class="pc-panel-foot"><span class="pc-legend-item"><span class="pc-dot active"></span>Terpakai</span><span class="pc-legend-item"><span class="pc-dot idle"></span>Kosong</span><span class="pc-legend-item"><span class="pc-dot offline"></span>Offline</span><button id="pcRefresh" class="pc-refresh">Refresh</button></div>
</aside>

<!-- ===== ROBOT TEMPLATE (CUTE) ===== -->
<template id="mascotTpl">
  <svg class="mascot-svg" viewBox="0 0 130 130" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <g class="mascot-bob">
      <g class="mascot-tilt">
        <g class="mascot-antenna">
          <line x1="65" y1="38" x2="65" y2="18" stroke="#111" stroke-width="4" stroke-linecap="round"/>
          <circle cx="65" cy="14" r="7" fill="#f2c94c" stroke="#111" stroke-width="3"/>
          <circle cx="62.5" cy="11.5" r="2" fill="#fff" opacity=".85"/>
        </g>
        <rect class="mascot-arm mascot-arm-l" x="14" y="56" width="12" height="30" rx="6" fill="#c94a1f" stroke="#111" stroke-width="3"/>
        <rect class="mascot-arm mascot-arm-r" x="104" y="56" width="12" height="30" rx="6" fill="#c94a1f" stroke="#111" stroke-width="3"/>
        <rect x="25" y="38" width="80" height="64" rx="14" fill="#e85d2f" stroke="#111" stroke-width="4"/>
        <rect x="32" y="46" width="66" height="42" rx="8" fill="#f5e9d4" stroke="#111" stroke-width="3"/>
        <circle cx="37" cy="79" r="5" fill="#ff8c72" opacity=".55"/>
        <circle cx="93" cy="79" r="5" fill="#ff8c72" opacity=".55"/>
        <line class="brow brow-l" x1="46" y1="55" x2="60" y2="55" stroke="#111" stroke-width="2.5" stroke-linecap="round"/>
        <line class="brow brow-r" x1="70" y1="55" x2="84" y2="55" stroke="#111" stroke-width="2.5" stroke-linecap="round"/>
        <g class="eye-normal">
          <ellipse cx="53" cy="66" rx="5.5" ry="6.5" fill="#111"/>
          <ellipse cx="55" cy="63.5" rx="2" ry="2" fill="#fff"/>
          <ellipse cx="51.5" cy="68.5" rx="1" ry="1" fill="#fff"/>
          <g class="eye-right-shape">
            <ellipse cx="75" cy="66" rx="7" ry="8" fill="#111"/>
            <ellipse cx="77" cy="62.5" rx="2.5" ry="2.5" fill="#fff"/>
            <ellipse cx="73" cy="69" rx="1.4" ry="1.4" fill="#fff"/>
          </g>
        </g>
        <g class="eye-happy" opacity="0">
          <path d="M 47 66 Q 53 59 59 66" stroke="#111" stroke-width="3.5" fill="none" stroke-linecap="round"/>
          <path d="M 67 66 Q 75 56 83 66" stroke="#111" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        </g>
        <g class="eye-confused" opacity="0">
          <ellipse cx="53" cy="66" rx="6.5" ry="7" fill="#111"/>
          <ellipse cx="75" cy="66" rx="4" ry="5" fill="#111"/>
        </g>
        <g class="eye-session" opacity="0">
          <path d="M 47 66 L 59 66" stroke="#111" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M 67 66 L 83 66" stroke="#111" stroke-width="3.5" stroke-linecap="round"/>
        </g>
        <g class="eye-sleepy" opacity="0">
          <path d="M 47 67 Q 53 63 59 67" stroke="#111" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path d="M 69 67 Q 75 63 81 67" stroke="#111" stroke-width="3" fill="none" stroke-linecap="round"/>
        </g>
        <g class="eye-angry" opacity="0">
          <ellipse cx="53" cy="68" rx="4" ry="4.5" fill="#111"/>
          <ellipse cx="76" cy="68" rx="5" ry="5.5" fill="#111"/>
        </g>
        <g class="eye-dizzy" opacity="0">
          <path d="M 47 61 L 59 71 M 47 71 L 59 61" stroke="#111" stroke-width="2.8" stroke-linecap="round"/>
          <path d="M 69 61 L 81 71 M 69 71 L 81 61" stroke="#111" stroke-width="2.8" stroke-linecap="round"/>
        </g>
        <g class="eye-sad" opacity="0">
          <ellipse cx="53" cy="68" rx="5.5" ry="6" fill="#111"/>
          <ellipse cx="55" cy="66" rx="2" ry="2" fill="#fff"/>
          <ellipse cx="75" cy="68" rx="6.5" ry="7" fill="#111"/>
          <ellipse cx="77" cy="66" rx="2.3" ry="2.3" fill="#fff"/>
          <ellipse cx="46" cy="76" rx="1.5" ry="2.5" fill="#5b8dff" opacity=".8"/>
        </g>
        <g class="eye-excited" opacity="0">
          <path d="M 53 58 L 54.5 63 L 60 63.5 L 55.5 66.5 L 57 72 L 53 68.5 L 49 72 L 50.5 66.5 L 46 63.5 L 51.5 63 Z" fill="#f2c94c" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/>
          <path d="M 75 58 L 76.5 63 L 82 63.5 L 77.5 66.5 L 79 72 L 75 68.5 L 71 72 L 72.5 66.5 L 68 63.5 L 73.5 63 Z" fill="#f2c94c" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/>
        </g>
        <path class="mascot-mouth" d="M 60 77 Q 65 81 70 77" stroke="#111" stroke-width="2.8" fill="none" stroke-linecap="round"/>
        <path class="mascot-tongue" d="M 62 80 Q 63.5 86 66 80 Q 67 83 65 87 Q 62.5 87 61 84 Z" fill="#e85d2f" stroke="#111" stroke-width="1.5"/>
        <rect x="42" y="100" width="13" height="9" rx="3" fill="#111"/>
        <rect x="75" y="100" width="13" height="9" rx="3" fill="#111"/>
      </g>
    </g>
    <g class="thumb-up" opacity="0">
      <rect x="107" y="68" width="14" height="22" rx="6" fill="#f2c94c" stroke="#111" stroke-width="3"/>
      <rect x="110" y="58" width="8" height="12" rx="4" fill="#f2c94c" stroke="#111" stroke-width="3"/>
    </g>
  </svg>
</template>

<!-- ===== MUSHROOM TEMPLATE (MOMO) ===== -->
<template id="mushroomTpl">
  <svg class="mushroom-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <g class="mush-bob">
      <g class="mush-tilt">
        <rect x="38" y="80" width="9" height="12" rx="3" fill="#111"/>
        <rect x="53" y="80" width="9" height="12" rx="3" fill="#111"/>
        <rect x="31" y="52" width="38" height="34" rx="14" fill="#f5e9d4" stroke="#111" stroke-width="3"/>
        <g class="mush-eye">
          <circle cx="44" cy="66" r="2.8" fill="#111"/>
          <circle cx="56" cy="66" r="2.8" fill="#111"/>
        </g>
        <g class="mush-eye-happy" opacity="0">
          <path d="M 41 67 Q 44 64 47 67" stroke="#111" stroke-width="2.5" fill="none" stroke-linecap="round"/>
          <path d="M 53 67 Q 56 64 59 67" stroke="#111" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        </g>
        <g class="mush-eye-wide" opacity="0">
          <circle cx="44" cy="66" r="4" fill="#111"/>
          <circle cx="45" cy="65" r="1.2" fill="#fff"/>
          <circle cx="56" cy="66" r="4" fill="#111"/>
          <circle cx="57" cy="65" r="1.2" fill="#fff"/>
        </g>
        <g class="mush-eye-mischief" opacity="0">
          <path d="M 41 66 Q 44 63 47 66" stroke="#111" stroke-width="2.5" fill="none" stroke-linecap="round"/>
          <circle cx="56" cy="66" r="2.8" fill="#111"/>
        </g>
        <g class="mush-eye-sleepy" opacity="0">
          <path d="M 41 66 Q 44 64 47 66" stroke="#111" stroke-width="2" fill="none" stroke-linecap="round"/>
          <path d="M 53 66 Q 56 64 59 66" stroke="#111" stroke-width="2" fill="none" stroke-linecap="round"/>
        </g>
        <circle cx="40" cy="71" r="2.5" fill="#ff8c72" opacity=".6"/>
        <circle cx="60" cy="71" r="2.5" fill="#ff8c72" opacity=".6"/>
        <path class="mush-mouth" d="M 46 72 Q 50 75 54 72" stroke="#111" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <rect class="mush-arm mush-arm-l" x="20" y="60" width="13" height="7" rx="3.5" fill="#f5e9d4" stroke="#111" stroke-width="2.5"/>
        <rect class="mush-arm mush-arm-r" x="67" y="60" width="13" height="7" rx="3.5" fill="#f5e9d4" stroke="#111" stroke-width="2.5"/>
        <g class="mush-cap">
          <ellipse cx="50" cy="42" rx="38" ry="26" fill="#d94435" stroke="#111" stroke-width="3.5"/>
          <ellipse cx="38" cy="32" rx="6" ry="5" fill="#fff" stroke="#111" stroke-width="1.5"/>
          <ellipse cx="60" cy="30" rx="7" ry="6" fill="#fff" stroke="#111" stroke-width="1.5"/>
          <ellipse cx="50" cy="46" rx="5" ry="4" fill="#fff" stroke="#111" stroke-width="1.5"/>
          <ellipse cx="28" cy="42" rx="4" ry="3.5" fill="#fff" stroke="#111" stroke-width="1.5"/>
          <ellipse cx="72" cy="42" rx="4" ry="3.5" fill="#fff" stroke="#111" stroke-width="1.5"/>
          <ellipse cx="34" cy="26" rx="4" ry="2.5" fill="#fff" opacity=".55"/>
        </g>
      </g>
    </g>
  </svg>
</template>

<!-- ===== MODALS ===== -->
<div class="modal-backdrop" id="checklistModal" role="dialog" aria-modal="true" aria-label="Konfirmasi akhir sesi">
  <div class="modal-card">
    <div class="modal-progress" id="modalProgress"><div class="dot active"></div><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>
    <div class="modal-step-wrap" id="modalSteps">
      <div class="modal-step active" data-step="0"><h2>Simpan Pekerjaan</h2><p>Apakah semua pekerjaanmu sudah disimpan?</p><div class="modal-actions"><button type="button" class="action-btn secondary" data-act="close">Belum, kembali</button><button type="button" class="action-btn" data-act="next">Ya, sudah</button></div></div>
      <div class="modal-step" data-step="1"><h2>Matikan Komputer</h2><p>Apakah komputer sudah dimatikan?</p><p style="font-size:12px">Instruksi: tekan <span class="mono-tip">Win + X</span>, lalu <span class="mono-tip">U</span>, lalu <span class="mono-tip">U</span> lagi.</p><div class="modal-actions"><button type="button" class="action-btn secondary" data-act="close">Belum, kembali</button><button type="button" class="action-btn" data-act="next">Sudah dimatikan</button></div></div>
      <div class="modal-step" data-step="2"><h2>Rapikan Meja</h2><p>Apakah meja, keyboard, dan mouse sudah dirapikan?</p><div class="modal-actions"><button type="button" class="action-btn secondary" data-act="close">Belum</button><button type="button" class="action-btn" data-act="next">Ya, sudah rapi</button></div></div>
      <div class="modal-step" data-step="3"><h2>Ringkasan Sesi</h2><div class="summary" id="sessionSummary"></div><div class="modal-actions"><button type="button" class="action-btn secondary" data-act="close">Batal</button><button type="button" class="action-btn" data-act="confirm">Ya, akhiri sesi</button></div></div>
    </div>
  </div>
</div>

<div class="modal-backdrop" id="statsModal" role="dialog" aria-modal="true" aria-label="Statistik lab">
  <div class="modal-card"><div class="modal-head"><h2>Statistik Lab</h2><button class="modal-close-btn" data-close="statsModal">×</button></div><div id="statsContent"><div class="pc-loading">Memuat statistik...</div></div></div>
</div>

<div class="modal-backdrop" id="pinModal" role="dialog" aria-modal="true" aria-label="Login admin">
  <div class="modal-card" style="max-width:340px">
    <div class="modal-head"><h2>Akses Admin</h2><button class="modal-close-btn" data-close="pinModal">×</button></div>
    <p style="font-size:13px;color:var(--muted);margin:0 0 10px">Masukkan PIN admin.</p>
    <input type="password" id="pinInput" class="pin-input" maxlength="12" inputmode="numeric" placeholder="••••" autocomplete="off">
    <div id="pinError" style="color:var(--err);font-size:11px;font-weight:700;min-height:16px;margin-top:6px"></div>
    <div class="modal-actions"><button type="button" class="action-btn secondary" data-close="pinModal">Batal</button><button type="button" class="action-btn" id="pinSubmitBtn">Masuk</button></div>
  </div>
</div>

<div class="modal-backdrop" id="adminModal" role="dialog" aria-modal="true" aria-label="Dashboard admin">
  <div class="modal-card">
    <div class="modal-head"><h2>Dashboard Admin</h2><button class="modal-close-btn" data-close="adminModal">×</button></div>
    <div class="admin-tabs"><button type="button" class="admin-tab active" data-tab="export">Export</button><button type="button" class="admin-tab" data-tab="manage">Kelola</button><button type="button" class="admin-tab" data-tab="danger">Bahaya</button></div>
    <div class="admin-content active" data-content="export"><p>Download semua data kunjungan dari spreadsheet sebagai CSV.</p><button type="button" id="exportCsvBtn" style="width:100%;padding:12px">Download CSV</button><div id="exportStatus" style="margin-top:10px;font-size:12px;font-weight:600;text-align:center"></div></div>
    <div class="admin-content" data-content="manage">
      <div class="admin-action"><label for="newPin">Ubah PIN Admin (6–12 digit)</label><input type="password" id="newPin" maxlength="12" inputmode="numeric" placeholder="PIN baru"><button type="button" id="savePinBtn">Simpan PIN</button></div>
      <div class="admin-action"><label>Reset Status PC</label><p style="margin:0 0 8px">Tandai semua PC sebagai kosong (idle).</p><button type="button" id="resetPcBtn">Reset Semua PC</button></div>
      <div id="manageStatus" style="font-size:12px;font-weight:600;min-height:16px;margin-top:8px"></div>
    </div>
    <div class="admin-content" data-content="danger"><p>Hati-hati. Tindakan ini tidak bisa dibatalkan.</p><div class="admin-action"><button type="button" class="danger" id="adminClearHistBtn" style="width:100%;margin-bottom:8px">Hapus riwayat perangkat ini</button><button type="button" class="danger" id="adminClearAllBtn" style="width:100%">Hapus semua data lokal</button></div><div id="dangerStatus" style="font-size:12px;font-weight:600;min-height:16px;margin-top:8px"></div></div>
  </div>
</div>

<script src="/config.js"></script>
<script src="/api-client.js"></script>
<script src="/js/00-core.js" defer></script>
<script src="/js/00-bootstrap.js" defer></script>
<script src="/js/01-mascots.js" defer></script>
<script src="/js/02-activity.js" defer></script>
<script src="/js/03-form-data.js" defer></script>
<script src="/js/04-attendance.js" defer></script>
<script src="/js/05-session.js" defer></script>
<script src="/js/06-pc-panel.js" defer></script>
<script src="/js/07-admin.js" defer></script>
<script src="/js/08-ui-effects.js" defer></script>
</body>
</html>
```


## `public/js/00-bootstrap.js`

```javascript
'use strict';

// ===== KUNCI SCENE DIRECTOR (agar adegan tidak tabrakan) =====
let directorBusy = false;
let lastSceneAt = Date.now();

const $ = id => document.getElementById(id);
const f = $('f'), msg = $('msg'), btn = $('btn'), sel = $('inputKelas');
const pcSel = $('inputPc'), pcHint = $('pcHint'), speech = $('mascotSpeech');
const pageForm = $('pageForm'), pageSession = $('pageSession');
const timerValue = $('timerValue'), sesName = $('sesName'), sesClass = $('sesClass');
const sesTujuan = $('sesTujuan'), sesPc = $('sesPc'), sesMulai = $('sesMulai');
const lainWrap = $('lain-wrap'), inputLain = $('inputLain');
const modal = $('checklistModal'), modalProgress = $('modalProgress');
const modalSteps = $('modalSteps'), sessionSummary = $('sessionSummary');
const menuBtn = $('menuBtn'), menuPopover = $('menuPopover');
const statsModal = $('statsModal'), statsContent = $('statsContent');
const pinModal = $('pinModal'), pinInput = $('pinInput'), pinError = $('pinError'), adminModal = $('adminModal');
const robotStage = $('robotStage'), mushroomStage = $('mushroomStage');

// ============ MOUNT ============
function mountAll(){
  const robotTpl = $('mascotTpl');
  const mushTpl = $('mushroomTpl');
  document.querySelectorAll('[data-mascot]').forEach(s => {
    if (!s.firstElementChild) s.appendChild(robotTpl.content.cloneNode(true));
  });
  document.querySelectorAll('[data-mushroom]').forEach(s => {
    if (!s.firstElementChild) s.appendChild(mushTpl.content.cloneNode(true));
  });
}
mountAll();

// ============ ROBOT MOOD ============
const ROBOT_EYES = ['normal','happy','confused','session','sleepy','angry','dizzy','sad','excited'];
const ROBOT_MAP = {
  'normal':'normal','idle':'normal','focus':'normal','sending':'normal',
  'happy':'happy','success':'happy','confused':'confused','error':'confused',
  'session':'session','sleepy':'sleepy','angry':'angry','dizzy':'dizzy','sad':'sad','excited':'excited',
  'cool':'session','sassy':'happy'
};
const ROBOT_MOUTH = {
  'normal':'M 60 77 Q 65 81 70 77',
  'happy':'M 57 76 Q 65 86 73 76',
  'sad':'M 60 81 Q 65 76 70 81',
  'angry':'M 58 81 Q 65 76 72 81',
  'sleepy':'M 62 79 Q 65 80 68 79',
  'excited':'M 57 74 Q 65 88 73 74',
  'dizzy':'M 57 78 Q 61 75 65 78 Q 69 81 73 78',
  'session':'M 60 79 Q 65 80 70 79',
  'confused':'M 58 78 L 62 80 L 66 78 L 70 80'
};

function setRobotMood(root, mood){
  if (!root) return;
  const active = ROBOT_MAP[mood] || 'normal';
  ROBOT_EYES.forEach(m => {
    const g = root.querySelector('.eye-' + m);
    if (g) g.style.opacity = (m === active) ? '1' : '0';
  });
  const rightEye = root.querySelector('.eye-right-shape');
  if (rightEye) rightEye.style.transform = (mood === 'focus') ? 'scale(1.15)' : '';
  const mouth = root.querySelector('.mascot-mouth');
  if (mouth) mouth.setAttribute('d', ROBOT_MOUTH[active] || ROBOT_MOUTH.normal);
  const tongue = root.querySelector('.mascot-tongue');
  if (tongue) tongue.style.opacity = (mood === 'sassy') ? '1' : '0';
  const browL = root.querySelector('.brow-l'), browR = root.querySelector('.brow-r');
  if (browL && browR) {
    if (active === 'angry') { browL.setAttribute('y1','54'); browL.setAttribute('y2','58'); browR.setAttribute('y1','58'); browR.setAttribute('y2','54'); }
    else if (active === 'sad') { browL.setAttribute('y1','58'); browL.setAttribute('y2','54'); browR.setAttribute('y1','54'); browR.setAttribute('y2','58'); }
    else if (active === 'confused') { browL.setAttribute('y1','55'); browL.setAttribute('y2','53'); browR.setAttribute('y1','56'); browR.setAttribute('y2','56'); }
    else if (active === 'excited') { browL.setAttribute('y1','52'); browL.setAttribute('y2','52'); browR.setAttribute('y1','52'); browR.setAttribute('y2','52'); }
    else { browL.setAttribute('y1','56'); browL.setAttribute('y2','56'); browR.setAttribute('y1','56'); browR.setAttribute('y2','56'); }
  }
  if ((active === 'confused' || active === 'angry') && !reduceMotion()) {
    root.animate([
      {transform:'translateX(0)'},{transform:'translateX(-4px)'},
      {transform:'translateX(4px)'},{transform:'translateX(-3px)'},
      {transform:'translateX(3px)'},{transform:'translateX(0)'}
    ], {duration:300, easing:'ease-out'});
  }
}

// ============ MUSHROOM MOOD ============
function setMushroomMood(root, mood){
  if (!root) return;
  const moodMap = {
    'normal':'eye','happy':'happy','mischief':'mischief','scared':'wide','float':'happy','sleepy':'sleepy','excited':'wide'
  };
  const active = moodMap[mood] || 'eye';
  ['eye','happy','wide','mischief','sleepy'].forEach(m => {
    const g = root.querySelector('.mush-eye-' + m);
    if (g) g.style.opacity = (m === active) ? '1' : '0';
  });
  const mouthMap = {
    'normal':'M 46 72 Q 50 75 54 72','happy':'M 44 71 Q 50 77 56 71',
    'mischief':'M 46 73 Q 50 74 54 71','scared':'M 48 73 Q 50 76 52 73',
    'float':'M 46 72 Q 50 75 54 72','sleepy':'M 47 72 Q 50 73 53 72','excited':'M 44 71 Q 50 78 56 71'
  };
  const mouth = root.querySelector('.mush-mouth');
  if (mouth) mouth.setAttribute('d', mouthMap[mood] || mouthMap.normal);
  const cap = root.querySelector('.mush-cap');
  if (cap) {
    if (mood === 'mischief') cap.animate([{transform:'rotate(0deg)'},{transform:'rotate(-8deg)'},{transform:'rotate(-4deg)'}], {duration:400, easing:EASE_OVER, fill:'forwards'});
    else if (mood === 'scared') cap.animate([{transform:'rotate(0deg)'},{transform:'rotate(0deg) translateY(-2px)'},{transform:'rotate(0deg)'}], {duration:600, easing:'ease-in-out'});
    else cap.animate([{transform:'rotate(0deg)'}], {duration:200, fill:'forwards'});
  }
}
```


## `public/js/00-core.js`

```javascript
'use strict';

const COOLDOWN_MS = window.SIKLAB_CONFIG.cooldownMs;
const PC_COUNT = window.SIKLAB_CONFIG.pcCount;
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
const EASE_OVER = 'cubic-bezier(0.34, 1.56, 0.64, 1)';
const EASE_IN = 'cubic-bezier(0.55, 0, 1, 0.45)';
const EASE_IO = 'cubic-bezier(0.4, 0, 0.2, 1)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pickRandom = arr => arr[Math.floor(Math.random() * arr.length)];
```


## `public/js/01-mascots.js`

```javascript
'use strict';

// ============ SPEECH (typewriter anti-tabrakan) ============
let speechToken = 0;
let speechSwapTimer = null;
let speechTypingTimer = null;
let speechEpoch = 0;

function stopSpeechTimers(){
  clearTimeout(speechSwapTimer);
  clearTimeout(speechTypingTimer);
  speechSwapTimer = null;
  speechTypingTimer = null;
}

function setSpeech(text, instant){
  if (!speech) return;
  const token = ++speechToken;
  stopSpeechTimers();
  speech.classList.add('fading');

  speechSwapTimer = setTimeout(() => {
    if (token !== speechToken) return;
    speech.classList.remove('fading');

    if (instant || reduceMotion()) {
      speech.textContent = text;
      return;
    }

    speech.textContent = '';
    let i = 0;
    const speed = text.length > 40 ? 16 : 24;

    const typeNext = () => {
      if (token !== speechToken) return;
      if (i >= text.length) {
        speech.textContent = text;
        return;
      }
      speech.textContent += text.charAt(i);
      i++;
      speechTypingTimer = setTimeout(typeNext, speed);
    };

    typeNext();
  }, 120);
}

let sayTimer = null;
let lastUserActivityAt = Date.now();
function defaultIdleText(){
  let n = '';
  try { n = localStorage.getItem('lastNama') || ''; } catch(_){}
  if (n) return 'Halo ' + n + '! Siap belajar hari ini?';
  return 'Halo! Isi datamu sebelum masuk lab.';
}
function mascotSay(text, mood, duration){
  const root = pageForm.querySelector('.mascot-svg');
  if (mood && root) setRobotMood(root, mood);
  const epoch = ++speechEpoch;
  setSpeech(text);
  clearTimeout(sayTimer);
  if (duration) {
    sayTimer = setTimeout(() => {
      if (epoch !== speechEpoch) return;
      if (pageForm.classList.contains('active') && btn.dataset.sending !== '1' && btn.dataset.cooldown !== '1') {
        const root2 = pageForm.querySelector('.mascot-svg');
        if (root2) setRobotMood(root2, 'normal');
        setSpeech(defaultIdleText());
      }
    }, duration);
  }
}
function greetByTime(){
  const h = new Date().getHours();
  const pool = h < 11
    ? ['Selamat pagi! Semangat belajar hari ini.','Pagi! Jangan lupa sarapan ya.','Selamat pagi, siap belajar?']
    : h < 15
    ? ['Selamat siang! Jangan lupa istirahat siang.','Siang! Sudah makan?','Halo siang, semangat ya.']
    : h < 18
    ? ['Selamat sore! Masih semangat?','Sore! Gak kerasa udah sore aja.','Halo sore, ngapain aja tadi?']
    : ['Selamat malam! Jangan begadang ya.','Malam! Masih produktif? Bagus.','Halo malam, jangan lupa istirahat.'];
  let n = '';
  try { n = localStorage.getItem('lastNama') || ''; } catch(_){}
  const g = pickRandom(pool);
  if (n) return g + ' Hai ' + n + ', siap belajar?';
  return g + ' Aku KIK, asisten labmu. Isi data dulu ya.';
}
```


## `public/js/02-activity.js`

```javascript
'use strict';

// ============ ACTIVITY TRACK ============
function markActivity(){ lastUserActivityAt = Date.now(); }
['click','keydown','input','touchstart'].forEach(ev => document.addEventListener(ev, markActivity, {passive:true}));

// ============ ROBOT ACTIONS ============
async function actionWave(root){
  const arm = root.querySelector('.mascot-arm-r');
  if (!arm) return;
  setRobotMood(root, 'happy');
  await arm.animate([{transform:'rotate(0deg)'},{transform:'rotate(-95deg)'}], {duration:280, easing:EASE_OVER, fill:'forwards'}).finished;
  await arm.animate([
    {transform:'rotate(-95deg)'},{transform:'rotate(-115deg)'},{transform:'rotate(-75deg)'},
    {transform:'rotate(-115deg)'},{transform:'rotate(-75deg)'},{transform:'rotate(-115deg)'},{transform:'rotate(-95deg)'}
  ], {duration:900, easing:'ease-in-out', fill:'forwards'}).finished;
  await arm.animate([{transform:'rotate(-95deg)'},{transform:'rotate(5deg)'},{transform:'rotate(0deg)'}], {duration:320, easing:EASE_OVER, fill:'forwards'}).finished;
}
async function actionSpin(root){
  setRobotMood(root, 'dizzy');
  await root.animate([{transform:'rotate(0deg)'},{transform:'rotate(-30deg)'}], {duration:180, easing:'ease-in', fill:'forwards'}).finished;
  await root.animate([
    {transform:'rotate(-30deg) scale(1)'},{transform:'rotate(180deg) scale(1.08)'},
    {transform:'rotate(380deg) scale(0.95)'},{transform:'rotate(360deg) scale(1)'}
  ], {duration:900, easing:EASE_IO, fill:'forwards'}).finished;
}
async function actionJump(root){
  setRobotMood(root, 'excited');
  await root.animate([{transform:'translateY(0) scale(1,1)'},{transform:'translateY(6px) scale(1.15,0.85)'}], {duration:160, easing:'ease-out', fill:'forwards'}).finished;
  await root.animate([
    {transform:'translateY(6px) scale(1.15,0.85)'},{transform:'translateY(-38px) scale(0.85,1.2)', offset:0.6},{transform:'translateY(-32px) scale(1,1)'}
  ], {duration:360, easing:EASE_OVER, fill:'forwards'}).finished;
  await root.animate([{transform:'translateY(-32px) scale(1,1)'},{transform:'translateY(0) scale(1,1)'}], {duration:260, easing:'ease-in', fill:'forwards'}).finished;
  await root.animate([{transform:'translateY(0) scale(1,1)'},{transform:'translateY(4px) scale(1.18,0.82)'},{transform:'translateY(0) scale(1,1)'}], {duration:380, easing:EASE_OVER, fill:'forwards'}).finished;
}
async function actionShake(root){
  setRobotMood(root, 'angry');
  await root.animate([
    {transform:'translateX(0) rotate(0deg)'},{transform:'translateX(-8px) rotate(-5deg)'},{transform:'translateX(8px) rotate(5deg)'},
    {transform:'translateX(-6px) rotate(-4deg)'},{transform:'translateX(6px) rotate(4deg)'},{transform:'translateX(-3px) rotate(-2deg)'},
    {transform:'translateX(3px) rotate(2deg)'},{transform:'translateX(0) rotate(0deg)'}
  ], {duration:700, easing:'ease-in-out', fill:'forwards'}).finished;
}
async function actionDance(root){
  setRobotMood(root, 'happy');
  const armR = root.querySelector('.mascot-arm-r'), armL = root.querySelector('.mascot-arm-l');
  for (let c = 0; c < 2; c++) {
    await Promise.all([
      root.animate([{transform:'translateX(0) rotate(0deg)'},{transform:'translateX(-6px) rotate(-6deg)'},{transform:'translateX(6px) rotate(6deg)'},{transform:'translateX(0) rotate(0deg)'}], {duration:800, easing:'ease-in-out', fill:'forwards'}).finished,
      armR ? armR.animate([{transform:'rotate(0deg)'},{transform:'rotate(-60deg)'},{transform:'rotate(0deg)'},{transform:'rotate(-60deg)'},{transform:'rotate(0deg)'}], {duration:800, easing:'ease-in-out', fill:'forwards'}).finished : Promise.resolve(),
      armL ? armL.animate([{transform:'rotate(0deg)'},{transform:'rotate(60deg)'},{transform:'rotate(0deg)'},{transform:'rotate(60deg)'},{transform:'rotate(0deg)'}], {duration:800, easing:'ease-in-out', fill:'forwards'}).finished : Promise.resolve()
    ]);
  }
}
async function actionPoint(root){
  const arm = root.querySelector('.mascot-arm-r');
  if (!arm) return;
  setRobotMood(root, 'excited');
  await arm.animate([{transform:'rotate(0deg)'},{transform:'rotate(10deg)'},{transform:'rotate(-100deg)'}], {duration:340, easing:EASE_OVER, fill:'forwards'}).finished;
  await sleep(500);
  await arm.animate([{transform:'rotate(-100deg)'},{transform:'rotate(0deg)'}], {duration:280, easing:EASE_IN, fill:'forwards'}).finished;
}
async function actionFacepalm(root){
  const arm = root.querySelector('.mascot-arm-r');
  setRobotMood(root, 'sad');
  if (arm) {
    await arm.animate([{transform:'rotate(0deg)'},{transform:'rotate(-160deg)'}], {duration:350, easing:EASE_OVER, fill:'forwards'}).finished;
    const tilt = root.querySelector('.mascot-tilt');
    if (tilt) tilt.animate([{transform:'rotate(0deg)'},{transform:'rotate(8deg)'}], {duration:300, easing:'ease-out', fill:'forwards'});
    await sleep(800);
    await arm.animate([{transform:'rotate(-160deg)'},{transform:'rotate(0deg)'}], {duration:350, fill:'forwards'}).finished;
    if (tilt) tilt.animate([{transform:'rotate(8deg)'},{transform:'rotate(0deg)'}], {duration:300, fill:'forwards'});
  }
}
async function actionShrug(root){
  const armL = root.querySelector('.mascot-arm-l'), armR = root.querySelector('.mascot-arm-r');
  setRobotMood(root, 'confused');
  await Promise.all([
    armL ? armL.animate([{transform:'rotate(0deg)'},{transform:'rotate(70deg)'}], {duration:300, easing:EASE_OVER, fill:'forwards'}).finished : Promise.resolve(),
    armR ? armR.animate([{transform:'rotate(0deg)'},{transform:'rotate(-70deg)'}], {duration:300, easing:EASE_OVER, fill:'forwards'}).finished : Promise.resolve(),
    root.animate([{transform:'translateY(0)'},{transform:'translateY(-6px)'},{transform:'translateY(0)'}], {duration:300, easing:EASE_OVER, fill:'forwards'}).finished
  ]);
  await sleep(700);
  await Promise.all([
    armL ? armL.animate([{transform:'rotate(70deg)'},{transform:'rotate(0deg)'}], {duration:300, easing:'ease-out', fill:'forwards'}).finished : Promise.resolve(),
    armR ? armR.animate([{transform:'rotate(-70deg)'},{transform:'rotate(0deg)'}], {duration:300, easing:'ease-out', fill:'forwards'}).finished : Promise.resolve()
  ]);
}
async function actionSleep(root){
  setRobotMood(root, 'sleepy');
  const stage = root.closest('.mascot-stage');
  const tilt = root.querySelector('.mascot-tilt');
  if (tilt) tilt.animate([{transform:'rotate(0deg)'},{transform:'rotate(10deg)'}], {duration:800, easing:'ease-in', fill:'forwards'});
  if (stage) for (let i = 0; i < 3; i++) {
    await sleep(500);
    const z = document.createElement('div');
    z.className = 'zzz-bubble';
    z.textContent = 'z';
    z.style.right = (i * 8) + 'px';
    z.style.top = (i * 10) + 'px';
    stage.appendChild(z);
    setTimeout(() => z.remove(), 2000);
  }
  await sleep(1200);
  if (tilt) tilt.animate([{transform:'rotate(10deg)'},{transform:'rotate(-3deg)'},{transform:'rotate(0deg)'}], {duration:500, easing:EASE_OVER, fill:'forwards'});
  await sleep(400);
  setRobotMood(root, 'normal');
}
async function actionSassy(root){
  setRobotMood(root, 'sassy');
  const armL = root.querySelector('.mascot-arm-l'), armR = root.querySelector('.mascot-arm-r');
  await Promise.all([
    armL ? armL.animate([{transform:'rotate(0deg)'},{transform:'rotate(65deg)'}], {duration:300, easing:EASE_OVER, fill:'forwards'}).finished : Promise.resolve(),
    armR ? armR.animate([{transform:'rotate(0deg)'},{transform:'rotate(-65deg)'}], {duration:300, easing:EASE_OVER, fill:'forwards'}).finished : Promise.resolve(),
    root.animate([{transform:'rotate(0deg)'},{transform:'rotate(-8deg)'},{transform:'rotate(8deg)'},{transform:'rotate(-8deg)'},{transform:'rotate(0deg)'}], {duration:1200, easing:'ease-in-out', fill:'forwards'}).finished
  ]);
  await Promise.all([
    armL ? armL.animate([{transform:'rotate(65deg)'},{transform:'rotate(0deg)'}], {duration:300, easing:'ease-out', fill:'forwards'}).finished : Promise.resolve(),
    armR ? armR.animate([{transform:'rotate(-65deg)'},{transform:'rotate(0deg)'}], {duration:300, easing:'ease-out', fill:'forwards'}).finished : Promise.resolve()
  ]);
}
const ROBOT_ACTIONS = {wave:actionWave, spin:actionSpin, jump:actionJump, shake:actionShake, dance:actionDance, point:actionPoint, facepalm:actionFacepalm, shrug:actionShrug, sleep:actionSleep, sassy:actionSassy};
async function playRobotAction(root, action){
  if (!root || reduceMotion()) return;
  const fn = ROBOT_ACTIONS[action];
  if (!fn) return;
  try { await fn(root); } catch(_){}
}

// ============ MUSHROOM ACTIONS ============
async function mushHop(root){
  setMushroomMood(root, 'happy');
  await root.animate([
    {transform:'translateY(0) scale(1,1)'},{transform:'translateY(3px) scale(1.15,0.85)'}
  ], {duration:120, easing:'ease-out', fill:'forwards'}).finished;
  await root.animate([
    {transform:'translateY(3px) scale(1.15,0.85)'},{transform:'translateY(-16px) scale(0.9,1.1)', offset:0.6},{transform:'translateY(-12px) scale(1,1)'}
  ], {duration:260, easing:EASE_OVER, fill:'forwards'}).finished;
  await root.animate([
    {transform:'translateY(-12px) scale(1,1)'},{transform:'translateY(0) scale(1.1,0.9)'},{transform:'translateY(0) scale(1,1)'}
  ], {duration:300, easing:EASE_OVER, fill:'forwards'}).finished;
}
async function mushGiggle(root){
  setMushroomMood(root, 'happy');
  for (let i = 0; i < 3; i++) {
    await root.animate([
      {transform:'rotate(-6deg) translateY(0)'},{transform:'rotate(6deg) translateY(-4px)'},{transform:'rotate(-6deg) translateY(0)'}
    ], {duration:400, easing:'ease-in-out', fill:'forwards'}).finished;
  }
  await root.animate([{transform:'rotate(-6deg)'},{transform:'rotate(0deg)'}], {duration:200, fill:'forwards'}).finished;
}
async function mushWiggle(root){
  setMushroomMood(root, 'mischief');
  const armL = root.querySelector('.mush-arm-l'), armR = root.querySelector('.mush-arm-r');
  await Promise.all([
    root.animate([{transform:'rotate(0deg)'},{transform:'rotate(-10deg)'},{transform:'rotate(10deg)'},{transform:'rotate(-10deg)'},{transform:'rotate(0deg)'}], {duration:800, easing:'ease-in-out', fill:'forwards'}).finished,
    armL ? armL.animate([{transform:'rotate(0deg)'},{transform:'rotate(-50deg)'},{transform:'rotate(0deg)'}], {duration:800, easing:'ease-in-out', fill:'forwards'}).finished : Promise.resolve(),
    armR ? armR.animate([{transform:'rotate(0deg)'},{transform:'rotate(50deg)'},{transform:'rotate(0deg)'}], {duration:800, easing:'ease-in-out', fill:'forwards'}).finished : Promise.resolve()
  ]);
}
async function mushSpin(root){
  setMushroomMood(root, 'mischief');
  await root.animate([
    {transform:'rotate(0deg) scale(1)'},{transform:'rotate(180deg) scale(1.15)'},{transform:'rotate(360deg) scale(1)'}
  ], {duration:900, easing:EASE_IO, fill:'forwards'}).finished;
}
async function mushScared(root){
  setMushroomMood(root, 'scared');
  await root.animate([
    {transform:'translateX(0) rotate(0deg)'},{transform:'translateX(-5px) rotate(-4deg)'},
    {transform:'translateX(5px) rotate(4deg)'},{transform:'translateX(-4px) rotate(-3deg)'},
    {transform:'translateX(4px) rotate(3deg)'},{transform:'translateX(0) rotate(0deg)'}
  ], {duration:500, easing:'ease-in-out', fill:'forwards'}).finished;
}
const MUSH_ACTIONS = {hop:mushHop, giggle:mushGiggle, wiggle:mushWiggle, spin:mushSpin, scared:mushScared};
async function playMushAction(root, action){
  if (!root || reduceMotion()) return;
  const fn = MUSH_ACTIONS[action];
  if (!fn) return;
  try { await fn(root); } catch(_){}
}

// ============ CLICK REACTIONS ============
if (robotStage) robotStage.addEventListener('click', async () => {
  if (directorBusy) return;
  if (btn.dataset.sending === '1') return;
  if (btn.dataset.cooldown === '1') { mascotSay('Masih cooldown, sabar ya...', 'sleepy', 2500); return; }
  const pool = ['wave','wave','jump','dance','spin','point','sassy','facepalm','shrug'];
  const action = pickRandom(pool);
  const root = pageForm.querySelector('.mascot-svg');
  let nama = '';
  try { nama = localStorage.getItem('lastNama') || ''; } catch(_){}
  const msgs = {
    wave: nama ? ['Hai ' + nama + '!','Eh ' + nama + ' datang!','Halo lagi, ' + nama + '~'] : ['Hai hai! Aku KIK~','Halo! Senang ketemu.','Selamat datang di lab!'],
    spin: ['Wush wush~','Wee pusing...','Liat kecepatanku!','Spin time!'],
    jump: ['Hup!','Yey!','Ayo semangat!','Hoi hoi!'],
    shake: ['Hmph!','Grrr!','Jangan gitu ah','Aku gak suka!'],
    dance: ['Asyik~','Joget dulu yuk!','Yiihaa!','Musiknya mana?'],
    point: ['Itu tuh!','Lihat deh!','Nah, gitu!','Hey, liat sini!'],
    facepalm: ['Ya ampun...','Astaga...','Duh gimana sih','Kok gitu...'],
    shrug: ['Yaudah gimana?','Bingung juga','Hmm...','Gatau deh~'],
    sassy: ['Hmph!','Hari gini?','Yee~','Sok tau ah']
  };
  mascotSay(pickRandom(msgs[action] || ['Hmm?']), action === 'shake' ? 'angry' : 'happy', 2500);
  await playRobotAction(root, action);
});

// ============ DIRECTOR / SCENE RUNNER ============
function sceneBlocked(){
  if (directorBusy) return true;
  if (reduceMotion()) return true;
  if (document.hidden) return true;
  if (!pageForm.classList.contains('active')) return true;
  if (modal.classList.contains('open') || statsModal.classList.contains('open') ||
      pinModal.classList.contains('open') || adminModal.classList.contains('open')) return true;
  if (btn.dataset.sending === '1' || btn.dataset.cooldown === '1') return true;
  return false;
}
async function runScene(fn){
  if (sceneBlocked()) return false;
  directorBusy = true;
  try { await fn(); return true; }
  catch(_) { return false; }
  finally { directorBusy = false; lastSceneAt = Date.now(); }
}

// ============ MOMO CAMEO (misterius, sekali-sekali) ============
async function momoCameo(){
  return runScene(async () => {
    const robotSvg = pageForm.querySelector('.mascot-svg');
    if (!robotSvg) return;

    // Clone Momo dari template (bukan dari stage yang hidden)
    const mushTpl = $('mushroomTpl');
    const mushClone = mushTpl.content.firstElementChild.cloneNode(true);
    mushClone.classList.add('duo-item');

    const vw = window.innerWidth, vh = window.innerHeight;
    const scale = vw < 480 ? 0.85 : vw < 900 ? 1.0 : 1.2;
    const mushSize = 100 * scale;
    const groundY = Math.min(vh * 0.62, vh - 160);
    const fromLeft = Math.random() < 0.5;
    const startX = fromLeft ? -mushSize - 40 : vw + 40;
    const revealX = vw / 2 - mushSize / 2;

    mushClone.style.cssText = `width:${mushSize}px;height:${mushSize}px;left:0;top:0;opacity:0;transform:translate(${startX}px,${groundY}px) scale(${scale});transform-origin:center bottom;`;
    const mBob = mushClone.querySelector('.mush-bob');
    if (mBob) mBob.style.animation = 'none';
    document.body.appendChild(mushClone);
    setMushroomMood(mushClone, 'mischief');

    // Bubble helper
    const bubbles = [];
    function bubble(cx, cy, text, dur){
      const b = document.createElement('div');
      b.className = 'duo-speech';
      b.textContent = text;
      b.style.left = cx + 'px';
      b.style.top = cy + 'px';
      document.body.appendChild(b);
      bubbles.push(b);
      requestAnimationFrame(() => b.classList.add('show'));
      setTimeout(() => {
        b.classList.remove('show');
        setTimeout(() => b.remove(), 300);
      }, dur || 1400);
    }
    function sparkleAt(cx, cy){
      for (let i = 0; i < 8; i++) {
        const s = document.createElement('div');
        s.className = 'spark';
        s.textContent = '✦';
        s.style.left = cx + 'px';
        s.style.top = cy + 'px';
        s.style.opacity = '0';
        document.body.appendChild(s);
        const angle = (Math.PI * 2 * i) / 8;
        const dist = 40 + Math.random() * 30;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist - 20;
        s.animate([
          {transform:'translate(-50%,-50%) scale(0.3)', opacity:0},
          {transform:`translate(calc(-50% + ${dx*0.6}px),calc(-50% + ${dy*0.6}px)) scale(1.2)`, opacity:1, offset:0.5},
          {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(0.4)`, opacity:0}
        ], {duration:700, easing:EASE_OUT, fill:'forwards'});
        setTimeout(() => s.remove(), 750);
      }
    }

    try {
      // === SCENE: Momo muncul samar dari sisi ===
      await mushClone.animate([
        {opacity:0, transform:`translate(${startX}px,${groundY}px) scale(${scale})`},
        {opacity:0.6, transform:`translate(${(startX + revealX)/2}px,${groundY - 20}px) scale(${scale})`, offset:0.5},
        {opacity:1, transform:`translate(${revealX}px,${groundY}px) scale(${scale})`}
      ], {duration:900, easing:EASE_OUT, fill:'forwards'}).finished;

      // === SCENE: Momo intip & lirik robot ===
      bubble(revealX + mushSize/2, groundY - 90, '...', 1000);
      const tilt = mushClone.querySelector('.mush-tilt');
      if (tilt) await tilt.animate([
        {transform:'rotate(0deg)'},{transform:'rotate(-10deg)'},
        {transform:'rotate(6deg)'},{transform:'rotate(0deg)'}
      ], {duration:900, easing:'ease-in-out', fill:'forwards'}).finished;

      // === SCENE: Robot sadar, menoleh ===
      setRobotMood(robotSvg, 'confused');
      const rtilt = robotSvg.querySelector('.mascot-tilt');
      if (rtilt) await rtilt.animate([
        {transform:'rotate(0deg)'},{transform:'rotate(-6deg)'},{transform:'rotate(6deg)'},{transform:'rotate(0deg)'}
      ], {duration:800, easing:'ease-in-out', fill:'forwards'}).finished;

      // === SCENE: Momo geli sendiri lalu menghilang ===
      bubble(revealX + mushSize/2, groundY - 90, 'hihi~', 1000);
      setMushroomMood(mushClone, 'happy');
      await mushClone.animate([
        {transform:`translate(${revealX}px,${groundY}px) scale(${scale})`},
        {transform:`translate(${revealX}px,${groundY - 20}px) scale(${scale}) rotate(-6deg)`, offset:0.3},
        {transform:`translate(${revealX}px,${groundY - 14}px) scale(${scale}) rotate(6deg)`, offset:0.6},
        {transform:`translate(${revealX}px,${groundY}px) scale(${scale})`}
      ], {duration:600, easing:'ease-in-out', fill:'forwards'}).finished;

      // === SCENE: Momo menghilang dalam kilau ===
      sparkleAt(revealX + mushSize/2, groundY + mushSize*0.3);
      await mushClone.animate([
        {opacity:1, transform:`translate(${revealX}px,${groundY}px) scale(${scale})`},
        {opacity:0.9, transform:`translate(${revealX}px,${groundY - 30}px) scale(${scale*1.05}) rotate(-10deg)`},
        {opacity:0, transform:`translate(${revealX}px,${groundY - 60}px) scale(${scale*0.6}) rotate(-20deg)`}
      ], {duration:600, easing:EASE_IN, fill:'forwards'}).finished;

      // === SCENE: Robot bingung, menghela bahu ===
      const msgs = ['Eh, tadi ada yang lewat...', 'Momo? Hmm...', 'Aku lihat jamur tadi...', 'Aneh, ada yang ngintip.'];
      setSpeech(pickRandom(msgs));
      await actionShrug(robotSvg);
      await sleep(400);
      if (pageForm.classList.contains('active') && btn.dataset.sending !== '1') {
        setRobotMood(robotSvg, 'normal');
        setSpeech(defaultIdleText());
      }
    } catch(_){}
    finally {
      bubbles.forEach(b => b.remove());
      if (mushClone.parentNode) mushClone.remove();
    }
  });
}

// ============ ROBOT CENTER GAG (sapaan tengah layar) ============
async function robotCenterGag(){
  return runScene(async () => {
    const svg = pageForm.querySelector('.mascot-svg');
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;

    const wrapper = document.createElement('div');
    wrapper.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;z-index:2500;pointer-events:none;`;
    const clone = svg.cloneNode(true);
    const bob = clone.querySelector('.mascot-bob');
    if (bob) bob.style.animation = 'none';
    wrapper.appendChild(clone);
    document.body.appendChild(wrapper);

    const origOpacity = robotStage.style.opacity;
    robotStage.style.opacity = '0';

    const targetX = (vw / 2) - rect.left - (rect.width / 2);
    const targetY = (vh / 2) - rect.top - (rect.height / 2) - 100;

    let bubble = null;
    try {
      // Crouch
      await clone.animate([{transform:'scale(0.95,1.05) translateY(4px)'}], {duration:150, fill:'forwards'}).finished;
      // Leap
      await wrapper.animate([
        {transform:'translate(0,0) scale(1) rotate(0deg)', opacity:1},
        {transform:`translate(${targetX * 0.4}px,${targetY * 0.5 - 60}px) scale(1.2) rotate(-120deg)`, opacity:1, offset:0.4},
        {transform:`translate(${targetX * 0.85}px,${targetY * 0.9 - 20}px) scale(1.5) rotate(-300deg)`, opacity:1, offset:0.75},
        {transform:`translate(${targetX}px,${targetY}px) scale(1.6) rotate(-360deg)`, opacity:1}
      ], {duration:1200, easing:EASE_IO, fill:'forwards'}).finished;
      // Landing bob
      await wrapper.animate([
        {transform:`translate(${targetX}px,${targetY}px) scale(1.6)`},
        {transform:`translate(${targetX}px,${targetY + 8}px) scale(1.5,1.65)`},
        {transform:`translate(${targetX}px,${targetY}px) scale(1.6)`}
      ], {duration:450, easing:EASE_OVER, fill:'forwards'}).finished;

      let nama = '';
      try { nama = localStorage.getItem('lastNama') || ''; } catch(_){}
      const msgs = nama
        ? ['Eh ' + nama + ', masih di sini?','Hai ' + nama + '~ lagi apa?','Semangat ya ' + nama + '!','Jangan lupa istirahat, ' + nama]
        : ['Eh masih di sini?','Hai! Lagi apa?','Semangat ya hari ini!','Jangan lupa istirahat~'];
      const msg = pickRandom(msgs);

      bubble = document.createElement('div');
      bubble.className = 'duo-speech';
      bubble.textContent = msg;
      bubble.style.left = '50%';
      bubble.style.top = 'calc(50% + 100px)';
      document.body.appendChild(bubble);
      requestAnimationFrame(() => bubble.classList.add('show'));

      const action = pickRandom(['wave','dance','jump','sassy','point']);
      await playRobotAction(clone, action);
      await sleep(500);

      // Fly back
      await wrapper.animate([
        {transform:`translate(${targetX}px,${targetY}px) scale(1.6) rotate(-360deg)`, opacity:1, offset:0},
        {transform:`translate(${targetX * 0.5}px,${targetY * 0.5 - 80}px) scale(1.3) rotate(-180deg)`, opacity:1, offset:0.5},
        {transform:'translate(0,0) scale(1) rotate(0deg)', opacity:1}
      ], {duration:1000, easing:EASE_OUT, fill:'forwards'}).finished;
      await clone.animate([{transform:'translateY(0) scale(1,1)'},{transform:'translateY(3px) scale(1.1,0.9)'},{transform:'translateY(0) scale(1,1)'}], {duration:350, easing:EASE_OVER, fill:'forwards'}).finished;
    } catch(_){}
    finally {
      if (bubble) {
        bubble.classList.remove('show');
        setTimeout(() => bubble.remove(), 300);
      }
      wrapper.remove();
      robotStage.style.opacity = origOpacity;
    }
  });
}

// ============ SCENE SCHEDULER ============
async function sceneScheduler(){
  if (directorBusy) return;
  if (Date.now() - lastSceneAt < 30000) return;
  if (sceneBlocked()) return;
  const roll = Math.random();
  if (roll < 0.55) await momoCameo();
  else await robotCenterGag();
}
setInterval(sceneScheduler, 12000);

// ============ IDLE CHATTER ============
const IDLE_MSGS = [
  'Eh, aku suka warna oranye. Kamu warna favoritmu apa?',
  'Tahu gak, PC di lab ini dipakai ratusan siswa tiap minggu.',
  'Kalau ada error, baca pesannya baik-baik ya.',
  'Save dulu file-mu sebelum lanjut. Pengalaman pahit.',
  'Lab ini punya 44 PC. Semua dirawat tiap bulan.',
  'Jangan lupa minum air putih ya.',
  'Istirahat mata tiap 20 menit, aturan 20-20-20 ya.',
  'Keyboard qwerty itu dari zaman mesin ketik, tahu gak?',
  'Fakta random: mouse pertama tahun 1964 bentuknya kotak kayu.',
  'Bug pertama di komputer itu ngengat asli, tahun 1947.',
  'Kalau capek, minum air sama tarik napas ya.',
  'Aku suka ngobrol sama kamu. Seru!'
];
setInterval(() => {
  if (reduceMotion() || !pageForm.classList.contains('active') || document.hidden) return;
  if (directorBusy) return;
  if (modal.classList.contains('open') || statsModal.classList.contains('open')) return;
  if (btn.dataset.sending === '1' || btn.dataset.cooldown === '1' || msg.classList.contains('visible')) return;
  if (Date.now() - lastUserActivityAt < 45000) return;
  mascotSay(pickRandom(IDLE_MSGS), 'normal', 6000);
}, 55000);

// Blink
(function blink(){
  const delay = 4000 + Math.random() * 2000;
  setTimeout(() => {
    if (!document.hidden && pageForm.classList.contains('active') && !reduceMotion()) {
      const root = pageForm.querySelector('.mascot-svg');
      const eye = root && root.querySelector('.eye-right-shape');
      const normal = root && root.querySelector('.eye-normal');
      if (eye && normal && normal.style.opacity !== '0') {
        eye.animate([{transform:'scaleY(1)'},{transform:'scaleY(0.1)'},{transform:'scaleY(1)'}], {duration:120, easing:'ease-in-out'});
      }
    }
    blink();
  }, delay);
})();
```


## `public/js/03-form-data.js`

```javascript
'use strict';

// ============ CLASSES ============
['X','XI','XII'].forEach(t => ['TKRO','TP','TEI'].forEach(j => {
  const g = document.createElement('optgroup');
  g.label = t + ' ' + j;
  [1,2,3,4].forEach(n => g.appendChild(new Option(t + ' ' + j + ' ' + n, t + ' ' + j + ' ' + n)));
  sel.appendChild(g);
}));

// ============ DATE/TIME ============
function refreshDateTimeFields(){
  const now = new Date();
  const tglEl = $('tgl'), jamEl = $('jam');
  if (tglEl) tglEl.value = now.toLocaleDateString('id-ID', {weekday:'long', day:'numeric', month:'long', year:'numeric'});
  if (jamEl) jamEl.value = now.toLocaleTimeString('id-ID');
}
refreshDateTimeFields();
setInterval(() => { $('clock').textContent = new Date().toLocaleTimeString('id-ID'); }, 1000);
$('clock').textContent = new Date().toLocaleTimeString('id-ID');
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && pageForm.classList.contains('active') && !localStorage.getItem('sessionStart')) refreshDateTimeFields();
});

// ============ DAILY COUNT ============
let dailyCount = 1;
const todayKey = 'visitCount_' + new Date().toDateString();
try { dailyCount = parseInt(localStorage.getItem(todayKey) || '1', 10); } catch(_){}
$('visitCount').textContent = dailyCount;
function bumpDailyCount(){
  dailyCount++;
  try { localStorage.setItem(todayKey, String(dailyCount)); } catch(_){}
  const el = $('visitCount');
  el.textContent = dailyCount;
  el.classList.remove('flip');
  void el.offsetWidth;
  el.classList.add('flip');
}

// ============ ONLINE/OFFLINE ============
function setConn(online){
  $('connDot').classList.toggle('offline', !online);
  $('connState').textContent = online ? 'ONLINE' : 'OFFLINE';
  btn.disabled = !online || btn.dataset.cooldown === '1' || btn.dataset.sending === '1';
  if (!online) mascotSay('Koneksi terputus. Periksa jaringan.', 'confused', 5000);
}
window.addEventListener('online', () => setConn(true));
window.addEventListener('offline', () => setConn(false));
setConn(navigator.onLine);

// ============ HELPERS ============
function fmtDur(ms){
  const s = Math.floor(ms / 1000);
  return String(Math.floor(s/3600)).padStart(2,'0') + ':' + String(Math.floor((s%3600)/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0');
}
function fmtDateTime(ts){
  const d = new Date(ts);
  return d.toLocaleDateString('id-ID', {day:'2-digit', month:'short'}) + ' ' + d.toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'});
}
function fmtTime(ts){ return new Date(ts).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'}); }
function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function showMsg(text, cls){ msg.textContent = text; msg.className = cls + ' visible'; }
function hideMsg(){ msg.classList.remove('visible'); }
function genSessionId(){
  if (window.crypto && crypto.randomUUID) return 'S-' + crypto.randomUUID().toUpperCase();
  return 'S-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 5).toUpperCase();
}

// ============ HISTORY ============
const histWrap = $('histWrap'), historyList = $('historyList'), toggleHistory = $('toggleHistory');
function loadHistory(){
  try {
    const hist = JSON.parse(localStorage.getItem('labHistory') || '[]');
    toggleHistory.textContent = 'Riwayat [' + hist.length + ']';
    if (!hist.length) { historyList.textContent = 'Belum ada riwayat tercatat.'; return; }
    historyList.innerHTML = hist.map((h, i) => {
      const t = h.time || (h.mulai ? fmtDateTime(h.mulai) : '');
      const dur = h.durasi ? ' • ' + fmtDur(h.durasi) : '';
      const pc = h.pcId ? ' @ ' + h.pcId : '';
      return `<div class="history-item" style="animation-delay:${i*30}ms">${t} — ${escapeHtml(h.nama || '-')} (${escapeHtml(h.kelas || '-')})${pc}${dur}</div>`;
    }).join('');
  } catch(_){}
}
loadHistory();
toggleHistory.addEventListener('click', () => {
  const open = histWrap.classList.toggle('open');
  toggleHistory.setAttribute('aria-expanded', open ? 'true' : 'false');
});
$('clearHistBtn').addEventListener('click', async () => {
  const ok = await customConfirm({title:'Hapus Riwayat?', message:'Semua riwayat di perangkat ini akan dihapus.', confirmText:'Hapus', danger:true, mood:'sad'});
  if (!ok) return;
  try { localStorage.removeItem('labHistory'); } catch(_){}
  loadHistory();
  showToast({message:'Riwayat perangkat dihapus', type:'ok'});
  mascotSay('Riwayat sudah bersih.', 'happy', 3500);
});

// ============ LAINNYA ============
$('inputTujuan').addEventListener('change', e => {
  const isLain = e.target.value === 'Lainnya';
  lainWrap.classList.toggle('open', isLain);
  inputLain.required = isLain;
  const reactions = {
    'Pembelajaran':'Wah rajin! Materi apa yang mau dipelajari?',
    'Praktik / Tugas':'Semangat praktikumnya! Jangan lupa save.',
    'Ujian':'Semoga lancar ujiannya ya!',
    'Ekskul':'Ekskul apa? Seru pastinya.',
    'Mengerjakan Proyek':'Proyek apa tuh? Kreatif ya.',
    'Lainnya':'Oh yang gak biasa. Ceritakan nanti ya.'
  };
  if (isLain) {
    mascotSay('Tulis keterangan singkat tujuanmu.', 'confused', 5000);
    setTimeout(() => inputLain.focus(), 300);
  } else if (e.target.value) {
    mascotSay(reactions[e.target.value] || 'Pilihan bagus. Lanjutkan.', 'happy', 5000);
  } else {
    mascotSay(defaultIdleText(), 'normal');
  }
});

// Focus reactions
document.querySelectorAll('#pageForm input, #pageForm select').forEach(el => {
  el.addEventListener('focus', () => {
    markActivity();
    if (el.name === 'nama') mascotSay(pickRandom(['Ketik nama lengkapmu ya.','Nama panggilan boleh, tapi lebih baik lengkap.']), 'focus', 4000);
    else if (el.name === 'kelas') mascotSay(pickRandom(['Pilih kelas dan jurusanmu.','Pastikan kelasmu sesuai ya.']), 'focus', 4000);
    else if (el.name === 'tujuan') mascotSay(pickRandom(['Apa yang mau kamu kerjakan hari ini?','Pilih tujuan biar aku tahu konteksnya.']), 'focus', 4000);
    else if (el.name === 'pc') mascotSay(pickRandom(['Pilih PC yang kosong ya.','PC yang aktif tidak bisa dipilih.']), 'focus', 4000);
    else if (el.name === 'tujuan_lain') mascotSay('Jelaskan singkat tujuanmu.', 'focus', 4000);
  });
  el.addEventListener('blur', () => {
    if (!document.querySelector('#pageForm :focus')) {
      setTimeout(() => {
        if (!document.querySelector('#pageForm :focus') && btn.dataset.sending !== '1') mascotSay(defaultIdleText(), 'normal');
      }, 300);
    }
  });
});

let nameReacted = false;
$('inputNama').addEventListener('input', () => {
  if (!nameReacted && $('inputNama').value.trim().length > 2) {
    nameReacted = true;
    mascotSay(pickRandom(['Nama yang bagus!','Siap, senang kenalan.','Wah keren namanya.']), 'happy', 3000);
  }
});
$('inputKelas').addEventListener('change', () => {
  if ($('inputKelas').value) mascotSay(pickRandom(['Wah jurusan yang menjanjikan!','Semangat belajar di jurusan itu.']), 'happy', 3000);
});
pcSel.addEventListener('change', () => {
  if (pcSel.value) mascotSay(pickRandom(['PC itu nyaman dipakai.','Bagus, PC itu standby-nya cepat.','Jangan lupa rapikan setelah selesai.']), 'happy', 3500);
});

// ============ COOLDOWN ============
let cooldownTimer = null;
function startCooldown(lastTime){
  clearInterval(cooldownTimer);
  btn.dataset.cooldown = '1';
  const tick = () => {
    const rem = Math.ceil((COOLDOWN_MS - (Date.now() - lastTime)) / 1000);
    if (rem <= 0) {
      clearInterval(cooldownTimer);
      btn.dataset.cooldown = '0';
      btn.disabled = false;
      btn.textContent = 'Kirim Kehadiran';
      mascotSay('Silakan isi form kembali.', 'normal', 3000);
      return;
    }
    btn.disabled = true;
    btn.textContent = 'TUNGGU (' + rem + 's)';
  };
  tick();
  cooldownTimer = setInterval(tick, 1000);
}
try {
  const last = +localStorage.getItem('lastSubmit') || 0;
  if (Date.now() - last < COOLDOWN_MS) startCooldown(last);
} catch(_){}

// ============ PC OPTIONS ============
let pcFetchInFlight = false;
let pcLastFetchAt = 0;
function initPcOptions(){
  while (pcSel.options.length > 1) pcSel.remove(1);
  for (let i = 1; i <= PC_COUNT; i++) {
    const id = 'PC-' + String(i).padStart(2, '0');
    pcSel.appendChild(new Option(id, id));
  }
}
initPcOptions();
function setPcHint(text, level){
  pcHint.textContent = text;
  pcHint.classList.remove('warn', 'info');
  if (level) pcHint.classList.add(level);
}
async function loadPcOptions(){
  if (pcFetchInFlight) return;
  if (Date.now() - pcLastFetchAt < 8000) return;
  pcFetchInFlight = true;
  pcLastFetchAt = Date.now();
  const currentValue = pcSel.value;
  const activeSet = new Set();
  let fetchOk = false;
  try {
    const res = await apiGet('pcStatus');
    if (res.ok) {
      const data = await res.json();
      if (data.ok && Array.isArray(data.pcs)) {
        fetchOk = true;
        data.pcs.forEach(pc => { if (pc.status === 'active') activeSet.add(pc.id); });
      }
    }
  } catch(_){}
  for (let i = 1; i <= PC_COUNT; i++) {
    const id = 'PC-' + String(i).padStart(2, '0');
    const opt = pcSel.querySelector(`option[value="${id}"]`);
    if (!opt) continue;
    if (activeSet.has(id)) { opt.disabled = true; opt.textContent = id + ' — TERPAKAI'; }
    else { opt.disabled = false; opt.textContent = id; }
  }
  if (currentValue) {
    if (activeSet.has(currentValue)) pcSel.value = '';
    else pcSel.value = currentValue;
  }
  const available = PC_COUNT - activeSet.size;
  if (!fetchOk) setPcHint('Status real-time tidak tersedia. Semua PC dianggap kosong.', 'info');
  else if (activeSet.size === 0) setPcHint('Semua ' + PC_COUNT + ' PC tersedia', null);
  else setPcHint(available + ' dari ' + PC_COUNT + ' PC tersedia', available === 0 ? 'warn' : null);
  pcFetchInFlight = false;
}
pcSel.addEventListener('focus', loadPcOptions);
setInterval(() => {
  if (pageForm.classList.contains('active') && !modal.classList.contains('open') && !btn.dataset.sending) loadPcOptions();
}, 25000);
```


## `public/js/04-attendance.js`

```javascript
'use strict';

// ============ SENDING SEQUENCE (halus, tanpa teleport) ============
async function sendingSequence(sendFn){
  const stage = pageForm.querySelector('.mascot-stage');
  const svg = stage.querySelector('.mascot-svg');
  const btnRect = btn.getBoundingClientRect();
  if (reduceMotion()) {
    btn.innerHTML = '<span class="spinner"></span>MENGIRIM...';
    try { await sendFn(); return true; } catch(e) { return false; }
  }
  const baseRect = svg.getBoundingClientRect();
  stage.style.visibility = 'hidden';
  const flyer = svg.cloneNode(true);
  flyer.style.cssText = `position:fixed;left:${baseRect.left}px;top:${baseRect.top}px;width:${baseRect.width}px;height:${baseRect.height}px;z-index:1500;pointer-events:none;overflow:visible;margin:0;`;
  document.body.appendChild(flyer);
  const flyerBob = flyer.querySelector('.mascot-bob');
  if (flyerBob) flyerBob.style.animation = 'none';

  const boxSize = 32;
  const boxLeft = Math.min(btnRect.right - 55, window.innerWidth - boxSize - 12);
  const boxTop = Math.max(btnRect.top - 58, 12);
  const box = document.createElement('div');
  box.style.cssText = `position:fixed;z-index:1400;pointer-events:none;width:${boxSize}px;height:${boxSize}px;left:${boxLeft}px;top:${boxTop}px;opacity:0;`;
  box.innerHTML = `<svg viewBox="0 0 32 32" width="${boxSize}" height="${boxSize}"><rect x="2" y="7" width="28" height="22" rx="3" fill="#f2c94c" stroke="#111" stroke-width="3"/><line x1="4" y1="13" x2="28" y2="13" stroke="#111" stroke-width="2"/></svg>`;
  document.body.appendChild(box);

  const boxCX = boxLeft + boxSize/2;
  const boxCY = boxTop + boxSize/2;
  const HAND_X = 110/130, HAND_Y = 86/130;
  const targetDx = boxCX - baseRect.left - HAND_X * baseRect.width;
  const targetDy = boxCY - baseRect.top - HAND_Y * baseRect.height;
  const hoverDx = targetDx - 40;
  const hoverDy = targetDy;

  let fetchPromise = null, ok = true;
  try {
    // Crouch
    const tilt = flyer.querySelector('.mascot-tilt');
    if (tilt) await tilt.animate([{transform:'rotate(0deg)'},{transform:'rotate(8deg)'},{transform:'rotate(4deg)'}], {duration:280, easing:EASE_OUT, fill:'forwards'}).finished;

    // Leap kecil
    await flyer.animate([
      {transform:'translate(0,0) scale(1,1)'},{transform:'translate(0,8px) scale(1.08,0.92)'},{transform:'translate(0,-22px) rotate(-4deg) scale(1,1)'}
    ], {duration:420, easing:EASE_OVER, fill:'forwards'}).finished;

    // Box muncul dengan pop halus + ikut bob
    box.animate([
      {opacity:0, transform:'scale(0.3) rotate(-15deg)'},
      {opacity:1, transform:'scale(1.15) rotate(5deg)', offset:0.7},
      {opacity:1, transform:'scale(1) rotate(0)'}
    ], {duration:300, easing:EASE_OVER, fill:'forwards'});
    await sleep(80);

    // Terbang mendekati kotak (arc)
    await flyer.animate([
      {transform:'translate(0,-22px) rotate(-4deg)'},
      {transform:`translate(${hoverDx*0.5}px,${hoverDy*0.3 - 40}px) rotate(-8deg)`, offset:0.5},
      {transform:`translate(${hoverDx}px,${hoverDy}px) rotate(0deg)`}
    ], {duration:700, easing:EASE_IO, fill:'forwards'}).finished;

    // Hover sebentar (kotak bereaksi)
    await Promise.all([
      flyer.animate([
        {transform:`translate(${hoverDx}px,${hoverDy}px) rotate(0deg) scale(1)`},
        {transform:`translate(${hoverDx-6}px,${hoverDy-6}px) rotate(-4deg) scale(1.03)`}
      ], {duration:240, easing:'ease-in-out', fill:'forwards'}).finished,
      box.animate([
        {transform:'scale(1) rotate(0)'},
        {transform:'scale(1.08) rotate(-4deg)', offset:0.5},
        {transform:'scale(1) rotate(0)'}
      ], {duration:240, easing:'ease-in-out', fill:'forwards'}).finished
    ]);

    // "Ambil": turun sedikit menyentuh kotak
    setRobotMood(flyer, 'focus');
    await flyer.animate([
      {transform:`translate(${hoverDx-6}px,${hoverDy-6}px) rotate(-4deg) scale(1.03)`},
      {transform:`translate(${targetDx}px,${targetDy}px) rotate(2deg) scale(1)`}
    ], {duration:340, easing:EASE_IN, fill:'forwards'}).finished;

    // Recoil kotak saat dipegang
    await box.animate([
      {transform:'translate(0,0) scale(1) rotate(0)'},
      {transform:'translate(-4px,-6px) scale(1.1) rotate(-6deg)', offset:0.5},
      {transform:'translate(0,0) scale(1) rotate(0)'}
    ], {duration:240, easing:EASE_OVER, fill:'forwards'}).finished;

    // Transfer kotak DOM → SVG group
    const flyerAtGrab = flyer.getBoundingClientRect();
    const boxAtGrab = box.getBoundingClientRect();
    const scale = 130 / flyerAtGrab.width;
    const svgX = (boxAtGrab.left - flyerAtGrab.left) * scale;
    const svgY = (boxAtGrab.top - flyerAtGrab.top) * scale;
    const svgW = boxAtGrab.width * scale;
    const svgH = boxAtGrab.height * scale;
    const svgNS = 'http://www.w3.org/2000/svg';
    const bg = document.createElementNS(svgNS, 'g');
    bg.setAttribute('data-box','1');
    const br = document.createElementNS(svgNS, 'rect');
    br.setAttribute('x', svgX); br.setAttribute('y', svgY); br.setAttribute('width', svgW); br.setAttribute('height', svgH);
    br.setAttribute('rx','3'); br.setAttribute('fill','#f2c94c'); br.setAttribute('stroke','#111'); br.setAttribute('stroke-width','3');
    bg.appendChild(br);
    const ll = document.createElementNS(svgNS, 'line');
    ll.setAttribute('x1', svgX + 3); ll.setAttribute('y1', svgY + svgH * 0.35);
    ll.setAttribute('x2', svgX + svgW - 3); ll.setAttribute('y2', svgY + svgH * 0.35);
    ll.setAttribute('stroke','#111'); ll.setAttribute('stroke-width','2');
    bg.appendChild(ll);
    box.remove();
    flyer.appendChild(bg);

    // Sedikit melambung sebelum terbang
    await flyer.animate([
      {transform:`translate(${targetDx}px,${targetDy}px) rotate(2deg) scale(1,1)`, offset:0},
      {transform:`translate(${targetDx}px,${targetDy+6}px) rotate(2deg) scale(1.08,0.92)`, offset:0.2},
      {transform:`translate(${targetDx}px,${targetDy-38}px) rotate(-3deg) scale(0.94,1.06)`, offset:0.85},
      {transform:`translate(${targetDx}px,${targetDy-32}px) rotate(-2deg) scale(1,1)`}
    ], {duration:520, easing:EASE_OVER, fill:'forwards'}).finished;

    // Terbang keluar layar (kanan atas) — FADE OUT, tanpa teleport
    const offX = targetDx + 560;
    const offY = targetDy - 420;
    await flyer.animate([
      {transform:`translate(${targetDx}px,${targetDy-32}px) scale(1) rotate(-2deg)`, opacity:1},
      {transform:`translate(${targetDx+200}px,${targetDy-160}px) scale(0.96) rotate(6deg)`, opacity:1, offset:0.5},
      {transform:`translate(${offX}px,${offY}px) scale(0.9) rotate(14deg)`, opacity:0}
    ], {duration:640, easing:EASE_IN, fill:'forwards'}).finished;

    // Fetch berjalan saat robot "mengantar"
    fetchPromise = sendFn();
    btn.innerHTML = '<span class="spinner"></span>MENGIRIM...';

    await sleep(260);
    try { await fetchPromise; } catch(e) { ok = false; }
    await sleep(ok ? 200 : 400);

    // Kembali dari arah yang sama (kanan atas)
    await flyer.animate([
      {transform:`translate(${offX}px,${offY}px) scale(0.9) rotate(14deg)`, opacity:0},
      {transform:`translate(${targetDx+200}px,${targetDy-160}px) scale(1) rotate(-6deg)`, opacity:1, offset:0.55},
      {transform:'translate(0,0) scale(1) rotate(0deg)', opacity:1}
    ], {duration:1000, easing:EASE_OUT, fill:'forwards'}).finished;

    if (ok) {
      setRobotMood(flyer, 'happy');
      const thumb = flyer.querySelector('.thumb-up');
      if (thumb) thumb.animate([{opacity:0, transform:'scale(0.4)'},{opacity:1, transform:'scale(1)'}], {duration:300, easing:EASE_OVER, fill:'forwards'});
      await flyer.animate([{transform:'translateY(0)'},{transform:'translateY(-6px)'},{transform:'translateY(0)'}], {duration:300, easing:EASE_OVER, fill:'forwards'}).finished;
    } else {
      setRobotMood(flyer, 'confused');
      const thumb = flyer.querySelector('.thumb-up');
      if (thumb) thumb.style.opacity = '0';
      await flyer.animate([
        {transform:'translateY(0) rotate(0deg)'},
        {transform:'translateY(3px) rotate(-2deg)'},
        {transform:'translateY(0) rotate(0deg)'}
      ], {duration:400, easing:'ease-in-out', fill:'forwards'}).finished;
    }
    return ok;
  } catch(e) { return false; }
  finally {
    if (flyer.parentNode) flyer.remove();
    if (box.parentNode) box.remove();
    stage.style.visibility = 'visible';
  }
}

// ============ FETCH ============
async function doFetch(payload){
  const res = await apiPost(payload);
  const now = Date.now();
  try {
    localStorage.setItem('lastSubmit', String(now));
    localStorage.setItem('sessionStart', String(now));
    localStorage.setItem('sessionNama', payload.nama);
    localStorage.setItem('sessionKelas', payload.kelas);
    localStorage.setItem('sessionTujuan', payload.tujuan);
    localStorage.setItem('sessionPcId', payload.pcId);
    localStorage.setItem('sessionId', payload.sessionId);
    localStorage.setItem('lastNama', payload.nama);
    localStorage.setItem('lastKelas', payload.kelas);
  } catch(_){}
  bumpDailyCount();
  return res;
}
async function isPcAvailable(pcId){
  try {
    const res = await apiGet('pcStatus');
    if (!res.ok) return true;
    const data = await res.json();
    if (!data.ok || !Array.isArray(data.pcs)) return true;
    const pc = data.pcs.find(p => p.id === pcId);
    return !pc || pc.status !== 'active';
  } catch(_) { return true; }
}

// ============ SUBMIT ============
f.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideMsg();
  if (f.website.value) return;
  try {
    const last = +localStorage.getItem('lastSubmit') || 0;
    if (Date.now() - last < COOLDOWN_MS) { showMsg('Tunggu sebentar sebelum mengirim lagi.', 'err'); return; }
  } catch(_){}
  const nama = f.nama.value.trim(), kelas = f.kelas.value;
  let tujuan = f.tujuan.value;
  const pcId = pcSel.value;
  if (!nama || !kelas || !tujuan || !pcId) {
    showMsg('Lengkapi semua data termasuk PC yang dipakai.', 'err');
    mascotSay('Isi semua data lalu pilih PC.', 'confused', 4000);
    if (!pcId) pcSel.focus();
    return;
  }
  if (tujuan === 'Lainnya') {
    const t = inputLain.value.trim();
    if (!t) { showMsg('Isi keterangan tujuan lainnya.', 'err'); inputLain.focus(); return; }
    tujuan = 'Lainnya: ' + t;
  }
  btn.disabled = true;
  const available = await isPcAvailable(pcId);
  if (!available) {
    showMsg('PC ' + pcId + ' baru saja dipakai orang lain. Pilih PC lain.', 'err');
    mascotSay('PC ' + pcId + ' sudah dipakai. Pilih PC lain.', 'confused', 4000);
    loadPcOptions();
    btn.disabled = false;
    return;
  }
  const sessionId = genSessionId();
  const mulaiISO = new Date().toISOString();
  const payload = {type:'start', sessionId, nama, kelas, tujuan, pcId, mulai:mulaiISO};
  btn.dataset.sending = '1';
  const origText = 'Kirim Kehadiran';
  btn.textContent = 'MENGIRIM...';
  const ok = await sendingSequence(() => doFetch(payload));
  btn.dataset.sending = '0';
  if (ok) {
    const btnRect = btn.getBoundingClientRect();
    confettiBurst(btnRect.left + btnRect.width / 2, btnRect.top);
    showToast({message:'Kehadiran berhasil dicatat!', type:'ok'});
    // Momo muncul super singkat sebagai cameo sukses
    runScene(async () => {
      const tpl = $('mushroomTpl');
      const clone = tpl.content.firstElementChild.cloneNode(true);
      clone.classList.add('duo-item');
      const vw = window.innerWidth, vh = window.innerHeight;
      const size = vw < 480 ? 80 : 100;
      const x = vw / 2 - size / 2;
      const y = vh * 0.5;
      clone.style.cssText = `width:${size}px;height:${size}px;left:0;top:0;opacity:0;transform:translate(${x}px,${y}px);transform-origin:center bottom;`;
      const mb = clone.querySelector('.mush-bob'); if (mb) mb.style.animation = 'none';
      document.body.appendChild(clone);
      setMushroomMood(clone, 'happy');
      await clone.animate([
        {opacity:0, transform:`translate(${x}px,${y+20}px) scale(0.5)`},
        {opacity:1, transform:`translate(${x}px,${y}px) scale(1.05)`},
        {opacity:1, transform:`translate(${x}px,${y}px) scale(1)`}
      ], {duration:300, easing:EASE_OVER, fill:'forwards'}).finished;
      await sleep(400);
      await clone.animate([{opacity:1},{opacity:0, transform:`translate(${x}px,${y-30}px) scale(0.7)`}], {duration:400, easing:EASE_IN, fill:'forwards'}).finished;
      clone.remove();
    });
    f.reset();
    refreshDateTimeFields();
    lainWrap.classList.remove('open');
    inputLain.required = false;
    initPcOptions();
    nameReacted = false;
    const start = +localStorage.getItem('sessionStart') || Date.now();
    await transitionToSession({
      start,
      nama: localStorage.getItem('sessionNama') || nama,
      kelas: localStorage.getItem('sessionKelas') || kelas,
      tujuan: localStorage.getItem('sessionTujuan') || tujuan,
      pcId: localStorage.getItem('sessionPcId') || pcId
    });
    startTimer(start);
    setupSessionMascots();
  } else {
    showMsg('Gagal mengirim. Periksa koneksi lalu coba lagi.', 'err');
    showToast({message:'Gagal mengirim', type:'err'});
    mascotSay('Gagal mengirim data. Coba lagi.', 'confused', 4000);
    btn.disabled = false;
    btn.textContent = origText;
  }
});
```


## `public/js/05-session.js`

```javascript
'use strict';

// ============ TRANSITIONS ============
async function transitionToSession(data){
  const formInner = pageForm.querySelector('.page-inner');
  const sessionInner = pageSession.querySelector('.page-inner');
  populateSession(data);
  if (reduceMotion()) { pageForm.classList.remove('active'); pageSession.classList.add('active'); return; }
  await formInner.animate([{opacity:1, transform:'translateX(0)'},{opacity:0, transform:'translateX(-50px)'}], {duration:400, easing:EASE_IO, fill:'forwards'}).finished;
  pageForm.classList.remove('active');
  pageSession.classList.add('active');
  await sessionInner.animate([{opacity:0, transform:'translateX(40px)'},{opacity:1, transform:'translateX(0)'}], {duration:400, easing:EASE_IO, fill:'forwards'}).finished;
  const sesR = pageSession.querySelector('.mascot-svg');
  if (sesR) sesR.animate([{transform:'translate(-30px,-60px) rotate(-15deg)', opacity:0},{transform:'translate(-8px,-12px) rotate(-3deg)', opacity:1, offset:0.7},{transform:'translate(0,0) rotate(0)', opacity:1}], {duration:500, easing:EASE_IO, fill:'forwards'});
  timerValue.animate([{opacity:0, transform:'translateY(10px)'},{opacity:1, transform:'translateY(0)'}], {duration:400, easing:EASE_IO, fill:'forwards'});
}
async function transitionToForm(){
  const sessionInner = pageSession.querySelector('.page-inner');
  const formInner = pageForm.querySelector('.page-inner');
  if (reduceMotion()) { pageSession.classList.remove('active'); pageForm.classList.add('active'); return; }
  await sessionInner.animate([{opacity:1, transform:'translateX(0)'},{opacity:0, transform:'translateX(50px)'}], {duration:400, easing:EASE_IO, fill:'forwards'}).finished;
  pageSession.classList.remove('active');
  pageForm.classList.add('active');
  await formInner.animate([{opacity:0, transform:'translateX(-40px)'},{opacity:1, transform:'translateX(0)'}], {duration:400, easing:EASE_IO, fill:'forwards'}).finished;
  const r = pageForm.querySelector('.mascot-svg');
  if (r) setRobotMood(r, 'normal');
}

// ============ PREFILL ============
function prefillForm(){
  refreshDateTimeFields();
  let n = '', k = '';
  try { n = localStorage.getItem('lastNama') || ''; k = localStorage.getItem('lastKelas') || ''; } catch(_){}
  if (n && !f.nama.value) f.nama.value = n;
  if (k && !f.kelas.value) f.kelas.value = k;
  if (n && k) setSpeech(pickRandom(['Halo lagi, ' + n + '! Siap belajar?','Hai ' + n + '! Pilih PC & tujuan ya.','Selamat datang kembali, ' + n + '!']));
  else setSpeech('Halo! Isi datamu sebelum masuk lab.');
}

// ============ SESSION ============
let timerInterval = null;
function populateSession(data){
  sesName.textContent = data.nama || '—';
  sesClass.textContent = data.kelas || '—';
  sesTujuan.textContent = data.tujuan || '—';
  sesPc.textContent = data.pcId || '—';
  sesMulai.textContent = fmtTime(data.start);
}
function startTimer(startTime){
  clearInterval(timerInterval);
  const tick = () => { timerValue.textContent = fmtDur(Date.now() - startTime); };
  tick();
  timerInterval = setInterval(tick, 1000);
}
function setupSessionMascots(){
  const r = pageSession.querySelector('.mascot-svg');
  if (r) { setRobotMood(r, 'session'); const b = r.querySelector('.mascot-bob'); if (b) b.style.animation = 'none'; }
}
setInterval(() => {
  if (reduceMotion() || !pageSession.classList.contains('active')) return;
  const r = pageSession.querySelector('.mascot-svg');
  if (r) {
    if (Math.random() < 0.5) {
      const t = r.querySelector('.mascot-tilt');
      if (t) t.animate([{transform:'rotate(0deg)'},{transform:'rotate(4deg)'},{transform:'rotate(0deg)'}], {duration:900, easing:'ease-in-out'});
    } else {
      const e = r.querySelector('.eye-session');
      if (e) e.animate([{transform:'scaleY(1)'},{transform:'scaleY(0.15)'},{transform:'scaleY(1)'}], {duration:150, easing:'ease-in-out'});
    }
  }
}, 12000);

// ============ CHECKLIST MODAL ============
let currentStep = 0, modalOpening = false, ending = false;
const stepMascotStates = ['happy','focus','normal','happy'];
function openModal(){
  if (ending || modalOpening || modal.classList.contains('open')) return;
  let has = false;
  try { has = !!localStorage.getItem('sessionStart'); } catch(_){}
  if (!has) return;
  modalOpening = true;
  currentStep = 0;
  resetSteps();
  modal.classList.add('open');
  if (!reduceMotion()) reactModalMascot(0);
  setTimeout(() => { modalOpening = false; }, 400);
}
function closeModal(){ modal.classList.remove('open'); }
function resetSteps(){
  modalSteps.querySelectorAll('.modal-step').forEach((s, i) => { s.classList.remove('active','leaving'); if (i === 0) s.classList.add('active'); });
  modalProgress.querySelectorAll('.dot').forEach((d, i) => { d.classList.toggle('active', i === 0); d.classList.toggle('done', false); });
  currentStep = 0;
}
function goToStep(n){
  if (ending) return;
  const steps = Array.from(modalSteps.querySelectorAll('.modal-step'));
  const cur = steps.findIndex(s => s.classList.contains('active'));
  if (cur === n || n < 0 || n >= steps.length) return;
  steps.forEach(s => s.classList.remove('active','leaving'));
  if (cur >= 0) { steps[cur].classList.add('leaving'); setTimeout(() => steps[cur].classList.remove('leaving'), 400); }
  steps[n].classList.add('active');
  modalProgress.querySelectorAll('.dot').forEach((d, i) => { d.classList.toggle('active', i === n); d.classList.toggle('done', i < n); });
  if (n === 3) populateSummary();
  reactModalMascot(n);
}
function reactModalMascot(n){
  const r = pageSession.querySelector('.mascot-svg');
  if (r) setRobotMood(r, stepMascotStates[n] || 'normal');
}
function populateSummary(){
  const start = +localStorage.getItem('sessionStart') || Date.now();
  const nama = localStorage.getItem('sessionNama') || '—';
  const kelas = localStorage.getItem('sessionKelas') || '—';
  const tujuan = localStorage.getItem('sessionTujuan') || '—';
  const pcId = localStorage.getItem('sessionPcId') || '—';
  const dur = Date.now() - start;
  sessionSummary.innerHTML = `
    <div class="row"><span class="k">Nama</span><span class="v">${escapeHtml(nama)}</span></div>
    <div class="row"><span class="k">Kelas</span><span class="v">${escapeHtml(kelas)}</span></div>
    <div class="row"><span class="k">PC</span><span class="v">${escapeHtml(pcId)}</span></div>
    <div class="row"><span class="k">Tujuan</span><span class="v">${escapeHtml(tujuan)}</span></div>
    <div class="row"><span class="k">Durasi</span><span class="v">${fmtDur(dur)}</span></div>
    <div class="row"><span class="k">Mulai</span><span class="v">${fmtTime(start)}</span></div>
    <div class="row"><span class="k">Selesai</span><span class="v">${fmtTime(Date.now())}</span></div>
  `;
}
modal.addEventListener('click', (e) => {
  if (ending) return;
  const act = e.target.closest('[data-act]');
  if (!act) { if (e.target === modal) closeModal(); return; }
  if (act.disabled) return;
  const a = act.dataset.act;
  if (a === 'close') closeModal();
  else if (a === 'next') goToStep(currentStep + 1);
  else if (a === 'confirm') endSession();
});
modal.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ending) closeModal(); });
new MutationObserver(() => {
  const a = modalSteps.querySelector('.modal-step.active');
  if (a) currentStep = +a.dataset.step;
}).observe(modalSteps, {subtree:true, attributes:true, attributeFilter:['class']});
$('btnEnd').addEventListener('click', openModal);

// ============ END SESSION ============
async function endSession(){
  if (ending) return;
  ending = true;
  modal.querySelectorAll('button').forEach(b => { b.disabled = true; });
  try {
    closeModal();
    const end = Date.now();
    const start = +localStorage.getItem('sessionStart') || end;
    const nama = localStorage.getItem('sessionNama') || '—';
    const kelas = localStorage.getItem('sessionKelas') || '—';
    const tujuan = localStorage.getItem('sessionTujuan') || '—';
    const pcId = localStorage.getItem('sessionPcId') || '';
    const sessionId = localStorage.getItem('sessionId') || '';
    const durasi = end - start;
    try {
      const hist = JSON.parse(localStorage.getItem('labHistory') || '[]');
      hist.unshift({nama, kelas, tujuan, pcId, mulai:start, selesai:end, durasi, time:fmtDateTime(start)});
      localStorage.setItem('labHistory', JSON.stringify(hist.slice(0, 30)));
    } catch(_){}
    ['sessionStart','sessionNama','sessionKelas','sessionTujuan','sessionPcId','sessionId'].forEach(k => { try { localStorage.removeItem(k); } catch(_){} });
    const payload = {type:'end', sessionId, selesai:new Date(end).toISOString(), pcId};
    try {
      await apiPost(payload);
    } catch(_){}
    clearInterval(timerInterval);
    await transitionToForm();
    prefillForm();
    loadHistory();
    loadPcOptions();
    try {
      const last = +localStorage.getItem('lastSubmit') || 0;
      if (Date.now() - last < COOLDOWN_MS) startCooldown(last);
      else { btn.disabled = false; btn.textContent = 'Kirim Kehadiran'; }
    } catch(_) { btn.disabled = false; btn.textContent = 'Kirim Kehadiran'; }
    showMsg('Sesi berakhir dan tercatat.', 'ok');
    showToast({message:'Sesi selesai, terima kasih!', type:'ok'});
    setTimeout(hideMsg, 4000);
  } finally {
    ending = false;
    setTimeout(() => { modal.querySelectorAll('button').forEach(b => { b.disabled = false; }); }, 500);
  }
}

// ============ MULTI-TAB ============
window.addEventListener('storage', (e) => {
  if (e.key === 'sessionStart' || e.key === 'sessionEnd') {
    const start = +localStorage.getItem('sessionStart') || 0;
    if (start) {
      if (!pageSession.classList.contains('active')) {
        transitionToSession({start, nama:localStorage.getItem('sessionNama') || '—', kelas:localStorage.getItem('sessionKelas') || '—', tujuan:localStorage.getItem('sessionTujuan') || '—', pcId:localStorage.getItem('sessionPcId') || '—'}).then(() => { startTimer(start); setupSessionMascots(); });
      } else startTimer(start);
    } else if (pageSession.classList.contains('active')) {
      transitionToForm().then(() => prefillForm());
    }
  }
  if (e.key === 'labHistory' || e.key === 'visitCount_' + new Date().toDateString()) {
    loadHistory();
    try { dailyCount = parseInt(localStorage.getItem(todayKey) || '1', 10); } catch(_){}
    $('visitCount').textContent = dailyCount;
  }
});
```


## `public/js/06-pc-panel.js`

```javascript
'use strict';

// ============ PC PANEL ============
const pcToggle = $('pcToggle'), pcPanel = $('pcPanel'), pcGrid = $('pcGrid');
let pcPollTimer = null;
function setPanelOpen(open){
  pcPanel.classList.toggle('open', open);
  pcToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  pcPanel.setAttribute('aria-hidden', open ? 'false' : 'true');
  if (open) refreshPcStatus();
  else clearTimeout(pcPollTimer);
}
pcToggle.addEventListener('click', () => setPanelOpen(!pcPanel.classList.contains('open')));
$('pcClose').addEventListener('click', () => setPanelOpen(false));
$('pcRefresh').addEventListener('click', () => refreshPcStatus());
async function refreshPcStatus(){
  pcGrid.innerHTML = '<div class="pc-loading">Memuat status...</div>';
  try {
    const res = await apiGet('pcStatus');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'API error');
    renderPcGrid(data.pcs || []);
  } catch (err) {
    pcGrid.innerHTML = `<div class="pc-loading">Gagal memuat (${escapeHtml(err.message)}).<br>Periksa koneksi atau setup Apps Script.</div>`;
  }
  clearTimeout(pcPollTimer);
  if (pcPanel.classList.contains('open')) pcPollTimer = setTimeout(refreshPcStatus, 15000);
}
function renderPcGrid(pcs){
  const byId = new Map();
  pcs.forEach(p => byId.set(p.id, p));
  const all = [];
  for (let i = 1; i <= PC_COUNT; i++) {
    const id = 'PC-' + String(i).padStart(2, '0');
    const row = byId.get(id);
    all.push({id, status: row ? row.status : 'idle', name: row && row.name ? row.name : id});
  }
  const order = {active:0, idle:1, offline:2, unknown:3};
  all.sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3) || a.id.localeCompare(b.id));
  pcGrid.innerHTML = all.map(pc => {
    const st = pc.status || 'unknown';
    const label = st === 'active' ? 'Terpakai' : st === 'idle' ? 'Kosong' : st === 'offline' ? 'Offline' : 'Tak diketahui';
    return `<div class="pc-card"><div class="pc-id">${escapeHtml(pc.name || pc.id)}</div><div class="pc-status-row"><span class="pc-dot ${st}"></span>${label}</div></div>`;
  }).join('');
}
setInterval(() => {
  let activePcId = null, activeSessionId = null;
  try { activePcId = localStorage.getItem('sessionPcId'); activeSessionId = localStorage.getItem('sessionId'); } catch(_){}
  if (!activePcId || !activeSessionId) return;
  apiPost({type:'pc_heartbeat', pcId:activePcId, sessionId:activeSessionId}).catch(() => {});
}, 30000);

// ============ MENU ============
menuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  menuPopover.classList.toggle('open');
});
document.addEventListener('click', (e) => {
  if (!menuPopover.contains(e.target) && e.target !== menuBtn) menuPopover.classList.remove('open');
});
menuPopover.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-action]');
  if (!b) return;
  menuPopover.classList.remove('open');
  if (b.dataset.action === 'stats') { pendingAdminAction = 'stats'; openPinModal(); }
  else if (b.dataset.action === 'admin') { pendingAdminAction = null; openPinModal(); }
});

// ============ STATS ============
async function openStats(){
  statsModal.classList.add('open');
  statsContent.innerHTML = '<div class="pc-loading">Memuat statistik...</div>';
  try {
    const res = await adminApi('/api/admin/stats');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Stats error');
    renderStats(data);
  } catch (err) {
    statsContent.innerHTML = `<div class="pc-loading">Gagal memuat (${escapeHtml(err.message)}).<br>Periksa koneksi atau setup Apps Script.</div>`;
  }
}
function renderStats(data){
  if (!data.total) { statsContent.innerHTML = '<div class="pc-loading">Belum ada data kunjungan.<br>Jadilah yang pertama!</div>'; return; }
  let html = `<div class="stats-hero"><div class="big-num" data-count="${data.total}">0</div><div class="small-label">Total Kunjungan</div></div>`;
  html += `<div class="stats-grid"><div class="stats-cell"><div class="k">Siswa Unik</div><div class="v">${data.uniqueStudents}</div></div><div class="stats-cell"><div class="k">Rata-rata / Kelas</div><div class="v">${data.avgPerKelas}</div></div></div>`;
  if (data.topKelas && data.topKelas.length) {
    html += `<div class="stats-section"><h4>Kelas Teraktif</h4>`;
    data.topKelas.forEach((k, i) => {
      const cls = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '';
      html += `<div class="stats-row"><div class="stats-rank ${cls}">${i+1}</div><div class="stats-label">${escapeHtml(k.kelas)}</div><div class="stats-count">${k.count}x</div></div>`;
    });
    html += `</div>`;
  }
  if (data.topStudents && data.topStudents.length) {
    html += `<div class="stats-section"><h4>Siswa Teraktif</h4>`;
    data.topStudents.forEach((s, i) => {
      const cls = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '';
      html += `<div class="stats-row"><div class="stats-rank ${cls}">${i+1}</div><div class="stats-label">${escapeHtml(s.nama)} <span style="color:var(--muted);font-size:10px">(${escapeHtml(s.kelas)})</span></div><div class="stats-count">${s.count}x</div></div>`;
    });
    html += `</div>`;
  }
  if (data.jurusanDist && data.jurusanDist.length) {
    html += `<div class="stats-section"><h4>Distribusi Jurusan</h4>`;
    data.jurusanDist.forEach(j => { html += `<div style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:600"><span>${escapeHtml(j.jurusan)}</span><span>${j.count} (${j.pct}%)</span></div><div class="stats-bar"><div class="stats-bar-fill" style="width:${j.pct}%"></div></div></div>`; });
    html += `</div>`;
  }
  if (data.tujuanDist && data.tujuanDist.length) {
    html += `<div class="stats-section"><h4>Tujuan Terbanyak</h4>`;
    data.tujuanDist.forEach(t => { html += `<div style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:600"><span>${escapeHtml(t.tujuan)}</span><span>${t.count} (${t.pct}%)</span></div><div class="stats-bar"><div class="stats-bar-fill" style="width:${t.pct}%"></div></div></div>`; });
    html += `</div>`;
  }
  statsContent.innerHTML = html;
  const counter = statsContent.querySelector('[data-count]');
  if (counter) {
    const target = +counter.dataset.count;
    const t0 = Date.now(), dur = 1200;
    const tick = () => {
      const t = Math.min((Date.now() - t0) / dur, 1);
      counter.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(tick);
    };
    tick();
  }
}
```


## `public/js/07-admin.js`

```javascript
'use strict';

// ============ PIN & ADMIN ============
let pendingAdminAction = null;
function openPinModal(){ pinInput.value = ''; pinError.textContent = ''; pinModal.classList.add('open'); setTimeout(() => pinInput.focus(), 200); }
async function tryLogin(){
  const pin = pinInput.value.trim();
  if (!/^\d{6,12}$/.test(pin)) { pinError.textContent = 'Masukkan PIN admin 6–12 digit.'; return; }
  const submit = $('pinSubmitBtn'); submit.disabled = true; pinError.textContent = 'Memeriksa PIN...';
  try {
    const response = await fetch('/api/admin/login', {method:'POST', headers:{'Content-Type':'application/json'}, credentials:'same-origin', body:JSON.stringify({pin})});
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || 'PIN tidak valid.');
    pinModal.classList.remove('open'); resetAdminTab();
    if (pendingAdminAction === 'stats') { pendingAdminAction = null; openStats(); }
    else adminModal.classList.add('open');
    showToast({message:'Autentikasi admin berhasil.', type:'ok'});
  } catch (error) { pinError.textContent = error.message || 'Gagal masuk. Coba lagi.'; pinInput.select(); }
  finally { submit.disabled = false; }
}
$('pinSubmitBtn').addEventListener('click', tryLogin);
pinInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryLogin(); });
function resetAdminTab(){
  document.querySelectorAll('.admin-tab').forEach((t, i) => t.classList.toggle('active', i === 0));
  document.querySelectorAll('.admin-content').forEach((c, i) => c.classList.toggle('active', i === 0));
  $('exportStatus').textContent = '';
  $('manageStatus').textContent = '';
  $('dangerStatus').textContent = '';
  $('newPin').value = '';
}
document.querySelectorAll('.admin-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;
    document.querySelectorAll('.admin-tab').forEach(t => t.classList.toggle('active', t === tab));
    document.querySelectorAll('.admin-content').forEach(c => c.classList.toggle('active', c.dataset.content === target));
  });
});
$('exportCsvBtn').addEventListener('click', async () => {
  const status = $('exportStatus');
  status.textContent = 'Memuat data...';
  status.style.color = 'var(--muted)';
  try {
    const res = await adminApi('/api/admin/export');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Export error');
    if (!data.rows || !data.rows.length) { status.textContent = 'Tidak ada data untuk diexport.'; status.style.color = 'var(--err)'; return; }
    downloadCSV(data.headers, data.rows);
    status.textContent = '✓ CSV ter-download (' + data.rows.length + ' baris)';
    status.style.color = 'var(--ok)';
    showToast({message:'CSV berhasil diunduh', type:'ok'});
  } catch (err) {
    status.textContent = '✗ Gagal: ' + err.message;
    status.style.color = 'var(--err)';
    showToast({message:'Gagal ekspor', type:'err'});
  }
});
function downloadCSV(headers, rows){
  const esc = (v) => {
    if (v == null) return '';
    const s = String(v);
    if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  };
  const lines = [headers.map(esc).join(',')];
  rows.forEach(r => lines.push(r.map(esc).join(',')));
  const csv = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'log-lab-' + new Date().toISOString().slice(0,10) + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 100);
}
$('savePinBtn').addEventListener('click', async () => {
  const status = $('manageStatus');
  const newPin = $('newPin').value.trim();
  if (!/^\d{6,12}$/.test(newPin)) { status.textContent = 'PIN harus 6–12 digit angka.'; status.style.color = 'var(--err)'; return; }
  status.textContent = 'Memperbarui PIN...'; status.style.color = 'var(--muted)';
  try {
    const result = await adminApi('/api/admin/change-pin', {method:'POST', body:JSON.stringify({newPin})});
    if (!result.ok) throw new Error(result.error || 'Gagal mengubah PIN.');
    $('newPin').value = ''; status.textContent = 'Hash baru (ADMIN_PIN_HASH): ' + result.data.pinHash; status.style.color = 'var(--ok)';
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(result.data.pinHash).catch(() => {});
    showToast({message:'Hash PIN dibuat. Perbarui Environment Variables Vercel.', type:'info', duration:5000});
  } catch(error) { status.textContent = '✗ ' + error.message; status.style.color = 'var(--err)'; }
});
$('resetPcBtn').addEventListener('click', async () => {
  const ok = await customConfirm({title:'Reset Status PC', message:'Tandai semua PC sebagai kosong?', confirmText:'Reset', danger:true, mood:'confused'});
  if (!ok) return;
  const status = $('manageStatus');
  status.textContent = 'Memproses...';
  status.style.color = 'var(--muted)';
  try {
    await adminApi('/api/admin/reset-pc', {method:'POST', body:JSON.stringify({})});
    status.textContent = '✓ Permintaan reset terkirim.';
    status.style.color = 'var(--ok)';
    showToast({message:'Reset PC dikirim', type:'ok'});
  } catch(_) {
    status.textContent = '✗ Gagal mengirim permintaan.';
    status.style.color = 'var(--err)';
  }
});
$('adminClearHistBtn').addEventListener('click', async () => {
  const ok = await customConfirm({title:'Hapus Riwayat Lokal', message:'Semua riwayat di perangkat ini akan dihapus.', confirmText:'Hapus', danger:true, mood:'sad'});
  if (!ok) return;
  try { localStorage.removeItem('labHistory'); } catch(_){}
  loadHistory();
  $('dangerStatus').textContent = '✓ Riwayat lokal dihapus.';
  $('dangerStatus').style.color = 'var(--ok)';
  showToast({message:'Riwayat lokal dihapus', type:'ok'});
});
$('adminClearAllBtn').addEventListener('click', async () => {
  const ok1 = await customConfirm({title:'Hapus Semua Data Lokal', message:'HAPUS SEMUA DATA LOKAL termasuk sesi aktif?', confirmText:'Ya, lanjut', danger:true, mood:'angry'});
  if (!ok1) return;
  const ok2 = await customConfirm({title:'Konfirmasi Terakhir', message:'Yakin? Data tidak bisa dipulihkan.', confirmText:'Ya, hapus', danger:true, mood:'angry'});
  if (!ok2) return;
  try {
    ['labHistory','sessionStart','sessionNama','sessionKelas','sessionTujuan','sessionPcId','sessionId','lastSubmit','lastNama','lastKelas'].forEach(k => localStorage.removeItem(k));
  } catch(_){}
  loadHistory();
  $('dangerStatus').textContent = '✓ Semua data lokal dihapus. Reload...';
  $('dangerStatus').style.color = 'var(--ok)';
  setTimeout(() => location.reload(), 1500);
});

// Close buttons
document.querySelectorAll('[data-close]').forEach(b => {
  b.addEventListener('click', () => {
    const m = document.getElementById(b.dataset.close);
    if (m) { m.classList.remove('open'); if (b.dataset.close === 'adminModal' || b.dataset.close === 'statsModal') fetch('/api/admin/logout', {method:'POST', credentials:'same-origin'}).catch(() => {}); }
  });
});
[statsModal, pinModal, adminModal].forEach(m => {
  if (!m) return;
  m.addEventListener('click', (e) => { if (e.target === m) { m.classList.remove('open'); if (m === adminModal || m === statsModal) fetch('/api/admin/logout', {method:'POST', credentials:'same-origin'}).catch(() => {}); } });
});
```


## `public/js/08-ui-effects.js`

```javascript
'use strict';

// ============ CUSTOM CONFIRM ============
function customConfirm(opts){
  return new Promise((resolve) => {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop open';
    backdrop.style.zIndex = '3200';
    const card = document.createElement('div');
    card.className = 'modal-card';
    card.style.maxWidth = '400px';
    card.style.transform = 'translateY(0) scale(1)';
    card.innerHTML = `
      <div style="text-align:center;margin-bottom:14px">
        <div class="dialog-mascot" style="display:inline-block;width:64px;height:64px;margin-bottom:8px"></div>
        <h2 style="font-family:'Space Grotesk';font-size:16px;margin:0 0 6px;text-transform:uppercase;letter-spacing:-.3px">${escapeHtml(opts.title || 'Konfirmasi')}</h2>
        <p style="font-size:13px;color:var(--muted);margin:0;line-height:1.5">${escapeHtml(opts.message || '')}</p>
      </div>
      <div class="modal-actions">
        <button type="button" class="action-btn secondary" data-dialog="cancel">${escapeHtml(opts.cancelText || 'Batal')}</button>
        <button type="button" class="action-btn ${opts.danger ? 'danger' : ''}" data-dialog="confirm">${escapeHtml(opts.confirmText || 'Ya')}</button>
      </div>
    `;
    const mini = card.querySelector('.dialog-mascot');
    const tpl = $('mascotTpl');
    if (mini && tpl) {
      mini.appendChild(tpl.content.cloneNode(true));
      const s = mini.querySelector('.mascot-svg');
      if (s) {
        const bob = s.querySelector('.mascot-bob');
        if (bob) bob.style.animationDuration = '2s';
        setRobotMood(s, opts.mood || 'confused');
      }
    }
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    const cleanup = (r) => { backdrop.style.opacity = '0'; setTimeout(() => backdrop.remove(), 200); resolve(r); };
    card.querySelector('[data-dialog="cancel"]').addEventListener('click', () => cleanup(false));
    card.querySelector('[data-dialog="confirm"]').addEventListener('click', () => cleanup(true));
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) cleanup(false); });
  });
}

// ============ TOAST ============
function showToast(opts){
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const t = document.createElement('div');
  t.className = 'toast toast-' + (opts.type || 'info');
  const icons = {ok:'✓', err:'!', info:'i'};
  t.innerHTML = `<span class="toast-icon">${icons[opts.type || 'info']}</span><span>${escapeHtml(opts.message || '')}</span>`;
  container.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.remove(), 300);
  }, opts.duration || 3000);
}

// ============ CONFETTI ============
function confettiBurst(x, y){
  if (reduceMotion()) return;
  const colors = ['#e85d2f','#f2c94c','#111','#15803d','#f5e9d4','#d94435'];
  for (let i = 0; i < 32; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    const size = 6 + Math.random() * 8;
    piece.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${colors[i % colors.length]};border:1.5px solid #111;border-radius:1px;`;
    document.body.appendChild(piece);
    const angle = (Math.PI * 2 * i) / 32 + Math.random() * 0.5;
    const velocity = 180 + Math.random() * 220;
    const dx = Math.cos(angle) * velocity;
    const dy = Math.sin(angle) * velocity - 150;
    const rot = Math.random() * 720 - 360;
    piece.animate([
      {transform:'translate(0,0) rotate(0) scale(1)', opacity:1},
      {transform:`translate(${dx*0.6}px,${dy}px) rotate(${rot*0.5}deg) scale(1)`, opacity:1, offset:0.6},
      {transform:`translate(${dx}px,${dy + 250}px) rotate(${rot}deg) scale(0.6)`, opacity:0}
    ], {duration:1600, easing:EASE_OUT, fill:'forwards'});
    setTimeout(() => piece.remove(), 1700);
  }
}

// ============ BOOT ============
function boot(){
  let start = 0;
  try { start = +localStorage.getItem('sessionStart') || 0; } catch(_){}
  if (start) {
    pageForm.classList.remove('active');
    pageSession.classList.add('active');
    populateSession({
      start,
      nama: localStorage.getItem('sessionNama') || '—',
      kelas: localStorage.getItem('sessionKelas') || '—',
      tujuan: localStorage.getItem('sessionTujuan') || '—',
      pcId: localStorage.getItem('sessionPcId') || '—'
    });
    startTimer(start);
    setupSessionMascots();
  } else {
    prefillForm();
    const g = greetByTime();
    setTimeout(() => setSpeech(g), 400);
    loadPcOptions();
  }
}
boot();
```


## `public/robots.txt`

```text
User-agent: *
Allow: /
Disallow: /api/admin/
```


## `public/site.webmanifest`

```text
{
  "name": "SikLab",
  "short_name": "SikLab",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#f5e9d4",
  "theme_color": "#f2c94c",
  "icons": [
    {
      "src": "/favicon.svg",
      "sizes": "any",
      "type": "image/svg+xml"
    }
  ]
}
```


## `public/sitemap.xml`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://siklab-three.vercel.app/</loc></url></urlset>
```


## `public/styles.css`

```css

:root{
  --bg:#f5e9d4;--card:#fff;--ink:#111;--muted:#555;--line:#111;
  --accent:#e85d2f;--accent-sec:#f2c94c;--err:#b91c1c;--ok:#15803d;
  --red:#d94435;--radius:4px;
}
*{box-sizing:border-box}
@media (prefers-reduced-motion:reduce){*,::before,::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
html,body{margin:0}
body{
  min-height:100vh;background:var(--bg);color:var(--ink);
  font-family:'Public Sans',sans-serif;
  display:flex;justify-content:center;align-items:flex-start;
  padding:24px 16px;
  background-image:linear-gradient(90deg,rgba(17,17,17,.05) 1px,transparent 1px),linear-gradient(0deg,rgba(17,17,17,.05) 1px,transparent 1px);
  background-size:24px 24px;
}
main{width:100%;max-width:560px;background:var(--card);border:3px solid var(--line);box-shadow:6px 6px 0 var(--line);border-radius:var(--radius);overflow:hidden;position:relative}
header{border-bottom:3px solid var(--line);padding:14px 20px;background:var(--accent-sec);display:flex;justify-content:space-between;align-items:center;gap:8px}
h1{font-family:'Space Grotesk',sans-serif;font-size:16px;font-weight:700;margin:0;text-transform:uppercase;letter-spacing:-.3px;line-height:1.2;flex:1}
.header-right{display:flex;align-items:center;gap:6px}
.meta-badge{font-family:'Space Grotesk',ui-monospace,monospace;font-size:11px;font-weight:700;background:var(--ink);color:var(--card);padding:5px 8px;border-radius:2px;white-space:nowrap}
.menu-btn{background:#fff;border:2px solid var(--line);width:32px;height:30px;border-radius:3px;cursor:pointer;font-size:18px;font-weight:700;line-height:1;display:flex;align-items:center;justify-content:center;padding:0;transition:transform .1s,box-shadow .1s}
.menu-btn:hover{box-shadow:2px 2px 0 var(--line);transform:translate(-1px,-1px)}
.page{display:none}
.page.active{display:block}
.page-inner{padding:20px 20px 22px}

/* ===== MASCOT BOX ===== */
.mascot-box{display:flex;align-items:center;gap:10px;background:#fdf6ec;border:2px solid var(--line);padding:8px 12px;margin-bottom:16px;border-radius:var(--radius);min-height:96px;position:relative;overflow:hidden}
.mascot-pals{display:flex;align-items:flex-end;flex-shrink:0;position:relative}
.mascot-stage{width:78px;height:78px;flex-shrink:0;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:transform .15s;position:relative;z-index:2}
.mascot-stage:hover{transform:scale(1.05)}
.mascot-stage:active{transform:scale(.95)}
.mushroom-stage{width:48px;height:48px;flex-shrink:0;display:flex;align-items:center;justify-content:center;margin-left:-14px;margin-bottom:6px;cursor:pointer;transition:transform .15s;position:relative;z-index:1}
.mushroom-stage:hover{transform:scale(1.08) rotate(-5deg)}
.mushroom-stage:active{transform:scale(.95)}
.mascot-svg,.mushroom-svg{width:100%;height:100%;overflow:visible}
.mascot-text{font-size:13px;font-weight:600;line-height:1.4;color:var(--ink);transition:opacity .15s;min-height:36px;display:flex;align-items:center;flex:1;overflow:hidden}
.mascot-text.fading{opacity:0}

/* Momo bukan maskot tetap: hanya muncul di cinematic */
.mushroom-stage{display:none!important}

/* Robot animation primitives */
@keyframes mascotIdle{0%,100%{transform:translateY(0)}50%{transform:translateY(-3.5px)}}
.mascot-bob{animation:mascotIdle 3.5s cubic-bezier(.4,0,.6,1) infinite;transform-origin:center bottom;transform-box:fill-box}
.mascot-tilt{transition:transform .2s cubic-bezier(.34,1.56,.64,1);transform-origin:center bottom;transform-box:fill-box}
.eye-group,.eye-normal,.eye-happy,.eye-confused,.eye-session,.eye-sleepy,.eye-angry,.eye-dizzy,.eye-sad,.eye-excited{transition:opacity .17s ease}
.eye-right-shape{transform-origin:center;transform-box:fill-box;transition:transform .2s ease}
.mascot-arm,.mascot-arm-l,.mascot-arm-r{transform-box:fill-box;transform-origin:center top}
.mascot-mouth{transition:opacity .12s}
.mascot-tongue{opacity:0;transition:opacity .15s}
.brow{transition:all .2s}

/* Mushroom animation primitives */
@keyframes mushIdle{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-2.5px) rotate(2deg)}}
.mush-bob{animation:mushIdle 2.8s cubic-bezier(.4,0,.6,1) infinite;transform-origin:center bottom;transform-box:fill-box}
.mush-tilt{transition:transform .2s cubic-bezier(.34,1.56,.64,1);transform-origin:center bottom;transform-box:fill-box}
.mush-eye,.mush-eye-happy,.mush-eye-wide,.mush-eye-mischief,.mush-eye-sleepy{transition:opacity .15s}
.mush-arm,.mush-arm-l,.mush-arm-r{transform-box:fill-box;transform-origin:center top}
.mush-mouth{transition:opacity .15s}
.mush-cap{transform-box:fill-box;transform-origin:center bottom}

/* ===== FORM ===== */
.field-group{margin-bottom:12px}
.row-fields{display:grid;grid-template-columns:1fr 1fr;gap:12px}
label{display:block;font-family:'Space Grotesk',sans-serif;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:5px;color:var(--ink);transition:transform .15s}
.field-group:focus-within label{transform:translateY(-2px)}
input,select{display:block;width:100%;padding:10px 12px;font:inherit;font-size:14px;border:2px solid var(--line);border-radius:var(--radius);background:#fff;color:var(--ink);transition:border-color .15s,box-shadow .15s}
input:focus,select:focus{outline:none;border-color:var(--accent);box-shadow:3px 3px 0 var(--accent)}
input[readonly]{background:#f0ebe0;color:var(--muted);cursor:default}
.hp{position:absolute;left:-9999px;width:1px;height:1px}
button.action-btn{width:100%;padding:14px;font-family:'Space Grotesk',sans-serif;font-size:15px;font-weight:700;background:var(--accent);color:#fff;border:2px solid var(--line);border-radius:var(--radius);cursor:pointer;text-transform:uppercase;letter-spacing:.5px;box-shadow:4px 4px 0 var(--line);transition:transform .1s,box-shadow .1s,background .15s;min-height:48px;position:relative;overflow:hidden}
button.action-btn:hover:not(:disabled){box-shadow:5px 5px 0 var(--line);background:#d44e22}
button.action-btn:active:not(:disabled){transform:translate(2px,2px);box-shadow:2px 2px 0 var(--line)}
button.action-btn:disabled{opacity:.6;cursor:not-allowed;transform:none;box-shadow:4px 4px 0 var(--line)}
button.action-btn.secondary{background:#fff;color:var(--ink)}
button.action-btn.secondary:hover:not(:disabled){background:#fdf6ec}
button.action-btn.danger{background:#b91c1c}
#msg{margin-top:12px;font-family:'Space Grotesk',sans-serif;font-size:12px;font-weight:600;border-radius:var(--radius);opacity:0;transform:translateY(8px);transition:opacity .25s,transform .25s;pointer-events:none;min-height:0;padding:0;border:0 solid var(--line)}
#msg.visible{opacity:1;transform:translateY(0);padding:10px;border-width:2px}
#msg.ok{background:#dcfce7;color:var(--ok);border-color:var(--ok)}
#msg.err{background:#fee2e2;color:var(--err);border-color:var(--err)}
#msg.info{background:#fef3c7;color:#7c5d0c;border-color:#7c5d0c}
#lain-wrap{display:grid;grid-template-rows:0fr;transition:grid-template-rows .32s cubic-bezier(.4,0,.2,1)}
#lain-wrap.open{grid-template-rows:1fr}
#lain-wrap>.inner{overflow:hidden;min-height:0}
.pc-hint{font-size:11px;color:var(--muted);margin-top:4px;font-family:'Space Grotesk',sans-serif}
.pc-hint.warn{color:var(--err);font-weight:700}
.pc-hint.info{color:#7c5d0c}
#inputPc option:disabled{color:#999}

/* ===== TOOLBAR ===== */
.toolbar{border-top:3px solid var(--line);padding:10px 16px;background:#fff;display:flex;justify-content:space-between;align-items:center;gap:8px;font-family:'Space Grotesk',ui-monospace,monospace;font-size:11px;font-weight:700;flex-wrap:wrap}
.conn-status{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.conn-dot{width:8px;height:8px;border-radius:50%;background:var(--ok);display:inline-block;transition:background .25s;box-shadow:0 0 0 2px rgba(21,128,61,.2);flex-shrink:0}
.conn-dot.offline{background:var(--err);box-shadow:0 0 0 2px rgba(185,28,28,.2)}
.badge-flip{display:inline-block}
.badge-flip.flip{animation:badgeFlip .4s cubic-bezier(.34,1.56,.64,1)}
@keyframes badgeFlip{0%{transform:rotateX(0)}50%{transform:rotateX(90deg)}100%{transform:rotateX(0)}}
.history-toggle{background:var(--accent-sec);border:2px solid var(--line);padding:5px 10px;font:inherit;font-weight:700;color:var(--ink);cursor:pointer;border-radius:var(--radius);transition:box-shadow .1s,transform .1s;min-height:32px}
.history-toggle:hover{box-shadow:3px 3px 0 var(--line);transform:translate(-1px,-1px)}
.history-panel-wrap{display:grid;grid-template-rows:0fr;transition:grid-template-rows .35s cubic-bezier(.4,0,.2,1)}
.history-panel-wrap.open{grid-template-rows:1fr}
.history-panel-wrap>.inner{overflow:hidden;min-height:0}
.history-panel{padding:14px 16px;background:#fdf6ec;border-top:3px solid var(--line);font-size:12px}
.history-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px}
.history-panel h3{font-family:'Space Grotesk',sans-serif;font-size:11px;margin:0;text-transform:uppercase;letter-spacing:.5px}
.small-btn{background:#fff;border:2px solid var(--line);padding:3px 8px;font:inherit;font-family:'Space Grotesk',sans-serif;font-size:10px;font-weight:700;cursor:pointer;border-radius:3px;text-transform:uppercase;transition:background .1s}
.small-btn:hover{background:#f0ebe0}
.small-btn.danger{color:var(--err);border-color:var(--err)}
.history-item{padding:6px 0;border-bottom:1px dashed #ccc;font-family:ui-monospace,monospace;font-size:11px;opacity:0;animation:histIn .32s cubic-bezier(.34,1.56,.64,1) forwards}
@keyframes histIn{to{opacity:1}}
.history-item:last-child{border-bottom:none}

/* ===== SESSION ===== */
.session-header{display:flex;align-items:center;gap:14px;margin-bottom:16px}
.session-info{flex:1;min-width:0}
.session-name{font-family:'Space Grotesk',sans-serif;font-size:17px;font-weight:700;margin:0 0 2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.session-class{font-family:'Space Grotesk',ui-monospace,monospace;font-size:11px;text-transform:uppercase;letter-spacing:.5px;color:var(--muted)}
.timer-display{background:var(--ink);color:var(--accent-sec);border:3px solid var(--line);border-radius:var(--radius);padding:16px 14px;text-align:center;margin-bottom:14px;position:relative;overflow:hidden}
.timer-display::before{content:'';position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,var(--accent-sec),var(--accent),var(--accent-sec));background-size:200% 100%;animation:timerShimmer 3s linear infinite}
@keyframes timerShimmer{0%{background-position:0 0}100%{background-position:200% 0}}
.timer-label{display:block;font-family:'Space Grotesk',sans-serif;font-size:10px;color:var(--bg);letter-spacing:2px;margin-bottom:6px;opacity:.75}
.timer-value{font-family:'Space Grotesk',ui-monospace,monospace;font-size:36px;font-weight:700;letter-spacing:2px;display:inline-block}
.session-meta{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}
.meta-card{border:2px solid var(--line);padding:8px 10px;border-radius:var(--radius);background:#fdf6ec;min-width:0}
.meta-card .k{font-family:'Space Grotesk',sans-serif;font-size:9px;text-transform:uppercase;letter-spacing:.5px;color:var(--muted);margin-bottom:3px}
.meta-card .v{font-family:'Space Grotesk',sans-serif;font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

/* ===== MODAL ===== */
.modal-backdrop{position:fixed;inset:0;background:rgba(17,17,17,.7);display:flex;align-items:center;justify-content:center;padding:16px;z-index:2000;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .2s,visibility 0s linear .2s;backdrop-filter:blur(2px)}
.modal-backdrop.open{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .2s,visibility 0s linear 0s}
.modal-card{width:100%;max-width:480px;background:var(--card);border:3px solid var(--line);box-shadow:8px 8px 0 var(--line);border-radius:var(--radius);padding:18px;transform:translateY(20px) scale(.97);transition:transform .4s cubic-bezier(.34,1.56,.64,1);max-height:90vh;overflow-y:auto;position:relative}
.modal-card::before{content:'';position:absolute;top:0;left:0;right:0;height:4px;background:linear-gradient(90deg,var(--accent),var(--accent-sec),var(--accent))}
.modal-backdrop.open .modal-card{transform:translateY(0) scale(1)}
.modal-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:14px}
.modal-head h2{font-family:'Space Grotesk',sans-serif;font-size:15px;margin:0;text-transform:uppercase;letter-spacing:-.3px}
.modal-close-btn{background:#fff;border:2px solid var(--line);width:30px;height:30px;border-radius:3px;cursor:pointer;font-size:18px;font-weight:700;line-height:1;display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:transform .1s,background .1s}
.modal-close-btn:hover{background:#fee2e2;transform:rotate(90deg)}
.modal-progress{display:flex;gap:6px;margin-bottom:16px}
.modal-progress .dot{flex:1;height:4px;background:#e5e0d4;border-radius:2px;transition:background .25s}
.modal-progress .dot.active{background:var(--accent)}
.modal-progress .dot.done{background:var(--ink)}
.modal-step-wrap{display:grid}
.modal-step{grid-area:1/1;opacity:0;transform:translateX(30px);transition:opacity .3s,transform .4s cubic-bezier(.4,0,.2,1);pointer-events:none}
.modal-step.active{opacity:1;transform:translateX(0)}
.modal-backdrop.open .modal-step.active{pointer-events:auto}
.modal-step.leaving{opacity:0;transform:translateX(-30px)}
.modal-step h2{font-family:'Space Grotesk',sans-serif;font-size:15px;margin:0 0 8px;text-transform:uppercase;letter-spacing:-.3px}
.modal-step p{font-size:13px;line-height:1.5;margin:0 0 10px}
.mono-tip{font-family:ui-monospace,monospace;background:var(--ink);color:var(--accent-sec);padding:2px 6px;border-radius:2px;font-size:11px;font-weight:700;display:inline-block;margin:1px 2px}
.summary{border:2px solid var(--line);border-radius:var(--radius);padding:8px 10px;font-size:12px;margin-bottom:10px;background:#fdf6ec}
.summary .row{display:flex;justify-content:space-between;padding:3px 0;gap:8px}
.summary .row:not(:last-child){border-bottom:1px dashed #ccc}
.summary .k{font-weight:600;color:var(--muted);flex-shrink:0}
.summary .v{font-family:'Space Grotesk',sans-serif;font-weight:700;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.modal-actions{display:flex;gap:8px;margin-top:12px}
.modal-actions .action-btn{flex:1;font-size:13px;padding:12px 8px}
.spinner{display:inline-block;width:14px;height:14px;border:2px solid rgba(255,255,255,.4);border-top-color:#fff;border-radius:50%;animation:spin .7s linear infinite;vertical-align:middle;margin-right:6px}
@keyframes spin{to{transform:rotate(360deg)}}

/* ===== PC PANEL ===== */
.pc-toggle{position:fixed;right:0;top:50%;transform:translateY(-50%);z-index:1800;background:var(--accent);color:#fff;border:3px solid var(--line);border-right:none;border-radius:4px 0 0 4px;padding:12px 6px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px;font-family:'Space Grotesk',sans-serif;font-size:9px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;box-shadow:-4px 4px 0 var(--line);transition:transform .2s,opacity .15s;min-height:44px;min-width:32px}
.pc-toggle:hover{transform:translateY(-50%) translateX(-3px)}
.pc-toggle[aria-expanded="true"]{opacity:0;pointer-events:none}
.pc-toggle-arrow{font-size:14px;line-height:1}
.pc-panel{position:fixed;top:0;right:0;height:100vh;width:320px;max-width:90vw;background:var(--card);border-left:3px solid var(--line);z-index:1900;transform:translateX(100%);transition:transform .35s cubic-bezier(.4,0,.2,1);display:flex;flex-direction:column;box-shadow:-6px 0 0 var(--line)}
.pc-panel.open{transform:translateX(0)}
.pc-panel-head{padding:14px 16px;background:var(--accent-sec);border-bottom:3px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:8px}
.pc-panel-head h3{font-family:'Space Grotesk',sans-serif;font-size:13px;margin:0;text-transform:uppercase;letter-spacing:-.3px}
#pcClose{background:#fff;border:2px solid var(--line);width:30px;height:30px;border-radius:4px;cursor:pointer;font-size:18px;font-weight:700;line-height:1;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.pc-panel-body{flex:1;overflow-y:auto;padding:14px}
.pc-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.pc-card{border:2px solid var(--line);border-radius:4px;padding:8px 10px;background:#fdf6ec;display:flex;flex-direction:column;gap:4px;min-height:62px;transition:transform .15s,box-shadow .15s}
.pc-card:hover{transform:translateY(-1px);box-shadow:2px 2px 0 var(--line)}
.pc-card .pc-id{font-family:'Space Grotesk',sans-serif;font-size:12px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pc-card .pc-status-row{display:flex;align-items:center;gap:6px;font-family:'Space Grotesk',sans-serif;font-size:9px;text-transform:uppercase;letter-spacing:.3px;color:var(--muted)}
.pc-dot{width:8px;height:8px;border-radius:50%;display:inline-block;flex-shrink:0}
.pc-dot.active{background:var(--ok);animation:pcPulse 1.5s ease-in-out infinite}
.pc-dot.idle{background:#b0b0b0}
.pc-dot.offline{background:var(--err)}
.pc-dot.unknown{background:var(--accent-sec)}
@keyframes pcPulse{0%,100%{box-shadow:0 0 0 0 rgba(21,128,61,.4)}50%{box-shadow:0 0 0 4px rgba(21,128,61,0)}}
.pc-loading{grid-column:1/-1;text-align:center;padding:24px 12px;font-size:12px;color:var(--muted);line-height:1.5}
.pc-panel-foot{padding:10px 14px;border-top:3px solid var(--line);display:flex;gap:10px;flex-wrap:wrap;align-items:center;font-size:10px;background:#fdf6ec}
.pc-legend-item{display:flex;align-items:center;gap:4px;font-family:'Space Grotesk',sans-serif;text-transform:uppercase;letter-spacing:.3px;color:var(--ink)}
.pc-refresh{margin-left:auto;padding:5px 9px;border:2px solid var(--line);background:var(--accent-sec);font-family:'Space Grotesk',sans-serif;font-weight:700;text-transform:uppercase;border-radius:4px;cursor:pointer;font-size:10px;transition:transform .1s,box-shadow .1s}
.pc-refresh:hover{box-shadow:2px 2px 0 var(--line);transform:translate(-1px,-1px)}

/* ===== MENU ===== */
.menu-popover{position:absolute;top:60px;right:16px;background:#fff;border:3px solid var(--line);box-shadow:4px 4px 0 var(--line);border-radius:var(--radius);z-index:500;display:none;flex-direction:column;min-width:180px;overflow:hidden}
.menu-popover.open{display:flex;animation:menuPop .2s ease-out}
@keyframes menuPop{from{opacity:0;transform:translateY(-8px) scale(.95)}to{opacity:1;transform:translateY(0) scale(1)}}
.menu-popover button{background:transparent;border:none;padding:12px 16px;text-align:left;font-family:'Space Grotesk',sans-serif;font-size:13px;font-weight:700;cursor:pointer;color:var(--ink);border-bottom:1px solid #e5e0d4;transition:background .1s;display:flex;align-items:center;gap:8px}
.menu-popover button:hover{background:#fdf6ec}
.menu-popover button:last-child{border-bottom:none}

/* ===== STATS ===== */
.stats-hero{text-align:center;padding:16px;background:linear-gradient(135deg,#fdf6ec,#fff5e0);border:2px solid var(--line);border-radius:var(--radius);margin-bottom:14px;position:relative;overflow:hidden}
.stats-hero::before{content:'';position:absolute;top:-20px;right:-20px;width:80px;height:80px;border-radius:50%;background:var(--accent-sec);opacity:.5}
.stats-hero .big-num{font-family:'Space Grotesk',sans-serif;font-size:36px;font-weight:700;color:var(--accent);line-height:1;position:relative}
.stats-hero .small-label{font-family:'Space Grotesk',sans-serif;font-size:10px;text-transform:uppercase;letter-spacing:1px;color:var(--muted);margin-top:4px;position:relative}
.stats-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px}
.stats-cell{padding:10px;border:2px solid var(--line);border-radius:var(--radius);background:#fdf6ec}
.stats-cell .k{font-family:'Space Grotesk',sans-serif;font-size:9px;text-transform:uppercase;letter-spacing:.5px;color:var(--muted);margin-bottom:2px}
.stats-cell .v{font-family:'Space Grotesk',sans-serif;font-size:18px;font-weight:700}
.stats-section{border:2px solid var(--line);border-radius:var(--radius);padding:10px 12px;margin-bottom:10px;background:#fff}
.stats-section h4{font-family:'Space Grotesk',sans-serif;font-size:11px;margin:0 0 8px;text-transform:uppercase;letter-spacing:.5px;color:var(--ink);display:flex;align-items:center;gap:6px}
.stats-row{display:flex;align-items:center;gap:8px;padding:4px 0;font-size:12px}
.stats-row+.stats-row{border-top:1px dashed #e5e0d4}
.stats-rank{width:20px;height:20px;border-radius:50%;background:var(--accent-sec);border:2px solid var(--line);display:flex;align-items:center;justify-content:center;font-family:'Space Grotesk',sans-serif;font-size:10px;font-weight:700;flex-shrink:0}
.stats-rank.gold{background:#f2c94c}
.stats-rank.silver{background:#e0e0e0}
.stats-rank.bronze{background:#e8a87c}
.stats-label{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.stats-count{font-family:'Space Grotesk',monospace;font-size:11px;font-weight:700;background:var(--ink);color:var(--accent-sec);padding:2px 6px;border-radius:2px;flex-shrink:0}
.stats-bar{height:6px;background:#e5e0d4;border-radius:3px;margin-top:3px;overflow:hidden}
.stats-bar-fill{height:100%;background:var(--accent);border-radius:3px;transition:width .4s}

/* ===== ADMIN ===== */
.admin-tabs{display:flex;gap:4px;margin-bottom:12px;border-bottom:2px solid var(--line);padding-bottom:8px;flex-wrap:wrap}
.admin-tab{background:#fff;border:2px solid var(--line);padding:6px 10px;font-family:'Space Grotesk',sans-serif;font-size:11px;font-weight:700;cursor:pointer;border-radius:3px;text-transform:uppercase;transition:background .1s}
.admin-tab.active{background:var(--ink);color:var(--accent-sec)}
.admin-tab:hover:not(.active){background:#fdf6ec}
.admin-content{display:none}
.admin-content.active{display:block;animation:fadeIn .2s}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
.admin-content p{font-size:12px;color:var(--muted);margin:0 0 10px;line-height:1.5}
.admin-action{margin-bottom:10px}
.admin-action label{font-size:10px;margin-bottom:4px}
.admin-action input{margin-bottom:6px}
.admin-action button{font-family:'Space Grotesk',sans-serif;font-size:12px;font-weight:700;padding:8px 12px;border:2px solid var(--line);background:var(--accent-sec);border-radius:3px;cursor:pointer;text-transform:uppercase;transition:transform .1s,box-shadow .1s}
.admin-action button:hover{box-shadow:2px 2px 0 var(--line);transform:translate(-1px,-1px)}
.admin-action button.danger{background:#b91c1c;color:#fff}
.pin-input{font-family:ui-monospace,monospace;letter-spacing:6px;text-align:center;font-size:20px;padding:10px!important}

/* ===== DUO OVERLAY ===== */
.duo-overlay{position:fixed;inset:0;z-index:2400;pointer-events:none;overflow:hidden}
.duo-item{position:absolute;transform-origin:center bottom;will-change:transform,opacity}

/* ===== TOAST / CONFETTI / ZZZ ===== */
.toast-container{position:fixed;top:20px;left:50%;transform:translateX(-50%);z-index:5000;display:flex;flex-direction:column;gap:8px;pointer-events:none;align-items:center;width:calc(100% - 24px);max-width:400px}
.toast{background:#fff;border:3px solid var(--line);box-shadow:4px 4px 0 var(--line);padding:12px 18px;border-radius:var(--radius);font-family:'Space Grotesk',sans-serif;font-size:13px;font-weight:700;display:flex;align-items:center;gap:10px;opacity:0;transform:translateY(-20px);transition:opacity .25s,transform .25s;pointer-events:auto;max-width:100%}
.toast.show{opacity:1;transform:translateY(0)}
.toast-ok{background:#dcfce7;border-color:var(--ok);color:var(--ok)}
.toast-err{background:#fee2e2;border-color:var(--err);color:var(--err)}
.toast-info{background:#fef3c7;border-color:#7c5d0c;color:#7c5d0c}
.toast-icon{font-size:16px;width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;background:currentColor;color:#fff;border-radius:50%;flex-shrink:0}
.confetti-piece{position:fixed;z-index:2600;pointer-events:none}
@keyframes zzzFloat{0%{opacity:0;transform:translate(0,0) scale(.5)}50%{opacity:1}100%{opacity:0;transform:translate(20px,-30px) scale(1.2)}}
.zzz-bubble{position:absolute;top:0;right:-10px;font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:14px;color:var(--ink);pointer-events:none;animation:zzzFloat 1.5s ease-out infinite}

/* ===== SPEECH BUBBLE (duo) ===== */
.duo-speech{position:fixed;background:#fff;border:3px solid var(--line);padding:10px 16px;border-radius:8px;font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:13px;box-shadow:4px 4px 0 var(--line);z-index:2501;max-width:70vw;text-align:center;opacity:0;transform:translate(-50%,10px) scale(.85);transition:opacity .2s,transform .3s cubic-bezier(.34,1.56,.64,1);pointer-events:none}
.duo-speech.show{opacity:1;transform:translate(-50%,0) scale(1)}

/* ===== SPARKLE (momo vanish) ===== */
.spark{position:fixed;z-index:2502;pointer-events:none;font-family:'Space Grotesk',sans-serif;font-weight:700;color:var(--accent-sec);text-shadow:0 0 0 var(--line),1px 1px 0 var(--line),-1px -1px 0 var(--line),1px -1px 0 var(--line),-1px 1px 0 var(--line);font-size:18px;will-change:transform,opacity}

/* ===== RESPONSIVE ===== */
@media (max-width:480px){
  body{padding:12px 8px}
  h1{font-size:14px}
  header{padding:12px 14px}
  .page-inner{padding:16px 14px 18px}
  .mascot-box{padding:8px 10px;min-height:88px;gap:8px}
  .mascot-stage{width:66px;height:66px}
  .mascot-text{font-size:12px}
  .row-fields{grid-template-columns:1fr}
  .timer-value{font-size:26px;letter-spacing:1px}
  .session-meta{grid-template-columns:1fr}
  .modal-card{padding:14px;max-width:100%}
  .modal-actions{flex-direction:column}
  .pc-panel{width:280px}
  .stats-grid{grid-template-columns:1fr}
  .toast{font-size:12px;padding:10px 14px}
  .pc-toggle{padding:10px 5px;font-size:8px}
  .menu-popover{right:8px;min-width:160px}
  .session-header{gap:10px}
  .session-header .mascot-stage{width:66px!important;height:66px!important}
  .timer-display{padding:14px 10px}
  .action-btn{padding:12px;font-size:14px}
}
@media (min-width:481px) and (max-width:900px){
  .mascot-stage{width:74px;height:74px}
}
```


## `scripts/check.js`

```javascript
const fs=require('node:fs');const path=require('node:path');const root=path.join(__dirname,'..');const required=['public/index.html','public/styles.css','public/api-client.js','public/config.js','main.gs','vercel.json','api/visit.js','api/admin/login.js','api/admin/stats.js'];let bad=false;for(const f of required){const ok=fs.existsSync(path.join(root,f));console.log((ok?'OK ':'MISSING ')+f);if(!ok)bad=true;}const jsDir=path.join(root,'public','js');const files=fs.readdirSync(jsDir).filter(f=>f.endsWith('.js')).sort();if(files.length<5){console.log('MISSING frontend modules');bad=true;}for(const f of files){const text=fs.readFileSync(path.join(jsDir,f),'utf8');for(const token of ['API_URL','DEFAULT_PIN','2468','no-cors','adminPin']){if(text.includes(token)){console.log('UNSAFE TOKEN '+token+' in '+f);bad=true;}}console.log('OK public/js/'+f);}process.exit(bad?1:0);
```


## `scripts/hash-pin.js`

```javascript
const crypto=require('node:crypto'); const readline=require('node:readline');
const rl=readline.createInterface({input:process.stdin,output:process.stdout});
rl.question('PIN admin baru (6–12 digit): ',pin=>{rl.close();if(!/^\d{6,12}$/.test(pin)){console.error('PIN harus 6–12 digit.');process.exit(1);}const salt=crypto.randomBytes(16).toString('hex');const hash=crypto.scryptSync(pin,salt,64).toString('hex');console.log('\nADMIN_PIN_HASH=scrypt$'+salt+'$'+hash+'\n');});
```


## `scripts/make-qr.js`

```javascript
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
```


## `scripts/set-domain.js`

```javascript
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
```


## `vercel.json`

```json
{
  "version": 2,
  "cleanUrls": true,
  "trailingSlash": false,
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "Referrer-Policy",
          "value": "strict-origin-when-cross-origin"
        },
        {
          "key": "Permissions-Policy",
          "value": "camera=(), microphone=(), geolocation=()"
        },
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
        }
      ]
    }
  ]
}
```


---

## 12. Catatan kelengkapan

- Jumlah file teks/source yang disertakan: **39**.
- Seluruh file dalam arsip yang dapat dibaca sebagai teks telah dimasukkan secara utuh.
- File biner (jika ada) tidak direpresentasikan sebagai kode teks.
- Fitur baru di Bab 7 adalah spesifikasi perubahan; baseline di Bab 11 tetap menggambarkan isi ZIP asli.
