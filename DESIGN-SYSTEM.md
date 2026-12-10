# DESIGN-SYSTEM — Browser Photobooth

## Prinsip [DIUBAH — UI FRIENDLY]
Hangat, ceria, cepat, aman, lokal. Satu fokus utama per layar. Kontras dan fokus selalu terlihat (minimal WCAG AA). Ikon sederhana/ilustrasi selalu ditemani teks untuk kejelasan. Target sentuh minimal 48px untuk aksesibilitas dan pengguna non-teknis.

## Token warna
```text
--ink: #17202A          teks utama (kontras tinggi)
--muted: #5B6573        teks sekunder
--surface: #FFFFFF      kartu/canvas area
--canvas: #F5F7FA       latar aplikasi
--primary: #6D28D9      aksi utama
--primary-hover: #5B21B6
--accent: #F59E0B       countdown/penekanan non-error
--success: #15803D
--danger: #B42318
--danger-bg: #FEF3F2
--border: #D0D5DD
--focus: #0B6EBD        outline 3px
--overlay: rgba(0,0,0,.72)
```
Primary text/background pairs wajib WCAG AA ≥4.5:1; large text ≥3:1. Validasi final dengan contrast checker.

## Tipografi dan ukuran
- Font stack: `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.
- H1 32px/1.2 weight 700; H2 24px/1.25; H3 18px/1.3; body 16px/1.5; small 14px/1.4.
- Mobile H1 28px; countdown 96px desktop/kiosk, 72px mobile; angka tidak terpotong.
- Bahasa Indonesia gunakan sentence case, label ringkas dan deskriptif.

## Spacing, bentuk, elevation
- Unit 4px; spacing umum 8/12/16/24/32/48.
- Radius: 8px input/button, 12px card, 16px preview; kiosk 12px.
- Border 1px `--border`; shadow hanya kartu/dialog, bukan informasi penting.
- Target pointer minimum 48×48px; gap kontrol ≥8px.

## Komponen dan state
| Komponen | Default | Hover/active | Focus | Disabled/loading | Error/success |
|---|---|---|---|---|---|
| Primary button | ungu solid, label aksi | warna lebih gelap | outline focus | opacity + spinner, tetap label | status live setelah selesai |
| Secondary button | putih + border | tint surface | outline focus | tidak clickable | — |
| Destructive | danger, hanya restart/confirm | danger gelap | outline | — | konfirmasi konsekuensi |
| Mode/theme/filter tile | preview mini + label | border accent | outline + selected text | — | selected border + ikon/teks |
| Radio/checkbox | native visible label | — | browser/custom ring | — | error dekat grup |
| Text input | label selalu terlihat | border hover | border focus | — | pesan spesifik + `aria-describedby` |
| Camera selector | select/button | — | outline | disabled bila satu device | fallback ke stream lama |
| Canvas preview | frame + caption | — | bila dapat dipilih | skeleton render | error replacement |
| Thumbnail slot | image/placeholder | — | outline | — | selected/retake status |
| Alert/status | icon + teks, bukan warna saja | — | — | live region sesuai urgensi | recovery action |
| Dialog | focus trap | — | initial focus | — | destructive confirm |

## Motion and feedback
- Countdown angka fade/scale 150–250ms; hormati `prefers-reduced-motion` dengan perubahan instan.
- Flash overlay ≤200ms, tidak stroboscopic dan tidak menghalangi status.
- Loading spinner tidak menggantikan label; gunakan live status.

## Theme identities (minimum)
- **Classic:** bingkai putih, aksen hitam/emas.
- **Colorful:** bingkai warna cerah seimbang, teks tetap kontras.
- **Minimal:** ruang putih luas, garis tipis.
- **Festival:** aksen hangat/meriah tanpa mengurangi keterbacaan.
Implementasi boleh memilih nilai visual turunan, namun nama dan pilihan wajib konsisten.

## Assumptions and Open Questions

**Asumsi dan pertanyaan terbuka:**
- Tema di atas adalah default visual sementara sampai branding/identitas final disetujui.
- Font eksternal, logo event, dan motion duration tambahan tidak diperlukan.
