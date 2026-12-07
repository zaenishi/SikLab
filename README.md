# SikLab 3.0

Pencatatan kunjungan laboratorium komputer: form siswa (individu / perwakilan kelas), tanda tangan digital, status 44 PC real-time, dan panel **Admin** (statistik, rekap + cetak A4, kelola PC, reset spreadsheet).

**Pemasangan lengkap, struktur sheet, dan pemecahan masalah → [`PANDUAN.md`](PANDUAN.md).**

## Perintah
```bash
npm install          # sekali saja
npm run check        # periksa sintaks, rahasia bocor, jumlah fungsi, uji main.gs
npm test             # uji logika main.gs (66 pemeriksaan, tanpa Google)
npm run demo         # jalankan seluruh aplikasi secara lokal dengan spreadsheet tiruan (PIN 123456)
npm run hash-pin     # buat ADMIN_PIN_HASH
```

## Struktur
```
main.gs                  Backend Google Apps Script (tempel ke Apps Script)
api/visit.js             Mulai / akhiri / heartbeat kunjungan
api/public/pc-status.js  Status PC (di-cache CDN 3 detik)
api/admin/[action].js    Semua endpoint admin dalam satu fungsi
api/_lib/                gas.js (timeout+retry), security.js, http.js
public/                  Frontend (index.html, js/*, styles.css, api-client.js)
scripts/                 check, test-gas, demo-server, hash-pin, make-qr, set-domain
```
