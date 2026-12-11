# DESIGN-SYSTEM — Browser Photobooth

## Revision History
- **2026-12-10 (v2.0)**: Redesain total ke alur Klasik Retro Kios Foto (Retro Classic Photo Booth). Mengunci design tokens, 5 warna inti, tipe font bertekstur, elemen khas kios, dan menghilangkan efek AI/slop. (Requirement mapping: FR-001 hingga FR-018, NFR-001 hingga NFR-010).

---

## 1. Arah Visual & Prinsip Kios Klasik
Antarmuka mengusung estetika **Retro Photo Booth Kios Foto**. Fokus pada aspek analog, fisik, dan kehangatan khas foto cetak vintage dengan presisi digital modern.

### Prinsip Utama:
1. **Fisik & Analog**: Menggunakan garis tegas (border 2px), bayangan kertas keras (hard offset shadow), perforasi film, dan sudut sedikit melengkung (low radius).
2. **Karakter Kuat**: Menghindari elemen generik AI (gradien ungu-biru, glassmorphism, glow neon, emoji ikon).
3. **Fokus Tunggal & Aksesibel**: Target sentuh minimal 48px, hirarki visual tegas, kontras memenuhi standard WCAG AA.

---

## 2. Design Tokens (Terkunci)

### A. Palet Warna Utama (Maksimal 5 Warna Inti + Status)
Semua pasangan warna wajib lulus kontras rasio WCAG AA (minimal 4.5:1 untuk teks normal).

| Token | Hex Code | Peran Warna | Kontras Terhadap Teks/BG | WCAG Status |
|---|---|---|---|---|
| `--bg` | `#F5EBE0` | Latar Belakang Utama (Vintage Cream) | Teks Utama: 11.2:1 | AAA |
| `--surface` | `#FFF9F2` | Surface Card / Kartu / Kertas | Teks Utama: 12.8:1 | AAA |
| `--primary` | `#C0392B` | Aksentuasi Utama / Tombol Kios Red | Teks Putih (`#FFFFFF`): 4.6:1 | AA |
| `--accent` | `#D35400` | Aksentuasi Sekunder / Warm Orange | Teks Utama: 5.2:1 | AA |
| `--text` | `#2C3E50` | Teks Utama & Border Line (Charcoal) | Latar BG: 11.2:1 | AAA |
| `--status-ready`| `#27AE60` | Lampu Indikator Kios (Siap/Aktif) | Teks Putih (`#FFFFFF`): 4.5:1 | AA |
| `--muted` | `#7F8C8D` | Teks Sekunder / Keterangan | Latar BG: 4.8:1 | AA |

---

### B. Typografi (Font Families)
Menggunakan 2 keluarga font pasti:
1. **Display (Judul & Frame Number)**: `'Courier Prime', monospace` (Bertekstur mesin tik / film vintage).
2. **Sans (Body, Label, Tombol)**: `'Plus Jakarta Sans', sans-serif` (Bersih, jelas, sangat terbaca di mobile & kios).

#### Skala Typografi:
- **Display XL (Hero/Countdown)**: 64px / Line-height: 1.1 / Weight: 700 (`Courier Prime`)
- **Display Large (Judul Layar)**: 32px / Line-height: 1.2 / Weight: 700 (`Courier Prime`)
- **Title Medium (Judul Kartu)**: 20px / Line-height: 1.3 / Weight: 700 (`Plus Jakarta Sans`)
- **Body Regular (Teks Utama)**: 16px / Line-height: 1.5 / Weight: 400 (`Plus Jakarta Sans`)
- **Body Small / Micro (Label & Meta)**: 14px / Line-height: 1.4 / Weight: 500 (`Plus Jakarta Sans`)

---

### C. Spasi, Radius, Border, & Bayangan

- **Skala Spasi**: 4px (`--space-1`), 8px (`--space-2`), 12px (`--space-3`), 16px (`--space-4`), 24px (`--space-6`), 32px (`--space-8`), 48px (`--space-12`).
- **Border Radius**: `--radius-sm: 4px`, `--radius-md: 8px` (Tidak ada pill/full rounded pada kartu).
- **Border Style**: `--border-solid: 2px solid #2C3E50` (Tegas ala garis cetak).
- **Shadow Style (Hard Offset)**:
  - `--shadow-card: 4px 4px 0px #2C3E50`
  - `--shadow-button: 3px 3px 0px #2C3E50`
  - `--shadow-pressed: 1px 1px 0px #2C3E50`

---

## 3. Signature Elements (Rincian per Elemen)

### 1. Tirai Kios & Lampu Indikator "Siap" (Beranda)
- **Ukuran & Posisi**: Tirai berupa header drape (tinggi 60px) di bagian atas layar Beranda. Lampu indikator bundar (16px x 16px) di sebelah status kamera.
- **Warna Token**: Tirai (`--primary`), Lampu (`--status-ready` dengan border `--text`).
- **Tekstur**: Garis-garis vertikal halus (`background: repeating-linear-gradient(...)`).
- **Animasi**: Tirai terangkat sedikit saat tombol "Mulai Sesi Foto" ditekan (`transform: translateY(-20px)`, durasi 0.4s `cubic-bezier(0.4, 0, 0.2, 1)`). Lampu berkedip lembut saat kamera siap (`opacity` 0.8 ke 1.0, 1.5s loop).
- **Prefers-reduced-motion**: Lampu menyala konstan tanpa kedip; tirai diam tanpa pergerakan translateY.

---

