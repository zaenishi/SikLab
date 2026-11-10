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
