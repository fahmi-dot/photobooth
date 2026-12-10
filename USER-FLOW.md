# USER-FLOW — Browser Photobooth

Bahasa antarmuka: Indonesia. Semua foto diproses lokal di memori browser; tidak ada akun, upload, atau galeri persisten.

## Aktor dan aturan umum [DIUBAH — UI FRIENDLY]
- Pengunjung memakai ponsel, tablet, desktop, atau kiosk; alur harus bisa dipahami pengguna awam, anak-anak, dan pengguna non-teknis tanpa pengetahuan kamera.
- Beranda memberi panduan singkat: **1 Pilih mode, 2 Atur kamera, 3 Tekan mulai**. Satu layar punya satu aksi utama.
- Copy Indonesia akrab, pendek, konkret. Ikon/ilustrasi sederhana selalu ditemani teks.
- Operator event membantu saat izin kamera/perangkat gagal.
- Tombol utama selalu punya label Indonesia; browser-native permission/share dapat berbeda bahasa (A-006).
- Target sentuh minimal 48×48px. Back mempertahankan sesi. Restart, keluar saat capture, atau reload dapat menghapus sesi setelah konfirmasi bila relevan.
- Animasi mengikuti `prefers-reduced-motion`; countdown tetap terlihat dan diumumkan pembaca layar.

## Arsitektur navigasi
```mermaid
flowchart LR
 H[Beranda /] -->|Mulai| C[Pengambilan Foto /capture]
 C -->|semua slot selesai| P[Pratinjau/Edit /preview]
 P -->|Simpan hasil| R[Hasil dan Unduh /result]
 P -->|Retake| C
 R -->|Edit lagi| P
 R -->|Mulai baru| H
 H -. Fullscreen .-> H
```

## Flow A — foto tunggal (FR-001–008, FR-017–020) [DIUBAH — UI FRIENDLY]
1. Beranda tampil dengan panduan **1 Pilih mode · 2 Atur kamera · 3 Tekan mulai**; mode **Foto tunggal** terpilih default.
2. Pengguna memilih kamera depan/belakang bila pilihan bermakna, lalu dapat memilih **Layar penuh**.
3. Pengguna menekan **Mulai mengambil foto**. Hanya di titik ini aplikasi menjelaskan penggunaan kamera dan meminta izin.
4. Izin diberikan; Capture menampilkan video live, status kamera siap, dan tombol **Ambil foto**.
5. Tombol memulai status 3, 2, 1; setiap angka tampil besar, diumumkan `aria-live="assertive"`; flash singkat saat pengambilan.
6. Stream dihentikan setelah frame tersimpan; aplikasi membuka Preview/Edit.
7. Pengguna memilih filter, tema, teks opsional, tanggal opsional; preview selalu memperbarui.
8. **Lanjut ke hasil** membuka Result. **Unduh PNG/JPEG** membuat file lokal; **Bagikan** memakai Web Share bila tersedia.

## Flow B — strip 3/4 foto (FR-002, FR-006–008, FR-012)
1. Beranda memilih **Strip foto**, lalu memilih **3 foto** atau **4 foto**; jumlah terpilih jelas.
2. Mulai dan izin kamera sama seperti Flow A.
3. Capture mengumumkan `Foto N dari M`; tiap slot menjalankan 3, 2, 1, flash, simpan.
4. Setelah slot terakhir, stream berhenti dan Preview/Edit tampil.
5. Pengguna mengedit global filter/tema/teks/tanggal.
6. Pengguna memilih thumbnail slot dan **Ambil ulang foto ini**. Konfirmasi muncul bila penggantian dapat membuang hasil slot; hanya slot aktif diganti, slot lain dan edit global dipertahankan.
7. Semua slot wajib ada sebelum **Lanjut ke hasil** aktif.

