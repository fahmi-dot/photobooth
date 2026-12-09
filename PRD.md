# Product Requirements Document: Browser Photobooth

## 1. Overview

Browser Photobooth lets event visitors and general users take photos in a browser, apply visual treatments and event-style frames, review and edit results, then download or share them. The product solves the need for a low-friction photobooth that runs on phones, tablets, desktops, and kiosk displays without uploading photos to a server. Initial release uses an Indonesian user interface and supports single photos plus sequential photo strips.

## 2. Goals and Success Metrics

### Goals

- Let a first-time user complete a photo session without an account or server-side photo transfer.
- Support event-friendly capture modes, including single photo and sequential 3–4 photo strips.
- Provide predictable preview, retake, filtering, framing, text/date editing, download, and sharing.
- Work across supported mobile, desktop, and kiosk layouts with accessible controls.

### Success metrics

- 100% of defined core flows have an observable pass result in manual acceptance testing.
- In supported browsers, a user can reach a captured preview from the home screen within one completed permission flow and no more than 5 primary actions, excluding browser permission UI.
- Every successful capture produces a locally viewable result and at least one downloadable PNG or JPEG file.
- Camera denial, unavailable camera, unsupported sharing, and capture failure each show an actionable Indonesian error or fallback state.
- Automated project checks pass: `npm run build` and `npm test`.

## 3. Non-Goals

- User accounts, authentication, profiles, or cloud-synced galleries.
- Uploading, storing, processing, or transmitting photos to an application server.
- Social network integrations beyond the browser Web Share API when available.
- Advanced photo retouching, face recognition, biometric processing, or AI image generation.
- Nice-to-have features for initial release: stickers, 2x2 collage mode, IndexedDB session gallery, and PWA/offline support. These are deferred unless separately approved.
- Native iOS, Android, Windows, or macOS applications.
- Guaranteed support for browsers outside the supported browser matrix.

## 4. Users and Use Cases

### Users

- **Event visitor:** wants quick, guided photos at an event kiosk or personal device.
- **General browser user:** wants to take and save a styled photo without installing an app or creating an account.
- **Event operator (indirect user):** needs a clear kiosk flow that recovers from permissions and device errors without exposing visitor photos to a server.

### Use cases

1. Visitor opens the app, chooses capture mode and camera, grants permission, and captures one photo.
2. Visitor captures a 3- or 4-photo strip using a visible 3-2-1 countdown for each shot.
3. Visitor applies a filter and frame/theme, adds optional text/date, previews the result, and retakes one photo in a strip if needed.
4. Visitor downloads a PNG or JPEG result.
5. Visitor shares a result through Web Share API when browser/device support exists, or uses download when it does not.
6. Visitor enters fullscreen kiosk presentation and exits it using an available control or browser behavior.

## 5. Functional Requirements

