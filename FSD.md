# Functional Specification Document — Browser Photobooth

**PRD:** `PRD.md` approved version; frontend-only MVP. **Status:** FSD complete, pending user approval before UI/UX specification.

## 1. Overview and Scope

Build React + Vite + TypeScript browser photobooth. Four Indonesian screens: **Beranda**, **Pengambilan Foto**, **Pratinjau/Edit**, **Hasil dan Unduh**. Capture, edit, render, download, and optional share happen in browser memory; no backend, database, account, upload, analytics, or persistent gallery. Supports single photo and sequential 3/4-photo strips, filters, four bundled themes minimum, global text/date overlays, individual strip-slot retake, PNG/JPEG download, Web Share fallback, fullscreen, responsive and accessible operation.

Traceability uses PRD IDs (`FR-*`, `NFR-*`, `A-*`). Nice-to-haves remain excluded.

## 2. Design Decisions

- **React + TypeScript + Vite:** mandated stack; component state and typed boundaries fit four-screen flow.
- **Small reducer/store in React context:** one session source of truth, deterministic transitions, no state library or persistence dependency. Rejected Redux/Zustand because no cross-session or server state exists.
- **Canvas 2D:** single rendering pipeline produces preview and export from the same model. Rejected DOM screenshot/export because output consistency and JPEG/PNG encoding are weaker.
- **Native Media Capture APIs:** `navigator.mediaDevices.getUserMedia`, `enumerateDevices`, `MediaStreamTrack.stop`; no camera library needed.
- **History API routing:** `/`, `/capture`, `/preview`, `/result`; no router dependency required. Route guards redirect invalid/missing session state to Beranda.
- **In-memory `HTMLCanvasElement`/data URLs or Blob URLs:** keeps images local. Revoke object URLs after use; clear session on restart/unload. No IndexedDB (deferred).
- **Static Vercel output:** `dist/` served as static assets; SPA fallback rewrites all routes to `index.html`.

## 3. Architecture

```text
App (route + SessionProvider)
  ├─ BerandaScreen (mode, count, fullscreen, camera explanation)
  ├─ CaptureScreen (CameraController, countdown, progress, errors)
  ├─ PreviewEditScreen (CanvasPreview, controls, slot retake)
  └─ ResultScreen (CanvasOutput, download/share/restart)
       └─ domain/
          ├─ session reducer and types
          ├─ camera lifecycle adapter
          ├─ countdown scheduler
          ├─ canvas compositor/filter/theme
          └─ export/share/fullscreen adapters
```

UI components invoke typed domain functions and dispatch actions; domain functions do not access React or DOM except adapters. Canvas renderer receives immutable session data and returns a canvas or Blob. Camera stream exists only during capture/retake and is stopped on every exit path.

## 4. Project Structure

```text
src/
  App.tsx
  main.tsx
  routes.ts
  state/session.ts
  domain/types.ts
  domain/camera.ts
  domain/countdown.ts
  domain/render.ts
  domain/export.ts
  domain/share.ts
  domain/fullscreen.ts
  components/AccessibleStatus.tsx
  components/CanvasPreview.tsx
  components/CameraPreview.tsx
  screens/HomeScreen.tsx
  screens/CaptureScreen.tsx
  screens/PreviewEditScreen.tsx
  screens/ResultScreen.tsx
  styles/*.css
  i18n/id.ts
  tests/*.test.ts
public/themes/*
```

Only create files needed by implementation; do not add backend or persistence files.

## 5. Data Model

```ts
type Screen = 'home' | 'capture' | 'preview' | 'result';
type CaptureMode = 'single' | 'strip';
type ShotCount = 1 | 3 | 4;
type Facing = 'user' | 'environment';
type FilterId = 'normal' | 'bw' | 'sepia' | 'vintage' | 'bright';
type ThemeId = 'classic' | 'colorful' | 'minimal' | 'festival';
type OutputFormat = 'png' | 'jpeg';

type PhotoSlot = {
  id: string;              // session-local unique ID, never URL-visible
  blob: Blob;
  capturedAt: number;
  width: number;
  height: number;
};

type EditState = {
  filter: FilterId;
  theme: ThemeId;
  text: string;            // normalized, bounded length
  includeDate: boolean;
  dateText: string;        // device-local DD/MM/YYYY default
};

type SessionState = {
  screen: Screen;
  mode: CaptureMode;
  shotCount: ShotCount;
  slots: Array<PhotoSlot | null>; // length 1, 3, or 4
  activeSlot: number | null;
  facing: Facing;
  availableDevices: MediaDeviceInfo[]; // labels only after permission; not persisted
  edits: EditState;
  outputFormat: OutputFormat;
  isFullscreen: boolean;
  error: { code: ErrorCode; messageId: string } | null;
};
```