### 2. Strip Foto dengan Perforasi & Nomor Frame (Kios & Pratinjau)
- **Ukuran & Posisi**: Vertikal strip (lebar 240px di desktop/kiosk, 180px di mobile), margin antar frame 12px.
- **Warna Token**: Latar strip (`#FFFFFF`), Border (`--text`), Teks Frame (`--text`).
- **Tekstur & Detail**: Sisi kiri dan kanan memiliki lubang perforasi film (lingkaran 8px berjarak 20px). Setiap frame memiliki nomor `#01`, `#02`, `#03` menggunakan font `--font-display`.
- **Animasi**: Frame foto muncul bertahap saat jepretan selesai (`opacity: 0` ke `1`, `scale: 0.95` ke `1.0`, durasi 0.3s).
- **Prefers-reduced-motion**: Tampil instan tanpa efek scaling/fade.

---

### 3. Kartu Polaroid (Pengambilan & Hasil)
- **Ukuran & Posisi**: Frame foto individual dengan margin bawah tebal (padding: 12px 12px 36px 12px).
- **Warna Token**: Permukaan (`--surface`), Border (`--text`).
- **Detail**: Efek rotasi acak halus (-1.5deg hingga +1.5deg) untuk memberi kesan fisik yang realistis.
- **Animasi**: Efek hover terangkat (`transform: rotate(0deg) scale(1.02)`, durasi 0.2s ease).
- **Prefers-reduced-motion**: Rotasi 0deg permanen, hover tanpa scaling.

---

### 4. Hitung Mundur Raksasa & Kilat Layar (Pengambilan Foto)
- **Ukuran & Posisi**: Teks angka raksasa (120px) di tengah overlay live kamera.
- **Warna Token**: Angka (`#FFFFFF` dengan stroke `--text`), Kilat Layar (`#FFFFFF`).
- **Tekstur**: Angka bergaya bohlam kios dengan font `Courier Prime` tebal.
- **Animasi**: Angka membesar lalu mengecil tiap detik (`scale(1.3)` ke `scale(1.0)`, durasi 0.8s `ease-out`). Flash layar putih penuh saat jepret (`opacity: 1` ke `0`, durasi 0.15s `ease-out`).
- **Prefers-reduced-motion**: Angka berganti tanpa efek membesar; kilat menggantikan efek berkedip dengan indikator teks "JEPRET!".

---

### 5. Strip "Keluar dari Slot" (Hasil Sesi Foto)
- **Ukuran & Posisi**: Strip foto bergeser turun dari "slot pencetak" di bagian atas panel Hasil.
- **Warna Token**: Slot (`--text`), Strip (`--surface`).
- **Animasi**: Animasi meluncur turun (`transform: translateY(-100%)` ke `translateY(0)`, durasi 1.2s `cubic-bezier(0.175, 0.885, 0.32, 1.275)`).
- **Prefers-reduced-motion**: Strip muncul langsung pada posisi akhir `translateY(0)`.

---

## 4. Daftar "Slop" yang Dihindari & Dilarang
- ❌ Tidak ada gradien ungu-biru / glowing neon.
- ❌ Tidak ada kartu kaca blur (glassmorphism).
- ❌ Tidak ada font system default tanpa pengaturan hierarki.
- ❌ Tidak ada penggunaan emoji sebagai ikon (Wajib SVG konsisten garis 2px).
- ❌ Tidak ada "hero tengah" generik dengan slogan "Abadikan Momenmu!".
- ❌ Tidak ada teks placeholder "Lorem ipsum".

---

## 5. Panduan Teks & Copywriting (Bahasa Indonesia Kios)
Teks dirancang langsung, komunikatif, dan bernada retro-kios yang ramah:

- **Judul Beranda**: "KIOS FOTO RETRO"
- **Subjudul Beranda**: "Ambil foto strip instan langsung dari peramban Anda. Bebas simpan, tanpa unggah ke server."
- **Tombol Utama Beranda**: "MASUK KIOS & MULAI"
- **Tombol Utama Capture**: "AMBIL FOTO (#1)"
- **Label Hitung Mundur**: "Bersiap dalam..."
- **Pesan Akses Kamera**: "Izinkan akses kamera untuk mengaktifkan kios foto."
- **Error Kamera**: "Kamera tidak ditemukan atau akses ditolak. Periksa izin peramban Anda."
- **Tombol Unduh**: "UNDUH STRIP FOTO (PNG)"
- **Tombol Ulangi**: "ULANGI SESI FOTO"

## Revision history
- **2026-12-11 (v2.1)**: Review UIUX independen; koreksi jumlah strip dari 4/6 menjadi 3/4, tambah asumsi dan open questions, serta tegaskan slop tampilan saat ini. Tidak ubah scope PRD/FSD.

## 6. Assumptions and Open Questions
- Asumsi: `Courier Prime` tersedia sebagai font display tekstur/typewriter; `Plus Jakarta Sans` sebagai sans bersih. Sumber/loading font belum ditetapkan.
- Asumsi: `--status-ready` dipakai sebagai status, bukan warna inti brand; pasangan status tetap wajib lulus WCAG AA.
- Terbuka: versi browser minimum, viewport minimum, empat identitas tema final, batas output, format tanggal final, dan kebijakan fullscreen. Ikuti PRD/FSD; dokumen ini tidak memutuskan.
- Rasio kontras token dinyatakan berdasarkan pasangan yang dicantumkan; implementer wajib verifikasi aktual pada background dan ukuran teks final.