| ID | Requirement | Priority | Acceptance criteria |
|---|---|---|---|
| FR-001 | App shall present Indonesian screens for Beranda, Pengambilan Foto, Pratinjau/Edit, and Hasil dan Unduh. | Must | Given app loads, When user navigates core flow, Then each named screen has a visible Indonesian title and a way to continue or go back. |
| FR-002 | Beranda shall let user choose single-photo mode or sequential strip mode with 3 or 4 photos. | Must | Given Beranda is open, When user selects each mode, Then selected mode is visibly indicated and capture flow uses the selected shot count. |
| FR-003 | App shall request camera access only when capture requires it and explain camera purpose before or alongside the request. | Must | Given camera access has not been granted, When user starts capture, Then browser permission request can occur and Indonesian guidance identifies camera use. |
| FR-004 | App shall handle permission denial, unavailable camera, and capture initialization failure without trapping the user. | Must | Given camera cannot be used, When failure occurs, Then app shows an Indonesian error, recovery action where applicable, and a route back to Beranda; no blank capture screen remains. |
| FR-005 | Capture screen shall allow front-camera and back-camera selection when device/browser exposes both. | Must | Given camera access and multiple cameras are available, When user changes camera, Then preview switches to selected facing direction; when only one is available, control is hidden or disabled with no failure. |
| FR-006 | App shall show a 3-2-1 countdown before every photo in single and strip modes. | Must | Given capture starts, When each shot is imminent, Then visible countdown shows 3, 2, 1 in order before capture; strip mode repeats countdown for each shot. |
| FR-007 | Countdown shall be understandable to screen readers and include a visible flash effect at capture. | Must | Given countdown or capture occurs, Then an assistive-technology-readable status announces countdown/capture state and a visible flash effect occurs without preventing capture. |
| FR-008 | App shall capture one photo in single mode and 3 or 4 sequential photos in strip mode. | Must | Given valid camera access, When user completes capture, Then resulting photo count equals selected mode and all photos are locally available for preview. |
| FR-009 | App shall provide filters Normal, B&W, Sepia, Vintage, and Bright. | Must | Given a captured result is shown, When user selects a filter, Then preview visibly reflects selected filter and selected filter is retained in final output. |
| FR-010 | App shall provide at least four selectable frame or strip themes. | Must | Given a captured result is shown, When user selects each available theme, Then preview shows selected theme and final output includes it. |
| FR-011 | Pratinjau/Edit shall show the captured result before final output and allow changing filter and theme. | Must | Given capture succeeds, When user enters Pratinjau/Edit, Then result is visible and edits can be changed before finalization. |
| FR-012 | Strip editing shall allow retaking an individual photo without forcing retake of unaffected photos. | Must | Given a 3- or 4-photo strip exists, When user selects one photo and retakes it, Then only selected slot is replaced after a successful capture and other slots remain unchanged. |
| FR-013 | App shall support optional user text and date on the result. | Must | Given edit screen is open, When user enters text or enables/adds date, Then preview reflects it and final output contains the chosen content; empty optional fields produce no unwanted placeholder. |
| FR-014 | Hasil dan Unduh shall offer PNG and JPEG output. | Must | Given a finalized result, When user chooses PNG or JPEG, Then browser download is initiated with the chosen format and a non-empty file is produced. |
| FR-015 | App shall offer Web Share API sharing when available and a download fallback when unavailable or sharing is cancelled/fails. | Must | Given finalized result, When Web Share API is supported, Then share action is available and invokes it; when unsupported or unsuccessful, Then user can still download and receives Indonesian guidance. |
| FR-016 | App shall support fullscreen kiosk mode where browser/device permits it. | Must | Given supported browser and user gesture, When user selects fullscreen, Then app requests fullscreen and visibly reflects state; when unavailable or denied, Then app remains usable with an explanatory fallback. |
| FR-017 | User shall be able to navigate backward without losing the current result until explicitly retaking, restarting, or leaving the session. | Should | Given result exists, When user navigates between preview and result, Then captured content and selected edits remain; explicit restart may clear session. |
| FR-018 | App shall offer retake/restart actions at capture, preview, and result states. | Must | Given any core state, When user chooses retake or restart, Then action has a visible result and does not silently discard content without confirmation where loss is consequential. |
| FR-019 | App shall release camera use when capture flow ends or user leaves capture. | Must | Given camera stream is active, When user reaches result, restarts, or leaves capture, Then camera indicator/stream stops within a reasonable browser lifecycle and no further frames are captured. |
| FR-020 | App shall keep photo processing and session state client-side for initial release. | Must | Given a photo session, When capture/edit/download/share occurs, Then no application-server upload is required for success and no photo transfer endpoint is used by the product flow. |

## 6. Non-Functional Requirements

