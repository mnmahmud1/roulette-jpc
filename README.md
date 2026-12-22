# JPC Doorprize Roulette

Aplikasi web undian **Doorprize Roulette** interaktif dan realtime berbasis **HTML5 Canvas**, **JavaScript**, **CSS Native Modern** (tema merah), dan **PHP** dengan penyimpanan konfigurasi serta log aktivitas ke file **JSON**.

---

## Fitur Utama

### 1. Halaman Standby (*Ruang Tunggu*)
- **Latar Belakang Nama Berjalan Acak**: Menampilkan seluruh daftar peserta secara diagonal dan acak memenuhi layar penuh.
- **Tata Letak Proporsional**: Logo JPC Doorprize di bagian atas, judul halaman standby (dapat dikustomisasi), badge jumlah peserta siap diundi, dan tombol **MULAI ROULETTE**.
- **Akses Cepat**: Tombol **Restore / Recent**, **Fullscreen**, dan **Pengaturan** langsung dari halaman standby.

### 2. Transisi Tirai & Grand Opening
- Saat menekan **MULAI ROULETTE**, tirai merah beludru terbuka ke kiri dan kanan.
- Disertai efek **Confetti** (`canvas-confetti`) & **Fireworks** selama **3 detik** serta suara **Opening Grand Ceremony & Tepuk Tangan**.
- Tampilan pemenang saat masuk halaman roulette otomatis bersih (`Siap Mengundi!`) sementara jumlah **Sudah Diundi** dan **Belum Diundi** tetap terjaga.

### 3. Roulette Realtime & Anti-Lag
- **Dua Mode Tampilan** (dapat diatur di *Wheel Design*):
  - **Otomatis (`auto`)**: Memakai **Drum Vertikal** saat peserta aktif `> 40` nama (tetap ringan 60fps untuk 200+ nama panjang) dan **Roda Bulat Klasik** saat `<= 40` nama.
  - **Drum Vertikal (`drum`)**: Tumpukan slot melengkung membentuk siluet setengah lingkaran penuh atas-bawah.
  - **Roda Bulat Klasik (`wheel`)**: Roda setengah lingkaran besar dengan teks selalu tegak dan terbaca di panah penunjuk.
- **Kontrol Spin Fleksibel**:
  - Klik tombol **START** (`1X`) atau klik langsung pada roda/drum.
  - **Drag & Lempar Fisik**: Tarik dan lempar roda/drum dengan mouse atau layar sentuh untuk memutar sesuai kecepatan lemparan.
  - **Multi-Spin (`2X`, `3X`, `4X`, `5X`)**: Setiap pemenang diundi dengan spin-nya masing-masing secara bertahap, ditampilkan ringkas berurutan (`1, 2, 3, ...`), dan disebutkan namanya satu per satu bila *Speak the winning entry* aktif.
- **Statistik Undian & Previous Winner**:
  - Menampilkan rasio (`sudah/total`), **Sudah Diundi**, dan **Belum Diundi**.
  - **Previous Winner** tampil ringkas dalam bentuk list bernomor bila putaran sebelumnya lebih dari `1X`.

### 4. Audio, Efek Kemenangan & Pengaturan Lengkap
- **During-Spin Sound**: `Ticker blip`, `Wooden tick`, `Soft click`, `Casino wheel`, atau `Mute`, lengkap dengan slider volume dan durasi putaran (`1–30` detik).
- **Post-Spin Sound & Speech**: `Sorakan & Tepuk Tangan`, `Success 6`, `Victory Fanfare`, `Bright Chime`, `Applause & Bell`, serta opsi **Speak the winning entry** (Web Speech API).
- **Winner Effects**: Pop-up pemenang, animasi **Confetti** & **Fireworks** berkelanjutan hingga tombol **Lanjut** ditekan, opsi hapus pemenang otomatis setelah 2 detik (*Remove selected item after 2 seconds*), atau hapus manual.
- **Input Peserta Praktis**: Copy-paste daftar nama dengan pemisah baris baru (*Enter*), hapus duplikat, acak urutan, isi contoh, dan kelola daftar sudah diundi.
- **Tema Merah Modern & Fullscreen**: 4 pilihan tema merah (*JPC Crimson*, *Coral Pop*, *Ruby & Gold*, *Velvet Dark Red*), 4 palet warna roda, dan tombol **Fullscreen** di semua halaman.

### 5. Simpan / Restore Konfigurasi & Log JSON
- **Generate Kode Unik**: Setiap konfigurasi (daftar peserta, sudah diundi, dan seluruh pengaturan) disimpan ke `data/configs.json` dengan kode unik (`JPC-XXXXXX`).
- **Restore Instan**: Masukkan kode unik atau pilih langsung dari daftar **Recent Saved Configurations**.
- **Log Aktivitas Realtime**: Setiap pemenang, penghapusan peserta, reset, simpan, dan restore konfigurasi dicatat ke `data/logs.json` dan dapat dilihat atau diunduh langsung dari aplikasi.

---

## Teknologi yang Digunakan

- **Frontend**: HTML5, CSS3 Native (CSS Variables, Grid, Flexbox, Animations), Vanilla JavaScript (ES6+, HTML5 Canvas, Web Audio API, Web Speech API)
- **Efek Confetti**: `canvas-confetti` (`js/confetti.browser.min.js`)
- **Backend & Storage**: PHP 7.4+ (`api.php`) dengan penyimpanan file JSON (`data/configs.json`, `data/logs.json`)

---

## Struktur Folder

```text
roullete-jpc/
├── api.php                     # Backend API PHP untuk simpan/restore config & log JSON
├── index.html                  # Halaman utama (Standby, Roulette, Pop-up & Settings Modal)
├── README.md                   # Dokumentasi proyek
├── assets/
│   └── jpc-logo.png            # Logo JPC Doorprize Roulette
├── css/
│   └── style.css               # Styling CSS native modern bertema merah & responsif
├── data/
│   ├── configs.json            # Penyimpanan konfigurasi & kode unik
│   └── logs.json               # Penyimpanan log undian & aktivitas
└── js/
    ├── app.js                  # Logika utama roulette, drum, drag-throw, multi-spin & API
    ├── audio.js                # Synthesizer Web Audio API & Web Speech API
    ├── confetti.browser.min.js # Library confetti.js
    └── fireworks.js            # Engine animasi fireworks & orchestrator confetti
```

---

## Cara Menjalankan (Lokal dengan XAMPP)

1. Pastikan **XAMPP** (atau web server dengan PHP 7.4+) sudah terpasang.
2. Clone atau salin folder proyek ini ke direktori `htdocs`, misalnya:
   ```text
   C:\xampp\htdocs\roullete-jpc
   ```
3. Jalankan modul **Apache** melalui XAMPP Control Panel.
4. Pastikan folder `data/` memiliki izin tulis agar `api.php` dapat menyimpan `configs.json` dan `logs.json`.
5. Buka browser dan akses:
   ```text
   http://localhost/roullete-jpc/
   ```

---

## Catatan Penggunaan

- Gunakan **Settings → List Nama** untuk menempel daftar peserta (satu nama per baris).
- Klik **Settings → Save / Restore & Log** untuk menyimpan konfigurasi ke JSON dan mendapatkan kode unik (`JPC-XXXXXX`) yang dapat digunakan kembali kapan saja.
- Pastikan audio browser/perangkat aktif untuk mendengar efek suara putaran, opening grand ceremony, sorakan & tepuk tangan, serta pembacaan nama pemenang.