`ErrorCode`: `permission-denied | no-camera | camera-init | camera-switch | capture | share | fullscreen | render | export`. Invariants: `slots.length === shotCount`; result requires all slots non-null; only valid IDs; text max 80 Unicode characters; date is local device date; no Blob is serialized or logged.

Actions: `SELECT_MODE`, `SELECT_COUNT`, `SET_FACING`, `CAPTURE_STARTED`, `PHOTO_COMMITTED`, `RETAKE_SLOT`, `SET_FILTER`, `SET_THEME`, `SET_TEXT`, `SET_DATE`, `SET_FORMAT`, `NAVIGATE`, `SET_FULLSCREEN`, `SET_ERROR`, `CLEAR_ERROR`, `RESTART`. Reducer rejects invalid transitions without mutating state. `RESTART` revokes/clears all media through controller before resetting.

## 6. Interfaces

### Screen routing

```ts
function routeFor(screen: Screen): string;
function screenFromPath(pathname: string): Screen;
function navigate(screen: Screen): void; // pushState + popstate handling
```

Routes: `/` Beranda, `/capture` Pengambilan Foto, `/preview` Pratinjau/Edit, `/result` Hasil dan Unduh. A missing/incomplete session redirects home. Browser back preserves state; leaving active capture first stops stream and may require discard confirmation.

### Camera

```ts
type CameraSession = { stream: MediaStream; video: HTMLVideoElement; deviceId?: string };
async function listCameras(): Promise<MediaDeviceInfo[]>;
async function openCamera(options: { facing: Facing; deviceId?: string }): Promise<CameraSession>;
function stopCamera(session: CameraSession | null): void;
async function switchCamera(session: CameraSession, options: { facing: Facing; deviceId?: string }): Promise<CameraSession>;
async function captureFrame(video: HTMLVideoElement): Promise<PhotoSlot>;
```

Call `getUserMedia({video: {facingMode: {ideal: facing}}, audio: false})`; use exact `deviceId` only when selected device is known. Do not request camera on home or preview. `playsInline`, `muted`, and `autoplay` are required video attributes.

### Countdown

```ts
type CountdownEvent = 3 | 2 | 1 | 'captured';
function runCountdown(onEvent: (event: CountdownEvent) => void, signal: AbortSignal): Promise<void>;
```

Emit 3, 2, 1 at one-second intervals; capture only after 1 event. Abort on unmount, restart, retake cancellation, or stream failure. Visible text and `aria-live="assertive"` status announce each event; flash is a short CSS class on capture.

### Rendering/export

```ts
async function renderPhoto(slot: PhotoSlot, edit: EditState, theme: ThemeId): Promise<HTMLCanvasElement>;
async function renderStrip(slots: PhotoSlot[], edit: EditState, theme: ThemeId): Promise<HTMLCanvasElement>;
function applyFilter(ctx: CanvasRenderingContext2D, filter: FilterId, width: number, height: number): void;
function drawTheme(ctx: CanvasRenderingContext2D, theme: ThemeId, width: number, height: number): void;
function drawOverlay(ctx: CanvasRenderingContext2D, edit: EditState, bounds: Rect): void;
async function canvasToBlob(canvas: HTMLCanvasElement, format: OutputFormat): Promise<Blob>;
function downloadBlob(blob: Blob, filename: string): void;
```

`Rect` is `{x:number;y:number;width:number;height:number}`. Renderer loads each Blob via object URL, draws bounded output dimensions (implementation must document approved ceiling), applies filter to image pixels, lays out strip vertically with theme margins, then draws theme and global overlays. Date uses `DD/MM/YYYY`, device-local. Empty text and disabled date draw nothing. Preview and export call same renderer; never use raw camera frame for final output.