| ID | Area | Requirement | Acceptance criteria |
|---|---|---|---|
| NFR-001 | Browser compatibility | Support current Chrome and Safari on iOS and Android, plus desktop Chrome, at minimum for core capture and download flows. | Test matrix records pass/fail for named browser families and documented device classes; unsupported behavior is explicit. |
| NFR-002 | Responsive layout | Support mobile, tablet, desktop, and kiosk viewport layouts without horizontal scrolling in core screens. | At representative mobile, tablet, desktop, and kiosk widths, all primary controls remain reachable and no required content is clipped. |
| NFR-003 | Accessibility | Keyboard users shall reach and operate all interactive controls; focus shall be visible; status/countdown shall be screen-reader-readable. | Manual keyboard test operates core flow without pointer; automated/accessibility review finds visible focus and named controls; countdown announcements are observable with assistive technology. |
| NFR-004 | Privacy | Photos shall remain on the client and app shall not require an account or photo upload. | Network inspection during capture/edit/download shows no photo upload to an application server; privacy copy states local processing. |
| NFR-005 | Security | App shall not expose captured media, credentials, or private session data through URLs, logs, or third-party transfer. | Review finds no photo data in query strings or application logs; no secret is required for core use. |
| NFR-006 | Reliability | Camera and sharing failures shall leave user with recovery or download path, not an unrecoverable state. | Each defined error case can be reproduced and reaches a usable recovery state. |
| NFR-007 | Performance | After assets are loaded, countdown timing shall visibly advance in one-second steps and capture shall not start before countdown reaches 1. | Timing test observes 3, 2, 1 sequence and capture event order for at least one single and one strip session. |
| NFR-008 | Build and test | Project shall pass required validation commands. | `npm run build` exits 0 and `npm test` exits 0 on release candidate. |
| NFR-009 | Deployment | App shall be deployable as a static site on Vercel. | A production build can be served as static assets on Vercel-compatible deployment without server photo processing. |
| NFR-010 | Localization | User-facing core labels, instructions, errors, and status messages shall be Indonesian. | Review of four screens and defined error states finds no required English-only user message, except unavoidable browser-native UI. |

## 7. User Flows

### Flow A: First launch and single photo

1. User opens Beranda.
2. User selects single photo and optionally chooses fullscreen.
3. User selects front/back camera if choice is available.
4. User selects Mulai/continue.
5. App explains camera use and requests permission.
6. If granted, Pengambilan Foto shows live preview.
7. User starts capture; app announces and displays 3, 2, 1, then flashes and captures.
8. App stops camera when capture phase ends and opens Pratinjau/Edit.
9. User selects optional filter, theme, text, and date.
10. User continues to Hasil dan Unduh.
11. User downloads PNG or JPEG, or shares when available.

**Error and edge cases:** permission denied shows retry and return-home actions; no camera shows explanation and return-home action; browser blocks fullscreen, app remains usable; user cancels share, download remains available.

### Flow B: Sequential strip

1. User selects 3-photo or 4-photo strip on Beranda.
2. User starts capture and grants camera permission if needed.
3. For each slot, app displays 3-2-1, flash, captures, and shows progress such as photo 2 of 4.
4. On completion, app opens strip in Pratinjau/Edit.
5. User can apply filter/theme globally and optionally edit text/date.
6. User selects one slot to retake; app repeats camera/countdown for that slot only.
7. User finalizes and reaches Hasil dan Unduh.
8. User downloads or shares output.

**Error and edge cases:** capture failure for one slot preserves completed slots and offers retry or restart; user leaves flow before completion receives a clear discard/restart choice; unsupported camera switch leaves current usable camera active.

### Flow C: Retake and edit

1. User views preview.
2. User changes filter or theme; preview updates.
3. User adds, changes, or removes optional text/date.
4. User chooses retake for single photo or one strip slot.
5. App captures replacement and returns to preview with edits retained where applicable.
6. User finalizes or returns to edit.

### Flow D: Download/share

1. User reaches Hasil dan Unduh.
2. User chooses PNG or JPEG.
3. App generates output locally and starts download.
4. If Web Share API is available, user may choose share and complete or cancel browser share UI.
5. On unsupported/failed/cancelled share, app presents download action and does not lose result.

## 8. Screens and Screen Requirements

- **Beranda:** product entry, mode selection, 3/4 count selection when relevant, camera/fullscreen guidance, start action.
- **Pengambilan Foto:** live camera preview, camera selection, countdown, flash, progress for strips, pause/retry/restart/error states.
- **Pratinjau/Edit:** result preview, filter choices, theme choices, text/date controls, per-slot retake for strips, finalize action.
- **Hasil dan Unduh:** final preview, PNG/JPEG download, share when available, restart/home action, privacy reminder that photos stayed local.

## 9. Constraints and Dependencies

- Required product stack constraint: React + Vite + TypeScript, Canvas API, `getUserMedia`, and Vitest.
- Browser permissions and device camera hardware control camera availability, facing-mode choices, fullscreen, and sharing.
- All photo capture and editing must work client-side; no server photo transfer.
- Static Vercel deployment is required.
- Release validation requires `npm run build` and `npm test`.
- UI language is Indonesian.
- Initial release targets responsive mobile/tablet/desktop/kiosk use and Chrome/Safari iOS/Android support.
- No commit is required for this PRD stage; user approval is required before FSD.

