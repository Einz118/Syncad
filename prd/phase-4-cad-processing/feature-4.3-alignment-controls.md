# Feature 4.3: Alignment Controls

## Phase

Phase 4: CAD Processing Reliability

## Objective

Reduce misleading CAD comparisons caused by naive centroid alignment.

## Technical Plan

- Phase 1:
  - expose alignment mode in UI.
  - support centroid alignment and no alignment.
  - store selected alignment mode per diff job.
- Phase 2:
  - add manual transform controls for translation, rotation, and reset.
  - store transform metadata.
- Phase 3:
  - investigate automatic mesh registration.

## Acceptance Criteria

- Users know what alignment was applied.
- Reviewer can avoid misleading centroid alignment when inappropriate.
- Alignment metadata is stored with diff results.