## Flow C — error kamera dan pemulihan (FR-003–005, NFR-006) [DIUBAH — UI FRIENDLY]
```mermaid
stateDiagram-v2
 [*] --> Beranda
 Beranda --> MemintaIzin: Mulai
 MemintaIzin --> Capture: diizinkan
 MemintaIzin --> IzinDitolak: NotAllowedError
 MemintaIzin --> KameraTidakAda: NotFound/no tracks
 MemintaIzin --> GagalInit: NotReadable/init
 IzinDitolak --> MemintaIzin: Coba lagi
 IzinDitolak --> Beranda: Kembali ke Beranda
 KameraTidakAda --> Beranda: Kembali ke Beranda
 GagalInit --> MemintaIzin: Coba lagi
 GagalInit --> Beranda: Kembali ke Beranda
 Capture --> GagalSlot: capture gagal
 GagalSlot --> Capture: Coba lagi slot
 GagalSlot --> Beranda: Mulai ulang
```
- Izin ditolak: “Kami perlu kamera untuk memotret. Izinkan kamera di browser, lalu coba lagi.” Tombol **Coba lagi** dan **Kembali ke Beranda**.
- Kamera tidak tersedia: “Kamera tidak ditemukan di perangkat ini.” Beri **Kembali ke Beranda**; jangan sarankan langkah teknis yang tidak relevan.
- Kamera sedang dipakai/init gagal: “Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.” Tombol **Coba lagi** dan **Kembali ke Beranda**.
- Semua error memakai judul jelas, ikon pendukung, satu aksi pemulihan utama, dan tidak menghapus foto/hasil yang sudah ada.
- Gagal mengganti kamera: pertahankan stream lama, beri status gagal, sediakan retry; jangan blank.
- Gagal capture/render/export: pertahankan slot yang sudah ada; retry bila mungkin, atau kembali Preview/unduh bila hasil valid.

## Flow D — navigasi, retake, restart
- Back dari Preview ke Capture hanya membuka kamera ulang saat retake dipilih; edit tetap tersimpan.
- Back dari Result ke Preview mempertahankan hasil dan edit.
- Keluar dari Capture saat stream aktif: tampilkan dialog **Batalkan sesi?** dengan **Tetap mengambil** / **Batalkan dan kembali**; stop stream setelah keluar.
- **Mulai ulang** di Capture/Preview/Result: konfirmasi kehilangan foto; setelah setuju stop stream, revoke URL, kosongkan sesi, kembali Beranda.
- Reload/visibility loss: hentikan stream dan countdown; sesi tidak dipulihkan (scope FSD).

## Flow E — fullscreen kiosk (FR-016)
1. Pengguna menekan **Layar penuh** lewat gesture.
2. Berhasil: state tombol berubah **Keluar layar penuh**, status diumumkan.
3. Ditolak/tidak didukung: tampilkan info aplikasi tetap dapat digunakan; jangan blokir flow.

## Flow F — hasil, unduh, bagikan (FR-014–015)
1. Result menampilkan output final, pilihan format PNG/JPEG (PNG default).
2. Tekan **Unduh**; tombol loading sampai Blob siap, sukses diumumkan.
3. Jika share didukung, **Bagikan** membuka native share. Sukses tetap di Result.
4. Unsupported, dibatalkan, atau gagal: tampilkan pesan Indonesia dan tombol unduh tetap tersedia; hasil tidak hilang.

## Empty/loading/success states [DIUBAH — UI FRIENDLY]
- Capture sebelum kamera siap: ilustrasi kamera sederhana + teks **Menyiapkan kamera…**; kontrol capture disabled.
- Saat capture: angka countdown besar, flash singkat, dan teks **Foto tersimpan**; status tetap dibaca screen reader.
- Slot kosong: thumbnail placeholder **Belum diambil**, finalize disabled.
- Preview render: **Menyiapkan pratinjau…** tanpa canvas setengah jadi.
- Result export: **Menyiapkan file…**; cegah double-submit.
- Sukses unduh: **Foto berhasil diunduh** dengan ikon sukses; hasil dan aksi lain tetap tersedia.
- Sukses: status non-modal, tidak menghapus focus dari kontrol utama.
- Dengan reduced motion, perubahan angka/status instan; tidak ada scale, fade, atau flash animasi.

## Traceability
FR-001–020 dipetakan pada flow di atas; NFR-001–010 berlaku lintas flow, terutama keyboard, responsive, privacy lokal, timing, browser fallback.

## Assumptions and Open Questions

**Asumsi dan pertanyaan terbuka:**
- A-001–A-007 tetap berlaku sesuai PRD/FSD.
- Open: minimum browser/viewport, identitas visual tema final, batas dimensi/file, wording retake, kebijakan fullscreen; gunakan default FSD sampai disetujui.
