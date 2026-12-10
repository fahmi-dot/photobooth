# WIREFRAME — Browser Photobooth

Wireframe low-fidelity. Grid mengutamakan satu aksi primer, tanpa horizontal scroll. Semua label contoh adalah bahasa Indonesia.

## Breakpoint dan shell
- Mobile `<600px`: satu kolom, padding 16px, bottom action sticky bila aman.
- Tablet `600–1023px`: max-width 900px, dua kolom untuk preview + kontrol.
- Desktop `≥1024px`: max-width 1200px, preview dominan kiri, kontrol kanan.
- Kiosk `≥1280px`/layar lebar: konten max-width 1440px, kontrol besar, fullscreen opsional.
- Header: logo/nama **Photobooth**, indikator langkah `1 Beranda / 2 Ambil / 3 Edit / 4 Hasil`; back hanya bila aman.

## 1. Beranda (`/`) — FR-001–003, FR-016, FR-018 [DIUBAH — UI FRIENDLY]
```text
[Photobooth]                         [Layar penuh]

        Yuk, buat foto seru!
        Foto tetap di perangkat ini; tidak diunggah.

[1 Pilih mode]  [2 Atur kamera]  [3 Mulai]
[ Foto tunggal (terpilih) ] [ Strip foto ]
                    jika strip:
             [ 3 foto ] [ 4 foto ]

Kamera: [ Depan v ]  (sembunyikan bila satu kamera)
[ i Kamera dipakai saat memotret ]

                         [Mulai foto]

Aksi utama tunggal: Mulai foto. Ikon/ilustrasi kamera sederhana ditemani teks.
```
Mobile menumpuk mode/count/kamera. Tablet+ memberi panel pengaturan di bawah hero. Error fullscreen berupa alert inline dekat tombol.

## 2. Pengambilan Foto (`/capture`) — FR-003–008, FR-018–019 [DIUBAH — UI FRIENDLY]
```text
[< Kembali]  Pengambilan Foto          [Mulai ulang]
              Foto 2 dari 4

        +-----------------------------+
        |         LIVE VIDEO          |
        |          [ 3 ]              |
        |       flash overlay         |
        +-----------------------------+

[Kamera depan] [Kamera belakang]       (hanya pilihan valid)
[Ambil foto]  [Batalkan]
Status: Kamera siap / Menyiapkan kamera…
Countdown: angka 3–2–1 sangat besar + flash singkat saat jepret.
Semua tombol minimal 48px; **Ambil foto** jadi satu aksi utama saat siap.
```
Single menampilkan `Foto 1 dari 1`. Saat countdown, Ambil foto disabled. Kiosk video besar dengan kontrol bawah; mobile video rasio 4:3, tidak crop wajah wajib. Error menggantikan area video dengan pesan + **Coba lagi** + **Kembali ke Beranda**.

## 3. Pratinjau/Edit (`/preview`) — FR-009–013, FR-017–018 [DIUBAH — UI FRIENDLY]
```text
[< Kembali]       Pratinjau / Edit
+----------------------+---------------------------+
|                      | Filter                     |
|   CANVAS HASIL       | [Normal][B&W][Sepia]      |
|  single/strip        | [Vintage][Bright]         |
|                      | Tema                       |
|                      | [Classic][Colorful]       |
|                      | [Minimal][Festival]       |
|                      | Teks [________________]    |
|                      | [ ] Tambahkan tanggal     |
|                      | [Ambil ulang slot]        |
+----------------------+---------------------------+
[Mulai ulang]                         [Simpan foto]
```
Mobile: canvas di atas, kontrol accordion/stack di bawah; strip thumbnail horizontal yang dapat keyboard-focus. **Simpan foto** adalah aksi utama untuk lanjut. Text hint max 80 karakter.

## 4. Hasil dan Unduh (`/result`) — FR-014–020 [DIUBAH — UI FRIENDLY]
```text
[< Kembali]        Hasil dan Unduh       [Mulai baru]

              +----------------+
              |  CANVAS FINAL  |
              +----------------+
Foto tersimpan lokal di perangkat ini.
Format: (o) PNG  ( ) JPEG
[Unduh foto]                         [Bagikan]
```
Desktop preview kiri/aksi kanan; mobile preview full width lalu aksi stacked. **Unduh foto** adalah aksi utama; bagikan tersedia sebagai opsi sekunder.

## Overlay/modal
- Konfirmasi kehilangan sesi: judul, konsekuensi, **Tetap** (secondary), **Lanjutkan** (destructive).
- Error inline tidak memakai modal untuk masalah yang dapat diperbaiki.
- Native permission/share bukan wireframe-controlled.

## Viewport acceptance
- 360×800: semua tombol utama terlihat/scroll vertikal, no horizontal scroll.
- 768×1024: dua kolom Preview boleh jika tiap kolom ≥280px.
- 1440×900: max-width, preview tidak pecah; kiosk target controls ≥48px.

## Assumptions and Open Questions

**Asumsi dan pertanyaan terbuka:**
- Rasio video 4:3 sebagai default presentasi; rasio output mengikuti capture/render FSD.
- Ukuran final output dan tema perlu keputusan produk.
