# UI-SPECIFICATION — Browser Photobooth

Dokumen implementasi UI React + Vite + TypeScript. Sumber kebenaran perilaku: PRD/FSD; UI tidak menambah backend, persistence, upload, atau fitur deferred.

## Screen list dan route
| Screen | Route | Tujuan | Requirement |
|---|---|---|---|
| Beranda | `/` | pilih mode/count, kamera, fullscreen, mulai | FR-001–003, FR-016, FR-018, NFR-002/010 |
| Pengambilan Foto | `/capture` | live preview, countdown, slot progress, retake | FR-003–008, FR-018–019, NFR-003/006/007 |
| Pratinjau/Edit | `/preview` | render, filter/theme, overlay, retake slot | FR-009–013, FR-017–018, NFR-002/003 |
| Hasil dan Unduh | `/result` | final render, PNG/JPEG, share, restart | FR-014–020, NFR-004–006/010 |

Guard: `/preview` hanya jika semua slot terisi; `/result` hanya setelah hasil valid; route invalid/missing state kembali `/`. Back mempertahankan reducer state.

## Layout rules
- Shell full viewport, background `--canvas`, content max-width 1200px (kiosk 1440px), padding 16/24/32px per breakpoint.
- Mobile `<600`: satu kolom; controls stack; action utama sticky bottom hanya jika tidak menutup content dan safe-area diperhitungkan.
- Tablet `600–1023`: Preview/Result dua kolom bila ruang cukup; Capture video tetap centered.
- Desktop `≥1024`: grid `minmax(0,1fr) 360px`; preview left, controls right; Result actions right.
- Kiosk `≥1280`: control sizes ≥48px, content centered, no auto-fullscreen; explicit gesture only (A-007).
- `overflow-x:hidden` bukan pengganti layout benar; semua content wajib reachable dengan vertical scroll.

## Screen behavior
### Beranda [DIUBAH — UI FRIENDLY]
Default `single`, count `1`. Panel mode/count/kamera ditata dalam urutan jelas: **1 Pilih mode, 2 Atur kamera, 3 Mulai**. Ikon sederhana digunakan untuk setiap mode. Copy privacy: “Foto tersimpan di perangkat ini.” Mulai tombol utama: **Mulai foto**.

### Capture [DIUBAH — UI FRIENDLY]
Video `playsInline muted autoplay`. Tampilkan status kamera. Countdown: angka 3, 2, 1 tampil besar dengan flash singkat saat jepret, disertai pengumuman `aria-live="assertive"`. Tombol utama: **Ambil foto** (ukuran 48px+). Kegagalan slot: pertahankan hasil, tampilkan error ramah, tawarkan **Coba lagi slot** atau **Mulai ulang**.

### Preview/Edit [DIUBAH — UI FRIENDLY]
Canvas + kontrol filter/tema/teks/tanggal ditata agar tidak tertumpuk di ponsel. **Simpan foto** adalah aksi utama. Thumbnail strip dapat dipilih dengan keyboard. Retake: konfirmasi bila slot sudah terisi.

### Result [DIUBAH — UI FRIENDLY]
Aksi utama: **Unduh foto** (PNG default). Format tersedia sebagai opsi radio. Tombol **Bagikan** bersifat sekunder bila didukung. Copy privacy: “Foto tersimpan lokal di perangkat ini.”

## Component inventory and states
| Component | Required states/behavior | Accessibility |
|---|---|---|
| `AppShell/StepIndicator` | current, complete, unavailable | landmark `main`, current step `aria-current` |
| `ModeSelector` | single/strip selected, keyboard roving or radio | labelled radiogroup |
| `CountSelector` | 3/4 visible only strip, selected | radiogroup, selected announced |
| `CameraSelector` | front/back, one-device hidden/disabled, switch failure | label + status |
| `CameraPreview` | preparing, ready, countdown, flash, error, stopped | video label; no audio |
| `CountdownStatus` | 3,2,1,captured, aborted | visible number + assertive live region |
| `ProgressIndicator` | N/M, empty/complete | `aria-live=polite` |
| `FilterPicker/ThemePicker` | default, selected, focus, disabled during render | labelled group; text labels not color-only |
| `CanvasPreview` | loading, valid, render error | descriptive `aria-label`, fallback text |
| `SlotThumbnail` | empty, filled, selected, retake pending | button label includes slot number/status |
| `TextField/DateToggle` | empty, filled, max length, validation | visible label, described hint/error |
| `FormatSelector` | PNG/JPEG selected | radio group |
| `Alert` | info/error/success, recovery action | `role=alert` only urgent errors |
| `ConfirmDialog` | open/closed, focus trap, cancel/confirm | dialog label, Escape cancel |
| `Download/Share/Fullscreen` | idle, busy, success, unsupported, cancelled, failed | busy announced; focus retained sensibly |

