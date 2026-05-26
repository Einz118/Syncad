# Feature 2.3: Audit Events

## Phase

Phase 2: Core Data Trust

## Objective

Create durable decision history for MPRs.

## Technical Plan

- Add `review_events` model/table:
  - `id`
  - `repo_id`
  - `pull_request_id`
  - `actor_id`
  - `event_type`
  - `body`
  - `metadata_json`
  - `created_at`
- Emit events for PR opened, comment added, annotation added/edited, review approved, changes requested, and merged.
- Update MPR timeline to render real events.

## Acceptance Criteria

- Timeline comes from audit events, not hardcoded frontend events.
- Every important review action creates an event.
- Events persist after restart.

