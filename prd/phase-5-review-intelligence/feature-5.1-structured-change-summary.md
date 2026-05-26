# Feature 5.1: Structured Change Summary

## Phase

Phase 5: MPR Review Intelligence

## Objective

Turn diff data into a written review summary.

## Technical Plan

- Generate a deterministic first version from:
  - added volume.
  - removed volume.
  - unchanged ratio.
  - method/confidence.
  - changed artifact list.
- Store summary on `diff_results` or `pull_request`.
- Render summary in the MPR rail.
- Add AI-assisted summary later only after deterministic summary is stable.

## Acceptance Criteria

- Every MPR with a diff has a summary.
- Summary is based on actual diff metadata.
- No hallucinated engineering claims in deterministic mode.

