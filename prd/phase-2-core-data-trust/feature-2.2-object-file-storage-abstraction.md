# Feature 2.2: Object/File Storage Abstraction

## Phase

Phase 2: Core Data Trust

## Objective

Prepare uploads and generated assets for durable storage.

## Problem

Local file paths are scattered through backend metadata. Future deployment needs object storage.

## Technical Plan

- Create a storage service module with:
  - `save_upload`
  - `save_revision`
  - `save_thumbnail`
  - `save_diff_asset`
  - `open_asset`
  - `asset_url`
- Start with local filesystem implementation.
- Store storage keys instead of raw relative paths.
- Keep public static serving for local mode.
- Design the interface so S3/R2/Supabase Storage can be added later.

## Acceptance Criteria

- Backend route handlers no longer write storage paths directly.
- Storage location is configurable.
- Existing local demo still works.

