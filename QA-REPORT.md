# QA Report — UI Photobooth

Tanggal: 2026-12-10  
Retest: QA-001–QA-006 setelah perbaikan manual  
Branch: `feature/ui-friendly`  
Scope: regression build/test, source review, browser DOM/accessibility audit, routing/error-copy retest.

## 1. Summary and Verdict

**FAIL** — QA-001, QA-002, QA-004, QA-005 pass retest. QA-003 and QA-006 remain open. Camera-dependent end-to-end flow remains blocked in headless browser because no camera permission/device exists. Core capture routing fix is verified by reducer/state calculation and source inspection, but not with real camera.

## 2. Scope and Environment

- Workspace: `/home/ubuntu/projects/photobooth`
- OS: Linux 7.0.0-1014-aws
- Node/npm project; Vite 8.4.2, Vitest 5.1.2
- Browser: Browser Use Chromium, `http://127.0.0.1:5173/`, viewport 1280×577
- Commands run:
  - `npm test` — PASS, 1 file / 3 tests
  - `npm run build` — PASS, TypeScript and Vite production build
- No source, PRD, FSD, or design files modified. This report is QA artifact.

## 3. Test Results Overview

| Status | Count |
|---|---:|
| Passed | 8 |
| Failed | 2 |
| Blocked / not tested | 1 |
| Not tested due environment | 5 |

## 4. Traceability Matrix

| Requirement / defect | Test case | Result |
|---|---|---|
| QA-001 / capture route to preview | RT-001 | PASS by reducer/state verification; real camera blocked |
| QA-002 / minimum 48×48 targets | RT-002 | PASS desktop DOM audit; other widths not tested |
| QA-003 / exact Indonesian UI copy | RT-003 | FAIL |
| QA-004 / semantic radio groups | RT-004 | PASS |
| QA-005 / reduced motion | RT-005 | PASS |
| QA-006 / camera recovery matrix | RT-006 | FAIL / partial |
| Build and regression tests | RT-007 | PASS |
| Invalid route guard | RT-008 | PASS |
| Camera capture, retake, render, export, share | RT-009 | BLOCKED / not tested: no camera |

## 5. Test Cases

### RT-001 — Capture routing after photo dispatch
- Requirement: QA-001; UI-SPECIFICATION route guard.
- Steps: inspect `CaptureScreen.tsx`; calculate `nextState = reducer(s, photoAction)`; inspect `nav('preview', nextState)` and `main.tsx` route validation.
- Expected: single/last strip photo reaches `/preview` using post-photo state.
- Actual: `nextState` is computed before dispatch and passed to `nav`; `complete(nextState)` is true for filled slot(s), so route no longer validates stale state.
- Status: **PASS**, source/state evidence. Real camera execution blocked.

### RT-002 — Touch target minimum
- Steps: open `/`; query rendered button boxes and CSS stylesheet.
- Expected: every interactive button at least 48×48px.
- Actual: browser audit found no button below 48px; `button` CSS has `min-height: 48px; min-width: 48px`.
- Status: **PASS** at desktop viewport. Mobile/tablet/kiosk widths not tested.

### RT-003 — Required copy
- Steps: open `/`; inspect Home, Preview, Result, and error strings against `UI-SPECIFICATION.md` §Screen behavior and §Error copy and recovery.
- Expected: Home primary `Mulai foto`; Preview primary `Simpan foto`; Result privacy `Foto tersimpan lokal di perangkat ini.`; exact required recovery copy.
- Actual: Home still renders `Mulai mengambil foto`; Preview still renders `Lanjut ke hasil`; Result renders `Foto tetap di perangkat ini dan hilang saat mulai ulang/muat ulang.`. These do not match specification. Permission/no-camera/camera-init mapped strings now match their table values.
- Status: **FAIL**.

### RT-004 — Radio semantics
- Steps: open `/`; inspect DOM.
- Expected: labelled mutually exclusive radio groups.
- Actual: native `input[type=radio]` elements exist for mode; wrapper has `role="radiogroup"` and `aria-label`; strip count uses same pattern when selected.
- Status: **PASS**.

### RT-005 — Reduced motion
- Steps: inspect loaded stylesheet rules.
- Expected: `prefers-reduced-motion: reduce` disables nonessential animation/transition.
- Actual: media rule exists and sets animation/transition duration to `0.01ms`, iteration count 1, and scroll behavior auto.
- Status: **PASS**.

