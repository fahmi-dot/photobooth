# UI Changes — Photobooth

Date: 2026-12-10
Branch: `feature/ui-polish`

## Visual and interaction changes

- Reworked Beranda hierarchy into three numbered steps: mode, camera/screen, and start.
- Added clearer Indonesian privacy copy stating photos stay on-device and are not uploaded.
- Added camera-facing selector and camera-use hint on Beranda.
- Added visible tile labels for mode and strip-count radio choices.
- Updated Capture copy for friendly camera, countdown, and capture-error states.
- Added `Ganti Kamera` action and separate retry/home recovery actions in camera errors.
- Updated capture flash timing to the design-system ceiling (200ms).
- Clarified Preview alt text and changed strip retake labels to `Ambil Ulang`.
- Kept existing routes, capture flow, session behavior, renderer, and dependencies unchanged.

## Tokens

No design-token values changed. Existing `src/styles/app.css` tokens remain aligned with `DESIGN-SYSTEM.md`:

- Color tokens: ink, muted, surface, canvas, primary, primary-hover, accent, success, danger, danger-bg, border, and focus.
- Existing control sizing preserves the 48px minimum pointer target.
- Existing reduced-motion rule and focus-visible outline remain in force.

## Reasons

Changes target the approved UI-friendly scope: clearer visual hierarchy, approachable Indonesian copy, actionable camera recovery, keyboard/semantic radio labeling, and accessible touch sizing. No feature or flow changes were added.
