# Feature 0.2: Health And Build Verification

## Phase

Phase 0: Stabilize Current Baseline

## Objective

Make verification repeatable before and after each implementation feature.

## Technical Plan

- Document backend check:
  - `python -m compileall app.py utils`
- Document frontend check:
  - `npm.cmd run build`
- Add a verification guide if not already present.
- Document expected local services:
  - Flask backend: `http://127.0.0.1:5000`
  - Next.js frontend: `http://127.0.0.1:3000`

## Acceptance Criteria

- Verification commands are documented.
- Backend compile passes.
- Frontend build passes.
- A developer can reproduce checks from the documentation.

