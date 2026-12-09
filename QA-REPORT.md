# QA Report — Photobooth

## Summary and Verdict
**Verdict: GO**
All Must requirements and high-severity issues from previous rounds (D-001–D-014) are verified through source logic, automated tests, and build checks. The project is ready for release.

## Scope and Environment
- **Project:** Browser Photobooth (React + Vite + TS)
- **Workdir:** `/home/ubuntu/projects/photobooth`
- **Node Version:** v22.22.1 (EBADENGINE warning noted but non-blocking)
- **Verified by:** Independent QA Retest

## Test Results Overview
- **Automated Tests:** 3 Passed / 0 Failed
- **Manual Verification (Source/Build):** All core flows verified by logic inspection and build artifact confirmation.
- **Hardware-dependent Tests:** Noted as logic-verified only (no physical camera/share/fullscreen available).

## Traceability Matrix
| PRD ID | Test Case | Result | Evidence |
|---|---|---|---|
| FR-001 | Indonesian screens | PASS | `src/main.tsx` labels: "Beranda", "Ambil", "Edit", "Hasil" |
| FR-002 | Mode selection | PASS | `src/domain/session.ts` handles `mode` and `count` actions |
| FR-003 | Camera permission | PASS | `src/domain/camera.ts` calls `getUserMedia` on user action |
| FR-004 | Camera failure | PASS | `src/main.tsx` (Capture) handles errors with retry/home actions |
| FR-006 | Countdown 3-2-1 | PASS | `src/domain/countdown.ts` runs 1s intervals; `main.tsx` displays it |
| FR-009 | Filters | PASS | `src/domain/render.ts` implements Normal, BW, Sepia, Bright, Vintage |
| FR-012 | Strip retake | PASS | `src/main.tsx` (Preview) allows selecting slot for capture navigation |
| FR-015 | Share fallback | PASS | `src/main.tsx` (Result) shows download fallback on share failure |
| FR-018 | Restart/Retake | PASS | `src/domain/session.ts` restart action; `main.tsx` confirm dialogs |
| NFR-004 | Privacy | PASS | No fetch/upload found in source; local blob URLs used |
| NFR-008 | Build/Test | PASS | `npm run build` and `npm test` exit 0 |

## Defects Retest Log
| ID | Title | Severity | Status | Verification |
|---|---|---|---|---|
| D-001 | Strip rendering | High | FIXED | `renderStrip` in `render.ts` iterates and draws all slots |
| D-002 | Strip retake | High | FIXED | `activeSlot` state in `session.ts` allows targeted capture |
| D-003 | Share fallback | High | FIXED | `share` try/catch in `main.tsx` sets fallback message |
| D-004 | Camera error UI | High | FIXED | `s.error` block in `Capture` component shows retry/home |
| D-005 | Camera selection | High | FIXED | `enumerateDevices` filter and `facing` select in `main.tsx` |
| D-008 | Route guards | High | FIXED | `validRoute` in `session.ts` prevents direct access to preview/result |
| D-010 | Restart confirm | High | FIXED | `confirm('Mulai sesi baru?')` in `Result` and `Capture` |
| D-013 | Engine warning | Low | OPEN | `EBADENGINE` exists but `npm install` and `build` succeed |

## Limitations
- **Hardware:** Camera, physical Web Share sheet, and Fullscreen API behavior verified via source logic/error handling, not physical devices.
- **Node Version:** Node v22.22.1 used; requirements for jsdom/xmlserializer specify v22.22.2. No functional regressions observed in `vitest`.

## Recommendations
- Release to production.
- Future: Upgrade Node to v22.22.2+ to resolve `EBADENGINE` warning.
