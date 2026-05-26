# Feature 4.1: Background CAD Jobs

## Phase

Phase 4: CAD Processing Reliability

## Objective

Move CAD conversion, thumbnailing, and diffing out of blocking request paths.

## Technical Plan

- Add job table/model:
  - `id`
  - `type`
  - `status`
  - `input_json`
  - `output_json`
  - `error_message`
  - `created_at`
  - `started_at`
  - `finished_at`
- Job types:
  - `convert_revision`
  - `generate_thumbnail`
  - `compare_revisions`
- Start with an in-process worker for local beta.
- Add endpoints:
  - `POST /api/compare-jobs`
  - `GET /api/jobs/<job_id>`

## Acceptance Criteria

- Compare requests return a job ID quickly.
- Frontend shows processing state.
- Failed CAD jobs show user-safe error messages.
- Worker failures do not crash request handlers.

