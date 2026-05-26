# Feature 2.1: Database Persistence

## Phase

Phase 2: Core Data Trust

## Objective

Move collaboration state away from whole-file JSON persistence.

## Problem

Current JSON persistence can lose updates and is not credible for collaboration.

## Technical Plan

- Start with SQLite for local/beta speed.
- Abstract persistence behind service functions so Postgres can replace SQLite later.
- Create tables for users, repositories, branches, commits, artifacts, pull requests, comments, annotations, revisions, review events, and diff results.
- Write a migration/seed path from current demo JSON shape.
- Keep JSON only as fixture/seed input.

## Acceptance Criteria

- Product state survives app restart.
- Concurrent comments do not overwrite each other.
- Existing demo data can be seeded into database.
- API responses preserve the current frontend contract or migrate intentionally.

