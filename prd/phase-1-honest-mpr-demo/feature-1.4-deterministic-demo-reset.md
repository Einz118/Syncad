# Feature 1.4: Deterministic Demo Reset

## Phase

Phase 1: Honest Pitchable MPR Demo

## Objective

Make demos repeatable for investors and robotics teams.

## Technical Plan

- Keep `/api/demo/reset`.
- Ensure reset restores:
  - seeded workspace.
  - seeded revisions.
  - demo PR.
  - comments.
  - intentional annotation state.
  - cleared diff cache.
- Add a frontend reset action only for non-preview demo/admin context.
- Add backend smoke test for reset.

## Acceptance Criteria

- Reset returns the product to the expected demo scenario.
- Reset does not permanently delete required seeded CAD files.
- MPR demo route works immediately after reset.

