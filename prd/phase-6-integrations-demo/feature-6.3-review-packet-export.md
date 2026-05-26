# Feature 6.3: Review Packet Export

## Phase

Phase 6: Integrations And Demo Story

## Objective

Allow teams to share review outcomes outside Syncad.

## Technical Plan

- Add export endpoint:
  - `GET /api/repositories/<repo_id>/pull-requests/<pr_id>/export`
- Start with Markdown export.
- Include:
  - PR title.
  - source/target revisions.
  - diff metrics.
  - confidence/warnings.
  - comments.
  - annotations.
  - review events.
  - linked artifacts.
- Add PDF export later.

## Acceptance Criteria

- User can export a complete review record.
- Export contains enough context to understand decision history.

