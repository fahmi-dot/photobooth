# Status — Photobooth

- Stage: retro UI + fitur tahap 2 selesai
- Date: 2026-12-14
- Branch kerja: `feature/ui-enhance`
- Scope tahap ini: arah Retro Classic Photo Booth diterapkan ke semua layar; kolase 2x2; Galeri Operator ber-PIN (IndexedDB); reset otomatis layar Hasil. Desain: `docs/superpowers/specs/2026-12-14-retro-ui-and-features-design.md`. Rencana: `docs/superpowers/plans/2026-12-14-retro-ui-and-features.md`.

## File kode berubah (2026-12-14)

- `index.html`, `src/styles/app.css`, `src/main.tsx`
- `src/screens/HomeScreen.tsx`, `CaptureScreen.tsx`, `PreviewEditScreen.tsx`, `ResultScreen.tsx`, baru: `GalleryScreen.tsx`
- `src/domain/types.ts`, `session.ts`, `render.ts`, baru: `gallery.ts`, `useIdleReset.ts`
- baru: `src/components/PinDialog.tsx`, `OperatorAccess.tsx`
- tes: `src/tests/core.test.ts`, `ui.test.tsx`, baru: `gallery.test.ts`, `gallery-ui.test.tsx`, `result-autosave.test.tsx`, `idle-reset.test.tsx`

## Dokumen UI/UX berubah

- `/home/ubuntu/projects/photobooth/DESIGN-SYSTEM.md`
- `/home/ubuntu/projects/photobooth/WIREFRAME.md`
- `/home/ubuntu/projects/photobooth/USER-FLOW.md`
- `/home/ubuntu/projects/photobooth/UI-SPECIFICATION.md`

Keempat dokumen mengunci arah **Retro Classic Photo Booth**: tirai kios dan lampu siap, strip perforasi bernomor, polaroid sedikit berotasi, countdown lampu kios plus flash, serta strip keluar dari slot printer. Copy inti berbahasa Indonesia.

## Token inti

- Warna inti (maksimum lima): `#F5EBE0` cream/background, `#FFF9F2` surface, `#C0392B` merah kios/CTA, `#D35400` aksen/focus, `#2C3E50` charcoal/teks/border.
- Status siap: `#27AE60`; status, bukan warna inti brand.
- Display: `Courier Prime`, monospace, textured/typewriter. Sans: `Plus Jakarta Sans`, sans-serif.
- Spasi: 4, 8, 12, 16, 24, 32, 48px. Radius: 4/8px. Border: 2px solid charcoal. Shadow: hard offset 4/3/1px.
- AA: pasangan teks/token didokumentasikan; fokus 3px accent; target sentuh minimum 48×48px; reduced motion wajib.

## Temuan slop frontend saat ini

- `src/styles/app.css` masih memakai ungu `#6D28D9`, font system, card shadow lembut, radius 8–12px, pill step, dan visual panel aplikasi modern.
- `HomeScreen.tsx`, `CaptureScreen.tsx`, `PreviewEditScreen.tsx`, dan `ResultScreen.tsx` belum memuat signature kios retro yang dispesifikasikan.
- Tampilan sekarang memiliki swatch gradien pada kontrol filter dan warna tema di luar lima warna inti. Dokumen arah tidak mengubah kode pada tahap ini.

## Pertanyaan terbuka

- Versi browser dan viewport minimum.
- Empat identitas tema/frame final.
- Batas dimensi output dan ukuran file.
- Format tanggal final, kebijakan fullscreen, dan copy konfirmasi retake.
- Sumber/loading font final. Semua mengikuti open question PRD/FSD; tidak diputuskan tahap UI/UX.

## Verifikasi

- Dibaca dan diverifikasi: `STATUS.md`, `PRD.md`, `FSD.md`, `UI-CHANGES.md`, frontend saat ini, serta empat dokumen desain.
- Kebutuhan UI berdampak telah ditelusuri ke screen/component/flow di `UI-SPECIFICATION.md` dan `USER-FLOW.md`.
- Error, empty, loading, success, keyboard, screen-reader countdown, responsive mobile/tablet/desktop/kiosk, reduced motion, dan AA didokumentasikan.
- Git diff harus berisi tepat lima file dokumentasi ini: `STATUS.md` dan empat dokumen UI/UX di atas.

Next step: menunggu persetujuan desain sebelum programmer
