# Photobooth

## Menjalankan

```bash
npm install
npm run dev
```

Buka URL Vite di browser dengan izin kamera. Semua foto diproses lokal, tanpa backend atau unggahan.

## Tes dan build

```bash
npm test
npm run build
```

## Kolase 2x2

Pilih mode **Strip foto**, lalu **4 foto**. Muncul pilihan **Tata letak**: *Strip vertikal* atau *Kolase 2x2*. Alur pengambilan foto sama; hanya susunan hasil yang berbeda.

## Galeri Operator

Setiap hasil akhir tersimpan otomatis di IndexedDB browser perangkat ini (database `ourshoots`). Pengunjung tidak melihat galeri ini.

- Buka: tekan lama logo **OUR.SHOOTS** selama 3 detik, atau tekan `Ctrl+Shift+G`.
- Pembukaan pertama meminta operator membuat PIN 4–6 angka. Berikutnya galeri meminta PIN itu.
- Di galeri: unduh atau hapus per foto, **Hapus semua**, dan **Ganti PIN**.

> PIN hanya menyembunyikan galeri dari pengunjung. Foto tersimpan tanpa enkripsi di browser perangkat ini. Siapa pun yang bisa membuka devtools browser di perangkat itu dapat membaca fotonya. Kosongkan galeri dengan **Hapus semua** setelah acara.

## Reset otomatis (kios)

Layar Hasil kembali ke Beranda setelah 60 detik tanpa sentuhan atau ketikan. Sepuluh detik terakhir menampilkan peringatan dengan tombol **Tetap di sini**. Timer berhenti saat dialog konfirmasi terbuka atau file sedang disiapkan.
