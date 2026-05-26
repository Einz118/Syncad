# Feature 1.1: Remove Misleading UI Controls

## Phase

Phase 1: Honest Pitchable MPR Demo

## Objective

Ensure the MPR page can be demoed without fake or misleading controls.

## Problem

Some controls imply functionality that is not implemented. This weakens trust during investor or robotics-team demos.

## Technical Plan

- Audit `frontend/components/mpr-view.tsx`.
- Identify inactive viewer tools, static settings buttons, static manage/edit controls, and hardcoded check controls.
- For each control, choose one:
  - wire it to real behavior.
  - visibly disable it.
  - remove it from the pitch path.
- Prefer fewer real controls over many decorative controls.

## Acceptance Criteria

- Every visible primary action does something real or is clearly disabled.
- The MPR page can be demoed without caveats about fake buttons.
- No required pitch flow depends on placeholder controls.