## Design tokens
Implement token values from DESIGN-SYSTEM.md: ink `#17202A`, muted `#5B6573`, canvas `#F5F7FA`, surface `#FFF`, primary `#6D28D9`, primary-hover `#5B21B6`, accent `#F59E0B`, success `#15803D`, danger `#B42318`, border `#D0D5DD`, focus `#0B6EBD`; 4px spacing scale; radius 8/12/16; body 16px; target minimum 48px.

## Error copy and recovery [DIUBAH — UI FRIENDLY]
| Code | Indonesian message (Ramah & Actionable) | Action |
|---|---|---|
| `permission-denied` | “Kami perlu izin kamera untuk memotret. Izinkan kamera di pengaturan browser, lalu coba lagi.” | Coba lagi / Beranda |
| `no-camera` | “Kamera tidak ditemukan di perangkat ini.” | Beranda |
| `camera-init` | “Kamera sedang dipakai aplikasi lain. Tutup aplikasi tersebut, lalu coba lagi.” | Coba lagi / Beranda |
| `camera-switch` | “Kamera tidak dapat diganti. Kamera sebelumnya tetap digunakan.” | Tutup / Coba lagi |
| `capture` | “Foto belum berhasil diambil. Coba lagi.” | Retry slot / Restart |
| `render` | “Pratinjau belum dapat dibuat. Coba lagi.” | Retry / kembali |
| `export` | “File belum dapat dibuat. Coba lagi atau pilih format lain.” | Retry / format lain |
| `share` | “Berbagi tidak tersedia atau dibatalkan. Unduh foto sebagai gantinya.” | Unduh |
| `fullscreen` | “Layar penuh tidak tersedia. Aplikasi tetap dapat digunakan.” | Tutup |
Unexpected error: “Terjadi masalah. Coba lagi atau kembali ke Beranda.”

## Responsive and input rules
- Keyboard order mengikuti visual: header/back, primary content, controls, footer actions.
- `:focus-visible` outline 3px `--focus`, offset 2px; jangan remove outline.
- Touch/pointer target ≥48×48, gap ≥8; no hover-only behavior.
- Safe-area padding mobile; dialog scrolls internally; no clipped focus.
- Respect `prefers-reduced-motion`; no flashing beyond brief capture flash.

## Accessibility requirements
- Semantic landmarks: `header`, `main`, `nav` where relevant; one H1 per screen.
- Every control has accessible Indonesian name; icons paired with text or `aria-label`.
- Radio groups use `fieldset/legend`; errors linked by `aria-describedby`.
- Countdown visible plus `aria-live="assertive"`; progress polite. Do not announce every decorative change.
- Contrast WCAG AA; status uses icon/text, not color alone.
- Dialog focus trap, initial focus on safe action, Escape closes non-destructive dialogs; return focus to opener.
- Canvas has text alternative describing photo state; keyboard can select filter/theme/slot and activate all actions.
- Test keyboard-only, screen reader, zoom/reflow, and mobile touch in target browsers.

## Privacy/security UI constraints
Show local-only copy on Beranda and Result. Never put photo/session/text in URL, logs, localStorage, referrer, or third-party services. Stop tracks and revoke object URLs on exit/restart. No upload indicator or cloud language.

## Traceability table
| Requirement | Screen/component |
|---|---|
| FR-001–002 | Shell, Beranda ModeSelector/CountSelector |
| FR-003–008 | Beranda guidance, Capture CameraPreview/Countdown/Progress |
| FR-009–013 | Preview CanvasPreview, FilterPicker, ThemePicker, overlays, SlotThumbnail |
| FR-014–015 | Result FormatSelector, Download, Share fallback |
| FR-016 | Beranda/Result Fullscreen control + fallback |
| FR-017–019 | Shell navigation, ConfirmDialog, camera lifecycle |
| FR-020 | privacy copy, local renderer/export, absence of upload |
| NFR-001–003 | responsive rules, semantic controls, focus/status |
| NFR-004–006 | privacy constraints, error table, recovery paths |
| NFR-007 | CountdownStatus timing/flash |
| NFR-008–009 | implementation validation/deployment outside UI |
| NFR-010 | all labels, copy, errors in Indonesian |

## Assumptions and Open Questions

**Asumsi dan pertanyaan terbuka:**
- A-001–A-007 dan FSD defaults berlaku.
- Product approval masih diperlukan untuk browser minimum, exact viewport matrix, final theme branding, output ceiling, date/text strip policy, retake wording, fullscreen policy, offline/PWA.
- Programmer wajib menjalankan `npm run build`, `npm test`, dan manual browser/accessibility matrix setelah implementasi.
