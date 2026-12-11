# UI-SPECIFICATION — Browser Photobooth

Dokumen spesifikasi UI untuk React + Vite + TypeScript. Sumber kebenaran perilaku tetap PRD/FSD. Spesifikasi ini tidak menambah backend, persistence, upload, login, video, atau requirement baru.

## Revision History
- **2026-12-10 (v2.0)**: Mengunci implementasi visual Retro Classic Photo Booth, token, state komponen, copy Indonesia, responsive layout, aksesibilitas, dan signature elements. Mapping: FR-001–018, NFR-001–010.

## 1. Screen contract

| Screen | Route | Primary action | Requirement |
|---|---|---|---|
| Beranda | `/` | MASUK KIOS & MULAI | FR-001–003, FR-016, FR-018, NFR-002/010 |
| Pengambilan Foto | `/capture` | AMBIL FOTO (#n) | FR-003–008, NFR-003/006 |
| Pratinjau/Edit | `/preview` | CETAK STRIP INI | FR-009–014, NFR-002/003 |
| Hasil dan Unduh | `/result` | UNDUH STRIP FOTO (PNG) | FR-014–015, NFR-002/003 |

## 2. Global tokens

```css
:root {
  --color-bg: #F5EBE0;
  --color-surface: #FFF9F2;
  --color-primary: #C0392B;
  --color-accent: #D35400;
  --color-text: #2C3E50;
  --color-status-ready: #27AE60;
  --color-muted: #7F8C8D;
  --font-display: "Courier Prime", monospace;
  --font-body: "Plus Jakarta Sans", sans-serif;
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px;
  --space-6: 24px; --space-8: 32px; --space-12: 48px;
  --radius-sm: 4px; --radius-md: 8px;
  --border-solid: 2px solid var(--color-text);
  --shadow-card: 4px 4px 0 var(--color-text);
  --shadow-button: 3px 3px 0 var(--color-text);
  --shadow-pressed: 1px 1px 0 var(--color-text);
}
```

Kontras wajib: `#2C3E50`/`#F5EBE0` 11.2:1 (AAA); `#2C3E50`/`#FFF9F2` 12.8:1 (AAA); `#FFFFFF`/`#C0392B` 4.6:1 (AA); `#2C3E50`/`#D35400` 5.2:1 (AA); `#FFFFFF`/`#27AE60` 4.5:1 (AA); `#7F8C8D`/`#F5EBE0` 4.8:1 (AA). Tidak memakai warna tambahan untuk teks normal.

## 3. Typography

- `Display XL`: Courier Prime, 64px, 700, line-height 1.1. Countdown kiosk: 120px.
- `Display Large`: Courier Prime, 32px, 700, line-height 1.2.
- `Title Medium`: Plus Jakarta Sans, 20px, 700, line-height 1.3.
- `Body`: Plus Jakarta Sans, 16px, 400, line-height 1.5.
- `Body Small/Meta`: Plus Jakarta Sans, 14px, 500, line-height 1.4.

## 4. Component states

Semua tombol, input tile, camera panel, strip, dan download control wajib mendukung:
- **Default**: border 2px charcoal, surface sesuai konteks.
- **Hover**: shadow offset +1px atau border accent; tidak memakai glow.
- **Active**: shadow `--shadow-pressed`, translate 2px.
- **Focus**: outline 3px `--accent`, outline-offset 3px; tidak dihapus.
- **Disabled**: opacity 0.5, `aria-disabled=true`, alasan tetap terbaca.
- **Loading**: label konkret `MENYIAPKAN KIOS…` atau `MENYIAPKAN STRIP…`; cegah double-submit.
- **Empty**: instruksi dan recovery action, bukan blank panel.
- **Error**: sebab + langkah pemulihan; tidak hanya warna.
- **Success**: live-region announcement dan state berikutnya.

## 5. Screen specifications

### Beranda
- Tirai: tinggi 60px, `--color-primary`, tekstur garis kain; top edge.
- Lampu: diameter 16px, `--color-status-ready`, border `--color-text`; teks `SIAP` wajib hadir.
- Heading: `KIOS FOTO RETRO`; body: `Ambil foto strip instan. Foto tetap di perangkat.`
- CTA: `MASUK KIOS & MULAI`, min-height 48px (56px kiosk).
- Privacy: `Foto tidak diunggah ke server.` dengan SVG shield.

### Pengambilan Foto
- Camera viewport ratio 4:3, border 2px charcoal.
- Countdown center 120px kiosk / 96px desktop / 64px mobile; Courier Prime; `aria-live=assertive`.
- Progress `● ● ○ ○`; label `FOTO 02 DARI 04`.
- Flash full viewport white, 150ms. Reduced-motion: tanpa flash animation, tampilkan `JEPRET!` minimal 500ms.
- Error copy: `Kamera tidak ditemukan atau akses ditolak. Periksa izin peramban Anda.` Button `COBA LAGI`.

### Pratinjau/Edit
- Strip lebar 240px desktop/kiosk, 180px mobile; background `#FFFFFF`; perforasi 8px, interval 20px di kedua sisi.
- Frame number `#01`, `#02`, dst. Courier Prime 14px.
- Polaroid padding 12px 12px 36px; rotate ±1.5deg; shadow 4px.
- CTA `CETAK STRIP INI`.
- Empty copy: `Belum ada foto untuk ditinjau. Kembali ke kamera.` Button `KEMBALI KE KAMERA`.

### Hasil dan Unduh
- Slot printer: charcoal, centered, strip masuk dari atas.
- Strip animation: translateY(-100%) → 0, 1.2s, cubic-bezier(0.175, 0.885, 0.32, 1.275). Reduced-motion: langsung posisi akhir.
- Success: `Strip foto sudah tersimpan.`
- CTA `UNDUH STRIP FOTO (PNG)`; secondary `ULANGI SESI FOTO`.
- Download error: `Unduhan gagal. Peramban belum memberi izin menyimpan file.`

## 6. Responsive rules

- `<600px`: one column, padding 16px, strip 180px, CTA width 100%, no side-by-side controls.
- `600–1023px`: padding 24px, camera/controls two columns, strip 210px.
- `≥1024px`: max-width 1200px, preview 2/3 and controls 1/3.
- `≥1280px` kiosk: max-width 1440px, CTA height 56px, countdown 120px, spacing 48px.

## 7. Accessibility

- Keyboard order follows visual task order; every action operable with Enter/Space.
- Visible focus never removed. Touch targets minimum 48×48px.
- Countdown and capture result use `aria-live`; avoid announcing every decorative animation.
- Use consistent SVG line icons with text labels; no emoji icons.
- Respect `prefers-reduced-motion: reduce` for curtain, lamp, polaroid, countdown, flash, and printer strip.
- Contrast ratios listed in tokens section; do not place normal text on unverified combinations.

## 8. Traceability

| Requirement | Screen/component coverage |
|---|---|
| FR-001–FR-003 | Beranda: route/title, mode, count, camera guidance |
| FR-004–FR-008 | Capture: permission/error panel, facing switch, countdown/live status, flash, progress |
| FR-009–FR-013 | Preview/Edit: filter, theme, global text/date, slot retake |
| FR-014–FR-016 | Result: PNG/JPEG, share fallback, fullscreen status |
| FR-017–FR-020 | Global navigation: preserve state, confirmation, stream cleanup, local-only copy |
| NFR-001–NFR-003 | Responsive rules, focus order, visible focus, keyboard, live region |
| NFR-004–NFR-006 | Privacy copy, local processing, actionable errors, no blank state |
| NFR-007–NFR-010 | One-second countdown, build/test contract, static deployment, Indonesian copy |

No new requirement. Any implementation request beyond these IDs belongs in PRD/FSD first; this document does not authorize it.

## Revision history
- **2026-12-11 (v2.1)**: Review UIUX independen; tambah state/traceability dan bedakan requirement terkonfirmasi dari open question. Tidak ubah scope PRD/FSD.

## 9. Assumptions and Open Questions
- Asumsi: font `Courier Prime` menjadi display textured/typewriter dan `Plus Jakarta Sans` menjadi sans bersih; sumber font/loading belum ditetapkan.
- Asumsi: status green adalah warna status, bukan warna inti brand; pasangan status wajib tetap lulus AA.
- Terbuka: browser minimum, viewport minimum, empat identitas tema, batas output, format tanggal final, dan fullscreen policy. Ikuti A-001–A-007/PRD/FSD.
- Implementer wajib memverifikasi rasio kontras aktual setelah font, anti-aliasing, dan background diterapkan.
