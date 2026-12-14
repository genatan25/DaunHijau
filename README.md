# Daun Hijau

Landing page statis berbahasa Indonesia menggunakan HTML, Tailwind CSS v4 dan JavaScript biasa. Folder `public/` berisi seluruh berkas yang dibutuhkan hosting. Situs memakai jalur absolut dari root domain.

## Menjalankan situs

Gunakan Node.js 24 atau lebih baru. Di PowerShell, jalankan perintah berikut dari folder proyek.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd start
```

Buka http://127.0.0.1:4173/ dan hentikan server dengan Ctrl+C. Jika port dipakai, atur `$env:PORT = 4174` sebelum menjalankan server. Untuk mengubah gaya, gunakan `npm.cmd run watch` di terminal terpisah. Jalankan build kembali sesudah mengedit HTML sumber atau data.

## Mengelola konten

- `src/index.html` memuat susunan beranda. `scripts/build.mjs` membuat halaman statis, metadata, kartu produk, FAQ, informasi privasi, 404, sitemap, robots dan pengalihan domain.
- `src/toko.json` memuat konfigurasi bisnis. Nama Daun Hijau, cakupan Jabodetabek, layanan, garansi dan domain mengikuti asumsi PRD. Konfirmasikan sebelum publikasi.
- `src/katalog.json` berisi enam contoh tanaman beserta nama, deskripsi, teks alternatif dan panduan perawatan. Urutannya sesuai lembar foto di `src/katalog.png`. Tanaman pertama ditampilkan pada hero.
- `src/faq.json` menjadi sumber yang sama untuk halaman dan FAQPage.
- `src/input.css` adalah sumber Tailwind. `public/js/main.js` menangani navigasi, dialog, tombol kembali ke atas dan event klik. FAQ memakai elemen details bawaan.
- Foto ilustrasi dibuat dengan ImageGen. Untuk regenerasi aset dari sumber bawaan, jalankan `npm.cmd run assets` lalu build. Langkah ini menimpa gambar, ikon dan font yang dihasilkan. Bila memakai foto stok asli, pertahankan nama berkas WebP dan proporsi masing-masing atau sesuaikan `scripts/assets.mjs` terlebih dahulu.
- Font Inter dan Plus Jakarta Sans tersedia lokal melalui Fontsource. Ikon menggunakan Lucide dan Font Awesome Brands. Lisensi disertakan dalam folder aset masing-masing.

## Konfigurasi sebelum rilis

| Kunci di toko.json | Isi yang diperlukan |
| --- | --- |
| domain | Domain produksi berawalan https tanpa garis miring di akhir. Pastikan kepemilikan domain. |
| whatsapp | Nomor toko dengan kode 62, hanya digit dalam string. Jika kosong, wa.me membuka pemilih penerima dengan draf pesan. |
| alamat, kota | Alamat jalan dan kota sesuai lokasi usaha |
| jamBuka, jamSchema | Jam layanan yang terbaca dan padanannya untuk schema.org, misalnya `Mo-Sa 08:00-17:00` |
| instagram | Nama akun tanpa tanda @ |
| ga4 | ID pengukuran G-… untuk mengaktifkan Analytics dan memperbarui teks privasi |
| verifikasiGoogle | Nilai content dari tag verifikasi Search Console jika memakai metode HTML |
| jumlahPelanggan, jumlahJenis | Angka yang dapat dibuktikan. Saat kosong, bagian ini menampilkan manfaat layanan. |
| hargaMulai | Objek dengan id tanaman sebagai kunci dan jumlah rupiah sebagai bilangan bulat. Saat kosong, harga ditanyakan lewat WhatsApp. |
| testimoni | Tiga objek ulasan berizin. Setiap objek berisi nama, kota, rating berupa bilangan bulat 1–5, dan ulasan. Saat kosong, halaman mengundang pelanggan berbagi pengalaman dan menu Testimoni disembunyikan. |

Jangan mengisi data kontak, klaim angka atau ulasan rekaan. Jalankan `npm.cmd run build` sesudah perubahan. `npm.cmd test` memeriksa file hasil build, referensi lokal, metadata, FAQ, WhatsApp dan batas ukuran serta melaporkan data yang masih kurang. Peringatan data bisnis tidak menghentikan build pratinjau.

## Penerbitan dan verifikasi

1. Periksa katalog, ketentuan garansi, harga, kontak, izin publikasi ulasan dan kebijakan privasi dengan pengelola toko.
2. Jalankan build. Konfigurasi Netlify ada di `netlify.toml`. Untuk deployment manual, unggah hanya isi `public/`. Hubungkan kedua versi domain, tetapkan domain utama sesuai konfigurasi dan aktifkan HTTPS.
3. Periksa pengalihan 301 HTTP dan domain sekunder, respons 404 untuk alamat yang tidak ada, serta pratinjau WhatsApp. Aturan `_redirects` ditujukan untuk Netlify.
4. Jalankan Rich Results Test pada URL produksi. Verifikasi properti Search Console dan kirim `/sitemap.xml`. Cek indeks setelah 14 hari dan peringkat tiga bulan setelah publikasi.
5. Periksa penerima dan pesan setiap tombol. Di GA4 DebugView pastikan event `click_whatsapp` berisi `cta_location` sesuai tombol. Untuk KPI pemesanan, hitung persentase sesi dengan minimal satu klik ditujukan untuk pesanan atau konsultasi. Kecualikan nilai ulasan dan privasi.
6. Periksa Safari di iPhone, Chrome dan Firefox serta ulangi Lighthouse mobile di hosting. Pantau LCP, CLS dan INP menggunakan data pengguna setelah tersedia.
