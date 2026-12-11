# USER-FLOW — Browser Photobooth

Bahasa antarmuka: Indonesia. Semua foto diproses lokal dalam memori browser; tidak ada akun, upload, atau galeri persisten.

## Revision History
- **2026-12-10 (v2.0)**: Flow dipetakan ke visual Retro Classic Photo Booth tanpa menambah requirement/fitur. (FR-001–018, NFR-001–010).

## Alur utama

```text
[Beranda]
   │ pilih mode + jumlah frame + kamera
   │ tekan "MASUK KIOS & MULAI"
   ▼
[Pengambilan Foto]
   │ izin kamera → lampu SIAP → countdown → flash → frame tersimpan
   │ ulang sampai jumlah frame terpenuhi
   ▼
[Pratinjau/Edit]
   │ tinjau strip perforasi → pilih gaya yang tersedia → lanjut cetak
   ▼
[Hasil & Unduh]
   │ strip keluar dari slot → unduh PNG / ulangi sesi
```

## Flow detail per layar

### Beranda (`/`)
- Tampilkan tirai merah, status kamera, pilihan mode/count, dan privacy copy.
- Default memilih mode yang tersedia menurut PRD/FSD.
- Aksi primer: **MASUK KIOS & MULAI**.
- Kamera gagal: tampilkan pesan **Kamera tidak ditemukan atau akses ditolak. Periksa izin peramban Anda.** dan **COBA LAGI**.
- Keyboard: urutan fokus mengikuti mode → kamera → CTA → bantuan.

### Pengambilan Foto (`/capture`)
- Minta izin kamera hanya saat flow mulai sesuai FR-003.
- Lampu indikator hijau menunjukkan stream aktif.
- Screen reader menerima status melalui `aria-live`: **Bersiap dalam 3**, **Bersiap dalam 2**, **Bersiap dalam 1**, **Foto diambil**.
- Flash putih 150ms memberi umpan balik visual; reduced-motion memakai teks **JEPRET!**.
- Setelah frame terakhir, otomatis lanjut ke pratinjau sesuai FR-008.
- Error stream: hentikan timer, pertahankan frame yang sudah ada, tawarkan **COBA LAGI**.

### Pratinjau/Edit (`/preview`)
- Tampilkan strip vertikal dengan frame number dan perforasi.
- Aksi primer: **CETAK STRIP INI**.
- Empty: **Belum ada foto untuk ditinjau. Kembali ke kamera.** + **KEMBALI KE KAMERA**.
- Error render: **Strip belum siap dicetak. Coba lagi.**.

### Hasil & Unduh (`/result`)
- Tampilkan slot printer dan animasi strip keluar.
- Aksi primer: **UNDUH STRIP FOTO (PNG)**.
- Aksi sekunder: **ULANGI SESI FOTO**.
- Success announcement: **Strip foto sudah tersimpan.**
- Error download: **Unduhan gagal. Peramban belum memberi izin menyimpan file.**.

## State umum
- **Default**: kontrol tersedia, fokus pertama jelas.
- **Hover**: border/offset shadow bertambah, tanpa glow.
- **Active**: shadow mengecil ke 1px; label tetap terbaca.
- **Focus**: outline 3px `--accent`, offset 3px.
- **Disabled**: opacity 0.5, cursor not-allowed, alasan tetap tersedia sebagai teks.
- **Loading**: label berubah menjadi **MENYIAPKAN KIOS…**, tombol tidak bisa diulang.
- **Empty**: instruksi konkret + aksi pemulihan.
- **Error**: pesan sebab + satu aksi pemulihan.
- **Success**: status singkat di live region dan lanjut ke state berikutnya.

## Responsive behavior
- Mobile: CTA sticky bawah hanya pada layar capture/result bila tidak menutup preview.
- Tablet: preview dan kontrol dua kolom.
- Desktop: preview dominan, kontrol tetap di kanan.
- Kiosk: ukuran CTA 56px, countdown 120px, jarak antar grup 48px.

## 7. Traceability ringkas

| Requirement | Titik flow/UI |
|---|---|
| FR-001–FR-003 | Beranda, izin kamera hanya saat Mulai |
| FR-004–FR-008 | Capture, error recovery, countdown 3-2-1, flash, progress |
| FR-009–FR-013 | Preview/Edit, filter, tema, teks/tanggal, retake slot |
| FR-014–FR-016 | Hasil, PNG/JPEG, Web Share fallback, fullscreen |
| FR-017–FR-020 | Back tanpa kehilangan, restart confirmation, stop stream, lokal |
| NFR-001–NFR-010 | Breakpoint, keyboard/AT, kontras, motion, Bahasa Indonesia |

## Revision history
- **2026-12-11 (v2.1)**: Review UIUX independen; tambah error/empty/recovery traceability dan kunci jumlah strip hanya 3 atau 4. Tidak ubah scope PRD/FSD.

## 8. Assumptions and Open Questions
- Asumsi: format tanggal mengikuti FSD, `DD/MM/YYYY`, waktu lokal perangkat (A-004).
- Asumsi: filter/tema dan teks/tanggal berlaku global untuk strip (A-003; FR-013).
- Terbuka: versi browser minimum, empat identitas tema final, batas dimensi/file, kebijakan fullscreen, dan wording konfirmasi retake; mengikuti PRD/FSD, bukan diputuskan dokumen ini.
- Tidak ada fitur baru. Keputusan visual hanya memetakan requirement yang ada.
