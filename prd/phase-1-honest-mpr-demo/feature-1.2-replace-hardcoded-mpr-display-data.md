# Feature 1.2: Replace Hardcoded MPR Display Data

## Phase

Phase 1: Honest Pitchable MPR Demo

## Objective

Make the MPR UI reflect actual backend data.

## Problem

The MPR UI contains hardcoded names, timestamps, file counts, file groups, and statuses.

## Technical Plan

- Use backend `PullRequestDetail`, users, commits, and artifacts to derive display data.
- Add frontend helpers:
  - `formatTimestamp`
  - `userNameById`
  - `groupArtifactsByType`
  - `reviewStateLabel`
- Replace hardcoded author names, timestamps, file counts, and changed-file groups.
- Keep demo defaults only when data is absent.

## Acceptance Criteria

- File counts match actual artifacts.
- Comments show real authors from backend users.
- Timestamps come from API data.
- Branch, commit, and PR labels match the loaded PR.