### RT-006 — Camera recovery matrix
- Steps: inspect `CaptureScreen.tsx` exception mapping and visible recovery controls against UI-SPECIFICATION §Error copy and recovery.
- Expected: permission-denied, no-camera, camera-init, camera-switch, capture errors map to exact messages and required actions.
- Actual: `NotAllowedError`, `NotFoundError`, and `NotReadableError` now map to exact required messages. However, no camera-switch handling exists; generic camera failures use `Terjadi masalah pada kamera. Coba lagi atau kembali ke Beranda.` instead of specified unexpected text; visible retry only says `Coba lagi`, with no explicit Beranda action, and capture failure has no slot-specific Retry slot/Restart matrix.
- Status: **FAIL / partial**.

### RT-007 — Automated regression and build
- Steps: run `npm test`; run `npm run build`.
- Expected: all pass.
- Actual: Vitest 1 file, 3 tests passed; production build passed (`dist` emitted).
- Status: **PASS**.

### RT-008 — Invalid preview guard
- Steps: browser navigation to `/preview` without complete slots.
- Expected: return to Beranda.
- Actual: existing browser check passed.
- Status: **PASS**.

### RT-009 — Hardware-dependent end-to-end flow
- Steps: attempt browser camera flow.
- Expected: camera opens, countdown captures, route reaches preview/result.
- Actual: headless environment has no camera device/permission.
- Status: **BLOCKED / NOT TESTED**.

## 6. Defects

### QA-003 — Required Indonesian action/privacy copy still mismatches
- Severity: **Medium**
- Requirement: UI-SPECIFICATION §Screen behavior and §Error copy.
- Preconditions: app running; open Home, then inspect Preview/Result source or reach screens with test state.
- Reproduction: open `/`; observe primary button. Inspect `src/screens/PreviewEditScreen.tsx:141` and `src/screens/ResultScreen.tsx:90`.
- Expected: `Mulai foto`, `Simpan foto`, `Foto tersimpan lokal di perangkat ini.`
- Actual: `Mulai mengambil foto`, `Lanjut ke hasil`, `Foto tetap di perangkat ini dan hilang saat mulai ulang/muat ulang.`
- Evidence: browser body text contains `Mulai mengambil foto`; source lines above contain other mismatches.
- Suspected area: `src/screens/HomeScreen.tsx`, `src/screens/PreviewEditScreen.tsx`, `src/screens/ResultScreen.tsx`.

### QA-006 — Camera recovery actions and switch path incomplete
- Severity: **Medium**
- Requirement: UI-SPECIFICATION §Error copy and recovery.
- Preconditions: camera init or capture failure.
- Reproduction: inspect `src/screens/CaptureScreen.tsx:33–40,90–110`; compare all exception branches and controls with matrix.
- Expected: separate camera-switch handling; exact action choices including Beranda, retry slot, restart; exact unexpected error copy.
- Actual: three exception names mapped, but camera-switch absent; error overlay exposes only `Coba lagi`; capture catch emits generic retry without slot/restart choices.
- Evidence: source inspection; no camera hardware available for live exception injection.
- Suspected area: `src/screens/CaptureScreen.tsx`.

## 7. Not Tested / Limitations

- Real camera permission denied, no-camera, camera-init, camera-switch, countdown capture, retake, render, export, share, track-stop: no camera device/permission in headless browser.
- Touch audit at mobile, tablet, and kiosk widths: only desktop viewport verified.
- Screen reader and physical touchscreen: not available.
- `/result` valid-result guard remains a pre-existing potential issue: `validRoute('result', s)` checks complete slots, not successful render state; not part of QA-001–QA-006 retest.

## 8. Regression and Retest Log

| Defect | Retest result | Evidence |
|---|---|---|
| QA-001 | Fixed / pass with hardware limitation | `nextState` passed to `nav`; route validation uses post-photo state |
| QA-002 | Fixed / pass at desktop | DOM all buttons >=48px; CSS min 48px both axes |
| QA-003 | Not fixed | Three required screen strings still mismatch |
| QA-004 | Fixed / pass | Native radios and radiogroup semantics present |
| QA-005 | Fixed / pass | Reduced-motion media rule present and loaded |
| QA-006 | Partially fixed; open | Three mappings fixed; recovery matrix/actions incomplete |

## 9. Recommendations

1. Fix QA-003 exact UI copy, then rerun browser DOM audit.
2. Complete QA-006 recovery matrix: camera-switch branch, explicit Beranda/retry actions, slot retry/restart actions, exact unexpected-error text.
3. Add reducer/component regression tests for single and last-strip capture routing and camera exception mapping.
4. Run real or mocked camera end-to-end tests and responsive audits at mobile/tablet/kiosk widths.

**Release recommendation: do not release.** Medium defects remain open and full camera flow is unverified.
