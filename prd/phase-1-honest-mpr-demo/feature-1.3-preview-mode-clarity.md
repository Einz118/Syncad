# Feature 1.3: Preview Mode Clarity

## Phase

Phase 1: Honest Pitchable MPR Demo

## Objective

Make public shared deployments clearly read-only.

## Technical Plan

- Add a global preview badge in `AppShell` when `/api/health.preview_mode` is true.
- Disable mutation forms and actions consistently.
- Add concise inline labels for disabled review/comment/upload controls.
- Confirm backend `PREVIEW_MODE=true` blocks all mutation endpoints.

## Acceptance Criteria

- Preview deployments cannot mutate state.
- The UI visibly communicates read-only preview mode.
- Disabled controls do not feel broken.

