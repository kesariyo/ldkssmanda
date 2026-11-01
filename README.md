# Ldkssmanda

Buat web master kegiatan LDKS SMANDA sesuai data dan spesifikasi di dokumen terlampir JOSJIS.docx beserta aturan berikut:

1. Sistem Penilaian Individu & Kelompok:
- 5 Hari Kegiatan: Pra-LDKS, Hari Pertama, Hari Kedua, Hari Ketiga, Pasca-LDKS.
- 4 Aspek Individu: Perilaku, Kerapihan, Keaktifan, Kelengkapan.
- Skala nilai input 1-10. Bobot semua aspek rata 25%. Semua panitia bisa menilai; jika ada nilai bentrok dari beberapa panitia, diambil rata-rata.
- Penilaian Kelompok (Kelengkapan, Kerapihan, Kreativitas, Kekompakan) diisi di hari ketiga.
- Leaderboard Individu menampilkan nilai harian dan nilai kumulatif (total jumlah nilai).
- Leaderboard Kelompok menampilkan peringkat kelompok.

2. Sistem Ekonomi Gold Coin (GC) & Transaksi Kelompok:
- Saldo awal setiap kelompok (Pertanian, Peternakan, Perikanan, Perhutanan): 9.000 GC. Tidak ada dompet individu, semua saldo berbasis kelompok.
- Barang dan harga GC:
  * Kipas: 500 GC/pcs
  * Makan 1 kali: 700 GC/kelompok
  * Tempat Tidur: 1000 GC/kelompok
  * Buku: 30 GC/kelompok
  * Pulpen: 10 GC/kelompok
  * Semua Kegiatan: 1500 GC/kelompok
  * Asuransi: 350 GC/orang
  * Snack: 80 GC/pcs
- Fitur QR Code per kelompok dan scanner QR panitia untuk transaksi belanja.
- Fitur Reward GC (tanpa perlu scan QR): input peserta aktif (+30 GC masuk ke saldo kelompok) dan kelompok pemenang debat (+100 GC ke kelompok).
- Fitur riwayat transaksi dan refund pembatalan transaksi belanja.

3. Akses & Data:
- Harus login terlebih dahulu dengan akun panitia yang terdaftar di dokumen.
- Semua panitia memiliki akses penilaian dan transaksi.
- Masukkan data peserta dan pembagian 4 kelompok (Pertanian, Peternakan, Perikanan, Perhutanan) sesuai tabel di dokumen.

4. Desain & Tampilan:
- Nuansa warna kuning dan biru tua, tipografi clean dan mudah dibaca (tidak bikin pusing).
- Tampilan responsive dan ramah digunakan di mobile/tablet panitia.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://ldkssmanda.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d2e461da-9256-420c-af36-2b54bef6e2ff).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
