# Feature 5.2: Spatial Review Threads

## Phase

Phase 5: MPR Review Intelligence

## Objective

Make geometry annotations into real review issues.

## Technical Plan

- Extend annotations with:
  - `title`
  - `body`
  - `status`
  - `position`
  - `created_by`
  - `resolved_by`
  - `resolved_at`
- Add annotation comments or nested thread model.
- Allow resolve/unresolve.
- Update viewer pins by status.

## Acceptance Criteria

- Reviewers can create a spatial issue.
- Engineers can reply.
- Reviewer can resolve it.
- Resolved status persists and appears in timeline.