### Share/fullscreen

```ts
async function shareBlob(blob: Blob, title: string): Promise<'shared'|'cancelled'|'failed'|'unsupported'>;
async function requestFullscreen(element: HTMLElement): Promise<boolean>;
async function exitFullscreen(): Promise<void>;
```

Share uses `navigator.share` plus `navigator.canShare({files:[file]})` when available; `AbortError` maps to cancelled. Any non-success retains result and exposes download. Fullscreen calls native API only from user gesture; `fullscreenchange` updates state.

## 7. Behavior and Business Rules

1. Home defaults single mode, one shot, Normal, Classic, no date/text. Strip count controls appear only for strip; selected count is visibly marked.
2. Home explains Indonesian local camera processing before Mulai. Fullscreen is explicit action.
3. Mulai navigates capture, then opens camera. Permission prompt happens only here or during slot retake. Camera selector shows only when meaningful alternatives exist; failed switch restores prior stream.
4. Capture opens one stream, displays live preview, then runs countdown for each required slot. Each successful frame commits one slot and updates `Foto N dari M`. Strip failures preserve committed slots and offer retry current slot or restart.
5. On completion, stop stream before navigating preview. Single retake replaces only slot 0; strip retake targets selected slot, preserves other slots and global edits.
6. Preview always renders current slots + edits. Filter choices: Normal, B&W, Sepia, Vintage, Bright. Four themes minimum: Classic, Colorful, Minimal, Festival. Finalize only when every slot exists.
7. Preview text input trims and bounds length; date checkbox toggles default local date. Retake warning confirms if action discards current slot. Back navigation does not clear result.
8. Result renders final state. PNG uses `image/png`; JPEG uses `image/jpeg` with documented quality. Download filename is generic and extension matches. Share failure/cancel shows Indonesian fallback and keeps download.
9. Restart/leave-session confirmation prevents consequential silent loss. Restart stops camera, revokes URLs, clears state, returns home.
10. On page visibility loss/unmount, stop active stream and abort countdown. No session recovery after reload (deferred persistence).

## 8. Error Handling and Logging

User-facing messages remain Indonesian and actionable. Permission `NotAllowedError`: explain browser permission, provide Coba lagi and Kembali ke Beranda. `NotFoundError`/no tracks: explain camera unavailable and home action. `NotReadableError`/init: suggest close other camera app and retry. Capture/render/export errors: preserve existing slots and provide retry/download alternative where valid. Share unsupported/cancelled/failed: show download. Fullscreen denial: explain app remains usable. Unexpected errors use generic recovery, never blank screen.

Log only development-safe error code and non-sensitive technical name. Never log Blob, image pixels, data URLs, device labels, URLs containing media, text content, or credentials. No third-party telemetry. Abort errors from normal unmount are not errors.

## 9. Security and Privacy

Use HTTPS in deployment (required for camera), `audio:false`, local-only Blob/canvas processing, and no fetch/upload endpoint. Do not put media or session state in URL, localStorage, logs, referrer, or third-party services. Revoke object URLs, stop tracks, and clear references on restart/end. Escape text through Canvas `fillText` (not `innerHTML`); validate all user-controlled values and clamp dimensions. Add restrictive production CSP where Vercel headers permit: same-origin scripts/styles/assets, no unexpected connections; camera policy only for self. Privacy copy in Indonesian states photos remain in device memory and disappear on restart/reload. Browser-native permission/share UI may remain non-Indonesian (A-006).

## 10. Configuration and Environment

No runtime secrets or required environment variables. Dependencies: React, React DOM, TypeScript, Vite, Vitest, and their project-compatible versions selected by the implementation baseline; do not add camera/canvas libraries. Scripts must provide `npm run build` and `npm test`. Vercel serves `dist`; configure SPA rewrite to `/index.html`, HTTPS, and cache immutable hashed assets. No server functions.

## 11. Test Strategy

