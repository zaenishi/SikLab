# SikLab 3.0 — Panduan Pemasangan Lengkap

Alur kerja: **Browser siswa → Vercel (`/api/*`) → Google Apps Script (`main.gs`) → Google Spreadsheet.**
Browser tidak pernah tahu URL Apps Script maupun rahasia apa pun.

> Coba dulu tanpa Google/Vercel: `node scripts/demo-server.js` lalu buka http://localhost:3000 (PIN admin demo `123456`).
> Opsi uji sinyal jelek: `DEMO_DELAY=2500 DEMO_FAIL=0.3 node scripts/demo-server.js`.

---

## 1. Siapkan Spreadsheet

1. Buka spreadsheet lama Anda (atau buat baru di sheets.google.com). **Backup dulu:** File → Buat salinan.
2. **File → Setelan → Zona waktu → `(GMT+07:00) Jakarta`** (agar jam dan tanggal rekap benar).
3. Salin **ID spreadsheet** dari URL: `https://docs.google.com/spreadsheets/d/`**`INI_ID_NYA`**`/edit`.

### Struktur sheet (dibuat/diperbaiki otomatis oleh `setup()` — langkah 2)

**Sheet `Log`** — satu baris per kunjungan (header baris 1, kolom A–P):

| Kol | Header | Isi | Contoh |
|---|---|---|---|
| A | `sessionId` | ID unik sesi | `S-3F2A…` |
| B | `waktuMulai` | tanggal+jam masuk | 06/12/2026 08:15:02 |
| C | `nama` | nama siswa/ketua | Andi Wijaya |
| D | `kelas` | kelas | XII TEI 3 |
| E | `jurusan` | diambil dari kelas | TEI |
| F | `tujuan` | keperluan | Ujian |
| G | `pcId` | PC (mode individu) | PC-12 |
| H | `mulaiTime` | jam mulai sesi | 08:15:02 |
| I | `selesaiTime` | jam selesai | 09:40:10 |
| J | `durasi` | lama pemakaian (teks) | 01:25:08 |
| K | `status` | `Aktif` / `Selesai` | Selesai |
| L | `jenisKunjungan` | `individual` / `representative` | individual |
| M | `jumlahPc` | jumlah PC | 1 |
| N | `pcIds` | daftar PC (koma) | PC-03,PC-04,PC-05 |
| O | `groupSessionId` | sama dengan sessionId | S-3F2A… |
| P | `paraf` | tanda tangan (gambar kecil, teks base64) | `data:image/png;base64,…` |

**Sheet `PC_Status`** — 44 baris (header baris 1, kolom A–F):

| Kol | Header | Isi |
|---|---|---|
| A | `pcId` | `PC-01` … `PC-44` |
| B | `nama` | nama tampilan (boleh diubah, mis. "PC-01 (Guru)") |
| C | `status` | `idle` (kosong) / `active` (terpakai) / `offline` (rusak) |
| D | `lastSeen` | waktu terakhir berubah/heartbeat |
| E | `sessionId` | sesi yang sedang memakai PC |
| F | `catatan` | mis. "keyboard rusak" |

**Sheet `Admin_Log`** — jejak tindakan admin (waktu, aksi, detail).
**Sheet `Backup_Log_YYYYMMDD_HHMMSS`** — dibuat otomatis saat *Reset Log* dengan cadangan.

> Sheet lama tetap aman: header yang sudah ada **tidak ditimpa**, kolom yang kurang ditambah di kanan, nama alternatif (mis. `Timestamp`, `PC`) tetap dikenali.
> Ingin menandai PC rusak? Ubah `status` jadi `offline` di sheet **atau** lewat Admin → PC.

---

## 2. Pasang `main.gs` (Apps Script)

1. Di spreadsheet: **Extensions (Ekstensi) → Apps Script**. *(Cara ini membuat script "terikat" sehingga `SPREADSHEET_ID` boleh dikosongkan. Jika Anda memakai project Apps Script lama yang berdiri sendiri, isi `SPREADSHEET_ID` di langkah 4.)*
2. Hapus seluruh isi `Code.gs`, **tempel seluruh isi `main.gs`** dari zip ini, klik **Simpan**.
3. Pastikan runtime **V8** aktif (default proyek baru; proyek lama: ikon roda gigi → Pengaturan Proyek → aktifkan V8).
4. Di **Pengaturan Proyek → Properti Skrip → Tambah properti**:
   - `GATEWAY_SECRET` = teks acak panjang ≥ 32 karakter. Buat dengan `openssl rand -hex 32` (Termux/Linux/Mac) atau pembangkit sandi. **Simpan**, nanti dipakai di Vercel.
   - `SPREADSHEET_ID` = ID dari langkah 1 *(wajib bila script tidak terikat)*.
   - `TIMEZONE` = `Asia/Jakarta` *(opsional)*.
5. Pilih fungsi **`setup`** di bilah atas editor → **Jalankan**. Pertama kali Google meminta izin: **Tinjau izin → pilih akun → Lanjutan → Buka (tidak aman) → Izinkan**. Setelah selesai, cek spreadsheet: sheet `Log`, `PC_Status` (44 PC), `Admin_Log` sudah ada.
6. **Deploy → Deployment baru → jenis "Aplikasi web"**:
   - *Jalankan sebagai*: **Saya**
   - *Yang memiliki akses*: **Siapa saja**
   - **Deploy**, lalu salin **URL aplikasi web** yang berakhiran `/exec`.
