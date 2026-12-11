# WIREFRAME — Browser Photobooth

Wireframe teks final. Arah visual: Retro Classic Photo Booth. Satu aksi primer tiap layar. Semua target sentuh minimal 48px.

## Revision History
- **2026-12-10 (v2.0)**: Mengganti wireframe generik menjadi kios retro dengan tirai, slot printer, strip perforasi, countdown bohlam, serta copy final. Requirement: FR-001–018, NFR-001–010.

## Breakpoint
- Mobile `<600px`: satu kolom; strip 180px; tombol lebar penuh; padding 16px.
- Tablet `600–1023px`: preview kiri, kontrol kanan; strip 210px; padding 24px.
- Desktop `≥1024px`: shell 1200px; preview 2/3 lebar, kontrol 1/3.
- Kiosk `≥1280px`: shell 1440px; tombol utama 56px; countdown 120px; jarak 48px.

## Layar 1 — Beranda `/`

```text
┌─────────────────────────────────────────────────────────────┐
│  [TIRAI MERAH #C0392B / garis kain]              ● SIAP     │
│                                                             │
│              KIOS FOTO RETRO                                │
│  Ambil foto strip instan. Foto tetap di perangkat.           │
│                                                             │
│  [01 PILIH MODE]   [ Foto tunggal ] [ Strip 3 ] [ Strip 4 ]│
│  [02 ATUR KAMERA]  [ Depan ]  [ Belakang ]                   │
│                                                             │
│                    [ MASUK KIOS & MULAI ]                   │
│  SVG shield  Foto tidak diunggah ke server                  │
└─────────────────────────────────────────────────────────────┘
```

Warna: `--bg` latar, `--primary` tirai/CTA, `--surface` kontrol, `--text` judul, `--status-ready` lampu. Judul Courier Prime 32px/700; body Plus Jakarta Sans 16px/400. Tirai 60px di atas; CTA shadow hard offset 3px.

## Layar 2 — Pengambilan Foto `/capture`

```text
┌─────────────────────────────────────────────────────────────┐
│ KIOS FOTO  /  FOTO 02 DARI 04                  [ Keluar ]   │
│ ┌──────────────────────── LIVE CAMERA ────────────────────┐ │
│ │              [Bersiap dalam...]                          │ │
│ │                       3                                  │ │
│ │             [ POSE DI DALAM KOTAK ]                      │ │
│ └──────────────────────────────────────────────────────────┘ │
│         ● ● ○ ○        [ AMBIL FOTO (#2) ]                  │
└─────────────────────────────────────────────────────────────┘
```

Countdown Courier Prime 120px/700, putih dengan stroke `--text`; flash overlay putih 150ms. Progress memakai lingkaran border 2px. Tombol primer tetap satu. Error kamera mengganti preview: "Kamera tidak ditemukan atau akses ditolak. Periksa izin peramban Anda." + `[ COBA LAGI ]`.

## Layar 3 — Pratinjau/Edit `/preview`

```text
┌─────────────────────────────────────────────────────────────┐
│ PRATINJAU STRIP                                             │
│  ┌─o─o─o─────────────────o─o─o─┐       ┌ KONTROL ┐         │
│  │ #01  [ POLAROID FOTO ]      │       │ Gaya    │         │
│  │ #02  [ POLAROID FOTO ]      │       │ [Normal]│         │
│  │ #03  [ POLAROID FOTO ]      │       │ [ CETAK ]│         │
│  └─────────────────────────────┘       └──────────┘         │
└─────────────────────────────────────────────────────────────┘
```

Strip putih 240px desktop/180px mobile dengan perforasi 8px setiap 20px, frame number Courier Prime 14px. Polaroid rotate ±1.5deg, shadow 4px. Tombol cetak/lanjut satu aksi primer.

## Layar 4 — Hasil dan Unduh `/result`

```text
┌─────────────────────────────────────────────────────────────┐
│             HASIL CETAK SIAP                                 │
│                 ┌ SLOT PRINTER ┐                             │
│                 └──────┬──────┘                              │
│                        │  (strip keluar)                     │
│                  [ STRIP FOTO ]                             │
│                                                             │
│              [ UNDUH STRIP FOTO (PNG) ]                     │
│              [ ULANGI SESI FOTO ]                           │
│   Foto disimpan di perangkat Anda; tidak ada unggahan.      │
└─────────────────────────────────────────────────────────────┘
```

Strip masuk dari slot selama 1.2s; reduced-motion langsung tampil. CTA primary merah; ulangi outline charcoal. Empty/error: "Belum ada strip untuk dicetak." / "Gagal menyiapkan file. Coba cetak ulang."

## Design rationale
1. **Tirai merah dan slot printer** membuat struktur kios terbaca tanpa hero generik; sekaligus memberi konteks visual pada FR-001.
2. **Batas charcoal dan shadow offset keras** memberi rasa benda cetak, bukan kartu SaaS; menjaga pemisahan fokus sesuai NFR-002.
3. **Strip perforasi dan nomor frame** menjadikan hasil mudah dipindai serta memperkuat identitas analog (FR-010–013).
4. **Countdown bohlam raksasa** terlihat dari jauh di kiosk dan tetap dibacakan screen reader melalui live region (FR-005, NFR-006).
5. **Satu CTA merah per layar** mengurangi pilihan bagi pengguna awam; target minimal 48px mendukung NFR-003.

## Slop ditemukan pada tampilan sekarang
- Hierarki masih menyerupai panel aplikasi modern; belum ada identitas kios fisik.
- Card putih dan shadow seragam mendominasi; tidak ada variasi permukaan/kertas.
- Belum ada tirai, perforasi, slot printer, countdown bohlam, atau flash bermakna.
- Copy saat ini lebih deskriptif umum; perlu dikunci ke copy kios di design system.
- Implementasi frontend saat ini masih memakai palette ungu, system sans, radius 8–12px, card shadow lembut, pill langkah, dan gradien swatch. Ini bertentangan dengan arah kios retro; dokumen desain ini belum mengubah kode.

## Revision history
- **2026-12-11 (v2.1)**: Review UIUX independen; koreksi wireframe count ke Foto tunggal/Strip 3/Strip 4 dan catat slop frontend terverifikasi. Tidak ada kode atau scope baru.

## Assumptions and Open Questions
- Asumsi: count strip hanya 3 atau 4; tidak ada Strip 6 (FR-002, FR-008).
- Asumsi: format tanggal `DD/MM/YYYY` lokal, serta filter/tema/teks/tanggal global untuk strip, mengikuti FSD/PRD.
- Terbuka: versi browser/viewport minimum, identitas empat tema, batas dimensi output, kebijakan fullscreen, dan wording konfirmasi retake. Semua tetap keputusan PRD/FSD.