**Unit (Vitest):** reducer transitions and invariants; route mapping/guards; mode/count; filter/theme selection; text/date validation; date formatting; countdown event order, one-second cadence with fake timers, abort; filter/theme drawing with mocked canvas; output MIME/filename; share result mapping; camera error mapping; fullscreen result mapping.

**Integration (Vitest + DOM mocks):** camera adapter requests exact constraints and stops every track; capture commits correct slot count; strip retake replaces only target; stream stops before preview/result; renderer receives same model for preview/export; failed share exposes download; restart clears media.

**Manual/browser acceptance:** latest stable and one prior stable Chrome desktop/Android and Safari desktop/iOS; representative mobile portrait, tablet, desktop, kiosk widths. Test permission allow/deny, no camera, camera in use, front/back availability, single and 3/4 strip, countdown/flash/AT announcement, all filters/themes, text/date, retake, PNG/JPEG non-empty downloads, share supported/cancelled/unsupported, fullscreen allow/deny, back/restart, reload loss, keyboard-only focus and visible focus, screen reader status, no horizontal scroll. Inspect network to confirm no photo upload. Run `npm run build` and `npm test`.

Acceptance mapping: FR-001–FR-020 covered by corresponding screens, state, camera, render, and behavior sections; NFR-001–NFR-010 covered by compatibility, responsive CSS, accessibility status/focus, privacy, security, error, timing, scripts, Vercel, and Indonesian copy tests. A-001–A-007 are implemented as documented assumptions except unresolved product decisions below.

## 12. Implementation Order

1. Confirm open product decisions and user approval of this FSD.
2. Scaffold Vite/TypeScript test baseline and route shell; add Indonesian labels.
3. Add typed session reducer, guards, and home/capture navigation.
4. Implement camera adapter, permission/error states, countdown, flash, stop lifecycle.
5. Implement Blob slot capture and strip progress/retake.
6. Implement canvas renderer, filters, four themes, overlays, preview controls.
7. Implement result export, downloads, share fallback, fullscreen, restart confirmation.
8. Add responsive/accessibility styling and CSP/deployment config.
9. Execute unit/integration tests, browser matrix, `npm run build`, `npm test`; fix failures before UI/UX sign-off.

## 13. Traceability Matrix

| PRD IDs | FSD sections | Planned tests |
|---|---|---|
| FR-001, FR-002 | 3, 5, 7 | route/home integration; Indonesian label review |
| FR-003–FR-008 | 6 Camera/Countdown, 7 | permission, device, timing, slot-count, AT tests |
| FR-009–FR-013 | 5, 6 Rendering, 7 | renderer/filter/theme/overlay/retake tests |
| FR-014–FR-016 | 6 export/share/fullscreen, 7 | MIME/download/share/fullscreen tests |
| FR-017–FR-020 | 7, 8, 9 | back/restart/lifecycle/network/privacy tests |
| NFR-001–NFR-003 | 7, 11 | browser/device, responsive, keyboard/screen-reader checks |
| NFR-004–NFR-006 | 8, 9, 11 | network inspection and failure recovery tests |
| NFR-007–NFR-010 | 6, 10, 11 | fake-timer timing, build/test, Vercel smoke, language review |

## 14. Risks, Assumptions, Open Issues

**Assumptions:** A-001 stable current + prior major test baseline; A-002 camera-less fallback; A-003 global filter/theme; A-004 device-local `DD/MM/YYYY`; A-005 generic filename; A-006 native dialogs exception; A-007 explicit Fullscreen API action.

**Open product decisions blocking final visual specification:** exact browser minimum versions and viewport dimensions; final four theme identities/branding; output dimension and file-size ceiling; whether global text/date is confirmed for strips; fullscreen policy; retake warning wording; offline/PWA remains deferred. Defaults above permit implementation but need product-owner confirmation before UI/UX work.

**Risks:** Safari permission and share differences, device-label/facing ambiguity, canvas text/JPEG variation, mobile memory pressure, assistive-technology live-region differences. Mitigate with early browser matrix, bounded canvas dimensions, deterministic renderer tests, stream cleanup, visible status plus AT announcements, and download fallback.

**Coverage:** All PRD Must requirements and NFRs have design and planned acceptance coverage. No application code or server behavior is specified beyond required interfaces.
