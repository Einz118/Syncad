# Feature 4.2: Diff Confidence And Warnings

## Phase

Phase 4: CAD Processing Reliability

## Objective

Make CAD diff limitations visible and understandable.

## Technical Plan

- Expand diff result metadata:
  - method.
  - confidence.
  - warning.
  - tolerance.
  - alignment mode.
  - source face counts.
  - processing version.
- Show warning panel in MPR when fallback diffing, non-watertight meshes, centroid-only alignment, or partial format support applies.

## Acceptance Criteria

- Users can tell high-confidence results from approximate results.
- Diff limitations are visible without reading logs.
- Investor demo can explain trust boundaries clearly.