7. **Setiap kali mengubah `main.gs`**: Deploy → **Kelola deployment** → ikon pensil → Versi: **Versi baru** → Deploy. (URL tetap sama. Kalau lupa langkah ini, perubahan kode tidak berlaku.)

Tes cepat: buka URL `/exec` di browser → harus tampil `{"ok":true,"app":"SikLab","version":"5.0.0",…}`.

---

## 3. Pasang di Vercel

1. Push folder proyek ke GitHub/GitLab **atau** pakai CLI: `npm i -g vercel`, `vercel login`, `vercel`.
2. **Project → Settings → Environment Variables** (Production + Preview), isi **empat** variabel ini:

| Nama | Nilai |
|---|---|
| `GAS_API_URL` | URL `/exec` dari langkah 2.6 |
| `GAS_GATEWAY_SECRET` | **sama persis** dengan `GATEWAY_SECRET` di Apps Script |
| `SESSION_SECRET` | teks acak lain (`openssl rand -hex 32`), **jangan sama** dengan gateway |
| `ADMIN_PIN_HASH` | hasil `node scripts/hash-pin.js` (bentuk `scrypt$…$…`) |

   Membuat hash PIN: `node scripts/hash-pin.js` → masukkan PIN 6–12 digit → salin baris `scrypt$…`. (Atau nanti lewat Admin → Pengaturan → *Buat Hash PIN*.)
3. **Deployments → Redeploy** (atau `vercel --prod`) agar variabel terbaca.
4. Region fungsi sudah diset ke Singapura (`sin1`) di `vercel.json` agar lebih dekat ke Indonesia.
5. QR code: `node scripts/set-domain.js https://domain-anda.vercel.app`.

### Uji akhir (5 menit)
1. Buka situs → **Admin** → masukkan PIN → tab **Spreadsheet → Cek Koneksi**: semua baris harus ✓ (variabel terpasang, Apps Script terhubung).
2. Kirim satu kunjungan percobaan → cek sheet `Log` (baris baru, kolom `paraf` berisi `data:image/png…`) dan `PC_Status` (PC jadi `active`).
3. Akhiri sesi → `status` jadi `Selesai`, PC kembali `idle`.
4. Admin → **Rekap → Tampilkan → Print A4**: kolom PARAF harus tampil gambar tanda tangan.

---

## 4. Fitur panel Admin (satu tombol "Admin")

| Tab | Fungsi |
|---|---|
| **Statistik** | total, hari ini/7/30 hari, siswa unik, aktif, rata-rata durasi, grafik 14 hari & jam tersibuk, kelas/siswa/jurusan/tujuan teratas, PC terpopuler; filter periode |
| **Rekap** | filter bulan/tahun atau rentang tanggal, tabel + tanda tangan, **Print A4** ala buku kunjungan (judul "Data Kunjungan Lab. Kom SMKN 1 Cikarang Pusat", maks 20 baris per lembar, lembar baru otomatis), unduh **Excel/CSV** |
| **PC** | peta 44 PC; ketuk PC → kosongkan atau tandai **offline** (+catatan); **Reset semua PC** |
| **Spreadsheet** | **Cek Koneksi** (variabel Vercel, Apps Script, kecepatan), **Perbaiki struktur sheet**, **Reset Log** (cadangan otomatis, wajib ketik `RESET`) |
| **Pengaturan** | ubah PIN (membuat hash baru), hapus riwayat/tanda tangan/data lokal perangkat |

Sesi admin berlaku 30 menit (ada hitung mundur), cookie `HttpOnly`.

---

## 5. Pemecahan masalah

| Gejala | Penyebab & solusi |
|---|---|
| Data tidak masuk, PC tetap kosong | Admin → Spreadsheet → **Cek Koneksi**. Merah di variabel = isi di Vercel lalu **Redeploy**. "Apps Script tidak membalas JSON" = deployment bukan *Siapa saja* / belum **Versi baru** / URL bukan `/exec`. |
| "Gateway key tidak valid" | `GAS_GATEWAY_SECRET` (Vercel) ≠ `GATEWAY_SECRET` (Apps Script). Samakan, tanpa spasi. |
| Error "SPREADSHEET_ID belum diatur" | Script tidak terikat ke spreadsheet → isi properti `SPREADSHEET_ID`. |
| Paraf kosong di cetakan | Baris lama (sebelum 3.0) memang tidak menyimpan paraf. Baris baru terisi. Tanda tangan lama di perangkat siswa otomatis dikecilkan saat halaman dibuka. |
| Jam di rekap salah 7 jam | Zona waktu spreadsheet belum Jakarta (File → Setelan) atau isi `TIMEZONE`. |
| PC "terpakai" padahal siswa pulang | Otomatis kosong setelah 3 jam tanpa sinyal; atau Admin → PC → ketuk PC → *Kosongkan*; atau *Reset semua PC*. |
| `ADMIN_PIN_HASH tidak valid` | Harus berbentuk `scrypt$SALT$HASH` (tiga bagian dipisah `$`), ditempel utuh tanpa tanda kutip. |
| "Terlalu banyak percobaan" saat login | Batas 8 percobaan/15 menit per jaringan. Tunggu 15 menit. |
| Sering "Server sibuk" | Banyak siswa mengirim bersamaan; aplikasi mengulang otomatis. Pastikan `main.gs` versi terbaru terdeploy. |

Batas Apps Script gratis: ±20.000 panggilan/hari (akun Google biasa). Versi ini hemat panggilan: status PC di-cache 3–5 detik, heartbeat 2 menit sekali dan satu permintaan per sesi.
