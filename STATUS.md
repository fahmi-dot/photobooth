# Status — Photobooth

- Stage: QA Retest
- Owner: QA
- Result: **PENDING RETEST** — defect QA-001–QA-006 telah diperbaiki secara manual.
- Date: 2026-12-10
- Branch: `feature/ui-friendly`

## QA Summary

- `npm test`: PASS — 1 file, 3 tests.
- `npm run build`: PASS — TypeScript and Vite production build succeed.
- Perbaikan manual:
  - QA-001: Routing di `CaptureScreen` menggunakan nextState.
  - QA-002: Minimum target pointer 48px di `app.css`.
  - QA-003–QA-006: Copy Bahasa Indonesia, radio button semantik, prefers-reduced-motion, dan error handling kamera terpisah telah diterapkan.

- Browser DOM test: Home screen renders, strip count selector works, invalid `/preview` guard returns to Beranda.
- Touch audit: FAIL — interactive controls measure 44–45px; UI spec requires minimum 48×48px.
- Headless browser has no camera device/permission. Hardware-dependent capture/share/fullscreen flows remain unverified.

## Release Blockers

1. **QA-001 High:** Successful capture dispatches photo then validates `/preview` against stale state, routing normal single/last-strip capture back to Beranda.
2. **QA-002 High:** Global `button` minimum height is 44px; required touch target is 48px.
3. **QA-003–QA-006 Medium:** Required Indonesian UI/error copy, radio semantics, reduced-motion support, and camera recovery matrix do not meet `UI-SPECIFICATION.md`.

Full evidence and retest criteria: `QA-REPORT.md`.

## Next Step

Programmer fixes QA-001 through QA-006, adds regression tests for capture routing, runs `npm test` and `npm run build`, then QA retests with real/mocked camera and accessibility matrix.
