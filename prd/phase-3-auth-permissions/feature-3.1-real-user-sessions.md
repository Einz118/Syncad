# Feature 3.1: Real User Sessions

## Phase

Phase 3: Authentication And Permissions

## Objective

Remove hardcoded demo identity from real mutation flows.

## Problem

The frontend currently uses a hardcoded demo user header for mutations.

## Technical Plan

- Add simple local auth for beta or prepare managed auth integration.
- Replace trusted `X-User-Id` with server-side session identity.
- Keep `X-User-Id` only behind explicit `DEMO_AUTH=true`.
- Add `GET /api/me`.
- Update frontend API client to stop hardcoding `DEMO_USER_ID`.

## Acceptance Criteria

- Mutations use authenticated user identity.
- Anonymous users cannot mutate non-preview state.
- Demo mode remains available for scripted demos.