## 10. Assumptions

- A user gesture is available for camera, fullscreen, and share requests where browser policy requires it.
- **A-001:** “Current Chrome and Safari” means supported stable versions available during release testing; exact minimum versions remain open.
- **A-002:** Device has a usable camera for capture; camera-less desktop users receive the defined error/recovery flow.
- **A-003:** One selected filter and one selected frame/theme apply to the complete final output unless product decision says per-photo editing is needed.
- **A-004:** Date means a locally formatted capture/session date; exact locale and format remain open.
- **A-005:** Download file naming may use a generic local name and does not require event configuration in MVP.
- **A-006:** Browser-native permission and share dialogs cannot be fully localized or controlled by the app.
- **A-007:** “Fullscreen kiosk” means browser Fullscreen API behavior where supported, not OS kiosk administration.

## 11. Risks

| Risk | Likelihood | Impact | Mitigation idea |
|---|---|---|---|
| Safari or mobile browser permission policies differ from Chrome. | High | High | Test named browser/device matrix early; provide explicit retry and fallback states. |
| Camera hardware or browser exposes no reliable front/back labels. | Medium | Medium | Use available device metadata/facing options; hide or disable selector when no meaningful choice exists. |
| Canvas output differs across browsers, especially JPEG quality and text rendering. | Medium | Medium | Validate output dimensions, non-empty files, and representative visual results in target browsers. |
| Large camera frames cause memory pressure on mobile devices. | Medium | High | Keep MVP output sizes bounded and test long strip sessions on representative mobile devices. |
| Web Share API supports different file-sharing capabilities. | High | Medium | Treat share as optional; always preserve download fallback. |
| Users misunderstand local-only privacy behavior or browser permission state. | Medium | High | Use Indonesian permission guidance and result-screen privacy reminder; never imply cloud backup. |
| Accessibility status announcements fail because browser/AT behavior varies. | Medium | High | Use visible countdown plus semantic status and test with keyboard and representative screen readers. |
| Event kiosk loses session through reload or tab closure. | Medium | Medium | Clearly label session-local behavior; defer persistent gallery/recovery to future scope. |

## 12. Open Questions

1. **Exact supported browser versions and minimum device dimensions?** Recommended default: test latest stable Chrome and Safari plus one prior major version where practical; document tested viewport classes.
2. **Should date use Indonesian long form or numeric format, and which timezone?** Recommended default: device-local date in `DD/MM/YYYY`.
3. **Should text/date apply globally to a strip or support per-photo placement?** Recommended default: global strip overlay for MVP.
4. **What are the four initial frame/theme visual identities, and is event branding configurable?** Recommended default: four bundled themes with no admin configuration in MVP.
5. **What maximum output dimensions/file size are acceptable for mobile performance?** Recommended default: define a bounded output target during implementation and verify no visible quality regression; product owner must approve final limit.
6. **Should fullscreen start automatically in kiosk mode or only after explicit action?** Recommended default: explicit user action because browser fullscreen requires a gesture.
7. **What should happen when user selects retake after extensive edits?** Recommended default: retain global edits where possible and warn before discarding slot-specific content.
8. **Is offline/PWA support required for a particular event deployment?** Recommended default: deferred; approve separately before adding service-worker or offline scope.

## 13. Acceptance Criteria Summary

Release is complete when all conditions hold:

- Four named Indonesian screens exist and core navigation works on mobile, tablet, desktop, and kiosk layouts.
- Single photo and 3/4 sequential strip capture work with permission handling, front/back selection when available, 3-2-1 countdown, flash, and accessible status.
- Normal, B&W, Sepia, Vintage, Bright filters and at least four themes appear in final output.
- Preview/edit supports text/date, and strip flow supports individual-slot retake.
- Hasil dan Unduh produces usable PNG and JPEG downloads and offers Web Share API with fallback.
- Camera, permission, capture, fullscreen, and share errors have actionable recovery paths.
- No server photo transfer is needed or performed; client-only privacy behavior is documented in UI.
- Keyboard and screen-reader checks cover core controls and countdown/status.
- `npm run build` and `npm test` both exit successfully.
- Static deployment is compatible with Vercel.
- User approves this PRD before FSD work begins.
