# Syncad Codex PRD

Date: 2026-05-26  
Audience: Codex / engineering agent execution  
Goal: define the phased technical plan to turn Syncad from preview prototype into a pitchable product for investors and robotics teams.

## Product Objective

Build Syncad into a credible hardware review product centered on Mechanical Pull Requests (MPRs).

The pitchable product should let a robotics team:

1. create or open a hardware review.
2. compare two CAD revisions visually.
3. understand added, removed, and unchanged geometry.
4. attach comments and spatial annotations.
5. link related firmware/electrical/docs context.
6. approve, request changes, or merge.
7. preserve the review as durable engineering history.

Syncad should not attempt to become a full PDM/PLM product in this phase. The investor-ready wedge is:

> GitHub-style review for hardware teams, with CAD diff as the proof layer.

## Success Criteria For Pitch Readiness

Syncad is pitch-ready when:

- The primary MPR flow works end-to-end without fake controls.
- A robotics team can understand the demo without explanation-heavy narration.
- CAD diff output is reliable enough for preview use and clearly labels uncertainty.
- Comments, annotations, review state, and merge state persist.
- The UI looks and behaves like a real product, not a clickable mockup.
- Backend state survives restarts.
- Core mutation APIs are covered by tests.
- The demo can be reset deterministically.
- The product can be deployed with separate frontend/backend environments.

## Non-Goals For This PRD

Do not build in this cycle:

- full BOM management.
- supplier portals.
- complete PLM lifecycle states.
- enterprise SSO.
- ITAR/compliance features.
- complex check-in/check-out.
- full native CAD kernel support.
- paid billing.

These may become later roadmap items after the review workflow proves useful.

---

# Phase 0: Stabilize Current Baseline

## Feature 0.1: Repository State Cleanup

### Problem

Current local changes are substantial and include frontend redesign work. Before further implementation, the repo needs a clear baseline.

### Technical Plan

- Inspect `git status --short`.
- Review current modified files.
- Decide whether to keep all current frontend redesign changes.
- Commit current stable state or document it as an intentional local checkpoint.
- Keep generated files out of commits where appropriate.

### Acceptance Criteria

- Working tree state is understood.
- No accidental generated artifacts are included.
- A stable restore point exists before major product hardening begins.

## Feature 0.2: Health And Build Verification

### Problem

The product needs a repeatable confidence check before and after each phase.

### Technical Plan

- Keep backend compile check:
  - `python -m compileall app.py utils`
- Keep frontend build check:
  - `npm.cmd run build`
- Add a short `VERIFY.md` or `docs/verification.md` with canonical commands.
- Document required local services:
  - Flask backend on `127.0.0.1:5000`
  - Next.js frontend on `127.0.0.1:3000`

### Acceptance Criteria

- Verification commands are documented.
- Backend compile passes.
- Frontend build passes.
- Developer can reproduce checks from documentation.

---

# Phase 1: Honest Pitchable MPR Demo

Goal: remove demo fragility and make the current MPR experience internally consistent.

## Feature 1.1: Remove Misleading UI Controls

### Problem

Some UI controls imply functionality that is not real yet. This weakens trust during investor or robotics-team demos.

### Technical Plan

- Audit `frontend/components/mpr-view.tsx`.
- Identify controls that do not perform meaningful actions:
  - inactive viewer tools.
  - static settings buttons.
  - static manage/edit controls.
  - hardcoded check controls.
- Either:
  - wire them to real behavior, or
  - disable them with clear visual affordance, or
  - remove them from the pitch path.
- Prefer fewer real controls over many theatrical controls.

### Acceptance Criteria

- Every visible primary action does something real or is clearly disabled.
- The MPR page can be demoed without caveats about fake buttons.
- No required pitch flow depends on placeholder controls.

## Feature 1.2: Replace Hardcoded MPR Display Data

### Problem

The MPR UI contains hardcoded names, timestamps, file counts, file groups, and statuses.

### Technical Plan

- Use backend `PullRequestDetail`, users, commits, and artifacts to derive:
  - author name.
  - reviewer/comment author names.
  - created timestamps.
  - changed file count.
  - changed file grouping.
  - source/target commit labels.
- Add helper functions in frontend:
  - `formatTimestamp`
  - `userNameById`
  - `groupArtifactsByType`
  - `reviewStateLabel`
- Keep demo defaults only when data is absent.

### Acceptance Criteria

- File counts match actual artifacts.
- Comments show real authors from backend users.
- Timestamps come from API data.
- Branch, commit, and PR labels match the loaded PR.

## Feature 1.3: Preview Mode Clarity

### Problem

Shared deployments should be safe and honest. Users need to know when they are viewing a read-only demo.

### Technical Plan

- Add a global preview badge in `AppShell` when `/api/health.preview_mode` is true.
- Disable mutation forms and actions consistently.
- Add concise inline labels for disabled review/comment/upload controls.
- Ensure backend `PREVIEW_MODE=true` blocks all mutation endpoints.

### Acceptance Criteria

- Preview deployments cannot mutate state.
- The UI visibly communicates read-only preview mode.
- Disabled controls do not feel broken.

## Feature 1.4: Deterministic Demo Reset

### Problem

Investor and robotics-team demos require repeatable state.

### Technical Plan

- Keep `/api/demo/reset`.
- Ensure reset restores:
  - seeded workspace.
  - seeded revisions.
  - demo PR.
  - comments.
  - annotations cleared or restored intentionally.
  - diff cache cleared.
- Add frontend reset action only in non-preview local/demo admin context.
- Add backend smoke test for reset.

### Acceptance Criteria

- Reset returns the product to the expected demo scenario.
- Reset does not delete required seeded CAD files permanently.
- MPR demo route works immediately after reset.

---

# Phase 2: Core Data Trust

Goal: make the collaboration state durable enough for real design-partner usage.

## Feature 2.1: Database Persistence

### Problem

Current JSON persistence can lose updates and is not credible for collaboration.

### Technical Plan

Recommended initial implementation:

- Use SQLite locally for fastest migration from JSON.
- Abstract persistence behind repository/service functions so Postgres can replace SQLite later.
- Create tables:
  - `users`
  - `repositories`
  - `branches`
  - `commits`
  - `artifacts`
  - `pull_requests`
  - `comments`
  - `annotations`
  - `revisions`
  - `review_events`
  - `diff_results`
- Write a migration/seed script from current demo JSON shape.
- Keep JSON seed data only as fixture input.

### Acceptance Criteria

- Product state survives app restart.
- Concurrent comments do not overwrite each other.
- Existing demo data can be seeded into database.
- API responses preserve current frontend contract or include a controlled migration.

## Feature 2.2: Object/File Storage Abstraction

### Problem

Local file paths are scattered through backend metadata. Future deployment needs object storage.

### Technical Plan

- Create a storage service module:
  - `save_upload`
  - `save_revision`
  - `save_thumbnail`
  - `save_diff_asset`
  - `open_asset`
  - `asset_url`
- Start with local filesystem implementation.
- Store storage keys in database instead of raw relative paths.
- Keep public static serving for local mode.
- Design interface so S3/R2/Supabase Storage can be added later.

### Acceptance Criteria

- Backend no longer writes file paths directly in route handlers.
- Storage location is configurable.
- Existing local demo still works.

## Feature 2.3: Audit Events

### Problem

Review decisions need durable history. A PR's current state is not enough.

### Technical Plan

- Add `review_events` model/table with:
  - `id`
  - `repo_id`
  - `pull_request_id`
  - `actor_id`
  - `event_type`
  - `body`
  - `metadata_json`
  - `created_at`
- Emit events for:
  - PR opened.
  - comment added.
  - annotation added.
  - annotation edited.
  - review approved.
  - changes requested.
  - merged.
- Update MPR timeline to render real events.

### Acceptance Criteria

- Timeline comes from audit events, not hardcoded frontend events.
- Every important review action creates an event.
- Events persist after restart.

---

# Phase 3: Authentication And Permissions

Goal: remove demo identity assumptions and make team collaboration credible.

## Feature 3.1: Real User Sessions

### Problem

Frontend currently uses a hardcoded demo user header for mutations. This is not acceptable beyond demo mode.

### Technical Plan

Initial pragmatic option:

- Add simple email-based local auth for beta, or integrate a managed auth provider later.
- Replace `X-User-Id` trust with server-side session identity.
- Keep `X-User-Id` only behind explicit `DEMO_AUTH=true`.
- Add current-user endpoint:
  - `GET /api/me`
- Update frontend API client to stop hardcoding `DEMO_USER_ID`.

### Acceptance Criteria

- Mutations use authenticated user identity.
- Anonymous users cannot mutate non-preview state.
- Demo mode remains available for scripted demos.

## Feature 3.2: Repository Membership And Roles

### Problem

Current roles are global demo roles. Real permissions must be scoped to repositories/workspaces.

### Technical Plan

- Add membership model:
  - `workspace_id`
  - `repo_id`
  - `user_id`
  - `role`
- Initial roles:
  - owner
  - engineer
  - reviewer
  - viewer
- Enforce permissions:
  - owner: all actions.
  - engineer: branches, commits, PRs, comments, annotations.
  - reviewer: comments, annotations, approve/request changes.
  - viewer: read only.
- Add tests for permission boundaries.

### Acceptance Criteria

- Role checks are repository-scoped.
- Viewers cannot mutate.
- Reviewers cannot merge unless also owner/engineer by policy.
- Unauthorized requests return consistent 403 errors.

---

# Phase 4: CAD Processing Reliability

Goal: make CAD conversion and diffing reliable, observable, and honest.

## Feature 4.1: Background CAD Jobs

### Problem

CAD conversion, thumbnailing, and compare work currently happen inside request handling.

### Technical Plan

- Add job table:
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
- Start with in-process worker for local beta.
- Design so Redis/RQ/Celery can replace it later.
- Add endpoints:
  - `POST /api/compare-jobs`
  - `GET /api/jobs/<job_id>`

### Acceptance Criteria

- Compare requests return a job ID quickly.
- Frontend shows processing state.
- Failed CAD jobs show user-safe error messages.
- Worker failures do not crash request handlers.

## Feature 4.2: Diff Confidence And Warnings

### Problem

CAD diff results can be approximate. Users need honest confidence signals.

### Technical Plan

- Expand diff result metadata:
  - method.
  - confidence.
  - warning.
  - tolerance.
  - alignment mode.
  - source face counts.
  - processing version.
- Show warning panel in MPR when:
  - fallback method was used.
  - files are not watertight.
  - alignment is centroid-only.
  - file format support was partial.

### Acceptance Criteria

- Users can tell when a diff is high-confidence vs approximate.
- Diff limitations are visible without reading logs.
- Investor demo can explain trust boundaries clearly.

## Feature 4.3: Alignment Controls

### Problem

Centroid alignment is too naive for real CAD review.

### Technical Plan

Phase 1:

- Expose alignment mode in UI:
  - centroid alignment.
  - no alignment.
- Store selected alignment mode per diff job.

Phase 2:

- Add manual transform controls:
  - translation.
  - rotation.
  - reset.
- Store transform metadata.

Phase 3:

- Investigate automatic registration for mesh alignment.

### Acceptance Criteria

- Users know what alignment was applied.
- Reviewer can avoid misleading centroid alignment when inappropriate.
- Alignment metadata is stored with diff results.

---

# Phase 5: MPR Review Intelligence

Goal: make Syncad more than a viewer by turning diffs into review decisions.

## Feature 5.1: Structured Change Summary

### Problem

A visual overlay is useful, but reviewers need a written summary of what changed.

### Technical Plan

- Generate a deterministic first version from diff metrics:
  - added volume.
  - removed volume.
  - unchanged ratio.
  - method/confidence.
  - changed artifact list.
- Later add AI-assisted summary after the deterministic summary is stable.
- Store summary on `diff_results` or `pull_request`.
- Render summary in MPR rail.

### Acceptance Criteria

- Every MPR with a diff has a summary.
- Summary is based on actual diff metadata.
- No hallucinated engineering claims in deterministic mode.

## Feature 5.2: Spatial Review Threads

### Problem

Current annotations are point notes. Real review needs threaded discussion tied to geometry.

### Technical Plan

- Extend annotations:
  - `title`
  - `body`
  - `status`
  - `position`
  - `created_by`
  - `resolved_by`
  - `resolved_at`
- Add annotation comments table or nested thread model.
- Allow resolve/unresolve.
- Update viewer pins by status.

### Acceptance Criteria

- Reviewers can create a spatial issue.
- Engineers can reply.
- Reviewer can resolve it.
- Resolved status persists and appears in timeline.

## Feature 5.3: Review Checklists

### Problem

Robotics teams need repeatable review quality, not only ad hoc comments.

### Technical Plan

- Add checklist templates:
  - mechanical clearance.
  - manufacturability.
  - fasteners/interfaces.
  - wiring/harness impact.
  - firmware impact.
  - electrical impact.
- Store checklist item completion per MPR.
- Allow required checklist items before approval.

### Acceptance Criteria

- MPR can show a robotics-oriented checklist.
- Approval can optionally require checklist completion.
- Checklist state persists.

---

# Phase 6: Integrations And Demo Story

Goal: make Syncad feel useful in an existing robotics workflow.

## Feature 6.1: GitHub Link Integration

### Problem

The current GitHub connector is mostly metadata.

### Technical Plan

Initial real integration:

- Store GitHub repo URL and linked PR URL.
- Validate URLs.
- Show linked software PR and commits.
- Add "copy Syncad MPR link" for GitHub comment usage.

Later:

- GitHub OAuth/app.
- Post MPR status comment to GitHub PR.
- Read linked PR status.
- Mirror checks.

### Acceptance Criteria

- A robotics team can link a firmware PR to a hardware MPR.
- The MPR shows software context credibly.
- No fake sync status is displayed as real.

## Feature 6.2: Pitch Demo Dataset

### Problem

The pitch needs a crisp robotics scenario, not generic placeholder data.

### Technical Plan

- Create one canonical robotics demo:
  - robot arm or rover subsystem.
  - baseline CAD revision.
  - modified shield/bracket/clearance revision.
  - linked firmware commit.
  - electrical artifact.
  - release notes.
  - one reviewer requesting changes.
  - one annotation tied to a geometry risk.
- Make reset restore this scenario.
- Update README with pitch route.

### Acceptance Criteria

- Demo tells a complete story in under 5 minutes.
- Investor sees product category quickly.
- Robotics team sees a realistic workflow.

## Feature 6.3: Review Packet Export

### Problem

Teams need to share review outcomes outside Syncad.

### Technical Plan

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
- Later add PDF export.

### Acceptance Criteria

- User can export a complete review record.
- Export contains enough context to understand decision history.

---

# Phase 7: Investor-Ready Polish

Goal: deliver the product as a coherent, pitchable experience.

## Feature 7.1: First-Run Experience

### Problem

New users should land directly in the product value, not in setup confusion.

### Technical Plan

- Default route should show repository/MPR demo entry points.
- Add clear CTA:
  - open demo MPR.
  - create review.
  - upload revisions.
- Avoid marketing-heavy landing page inside the app.

### Acceptance Criteria

- New visitor reaches MPR demo in one click.
- App communicates product purpose through workflow, not explanatory copy.

## Feature 7.2: Visual QA And Responsiveness

### Problem

The MPR interface is dense and must hold up on demo screens.

### Technical Plan

- Run browser visual checks for:
  - desktop 1440x900.
  - laptop 1280x800.
  - tablet width.
- Fix text overflow, panel clipping, and viewer sizing.
- Ensure 3D canvas is nonblank.
- Ensure controls do not overlap.

### Acceptance Criteria

- MPR route is visually stable on common demo viewport sizes.
- No major text overflow.
- 3D viewer loads and renders overlays.

## Feature 7.3: Pitch Documentation

### Problem

Investors and design partners need a crisp product narrative.

### Technical Plan

- Add `PITCH_DEMO.md`:
  - product thesis.
  - target user.
  - pain point.
  - demo route.
  - demo script.
  - current limitations.
  - roadmap.
- Add screenshots after visual QA.
- Keep limitations honest.

### Acceptance Criteria

- A founder can demo Syncad from the doc without improvising.
- Limitations are clear but do not undermine the core value.

---

# Technical Architecture Target

## Backend

Recommended near-term backend shape:

- Flask API remains acceptable for beta.
- Add service layers:
  - auth service.
  - repository service.
  - revision service.
  - diff service.
  - storage service.
  - job service.
- Move route handlers away from direct persistence logic.
- Add database-backed persistence.
- Add tests around services and routes.

## Frontend

Recommended frontend shape:

- Next.js remains primary UI.
- Keep MPR route as main product surface.
- Use server data for initial load.
- Use client state only for local interaction state.
- Avoid duplicating backend truth in Zustand.
- Add clear loading/error states for CAD jobs.

## CAD Engine

Recommended CAD engine direction:

- Keep current `trimesh`/`pyvista` path for prototype.
- Treat STEP/IGES support carefully in UI wording.
- Add processing metadata and warnings.
- Move heavy work into jobs.
- Later investigate stronger CAD translation/geometry kernels.

---

# Testing Requirements

Minimum tests before pitch:

- Backend:
  - health endpoint.
  - repository detail.
  - PR detail.
  - create comment.
  - create annotation.
  - update annotation.
  - approve/request changes.
  - merge requires approval.
  - preview mode blocks mutation.
  - compare direction produces distinct ordered keys.

- Frontend:
  - production build.
  - MPR route renders.
  - repository route renders.
  - disabled preview actions behave correctly.

- CAD:
  - demo revisions seed.
  - compare returns added/removed/unchanged URLs.
  - missing revision returns safe error.
  - same revision rejected.

---

# Definition Of Done

A feature is done only when:

- implementation is complete.
- user-facing behavior is wired into the real flow.
- errors are handled.
- tests or verification are added proportional to risk.
- documentation is updated if behavior changed.
- frontend build passes.
- backend compile/tests pass.

---

# Pitch-Ready Definition

Syncad is ready to pitch when the team can demonstrate:

1. A robotics-flavored MPR opens cleanly.
2. The CAD diff loads in the browser.
3. Added/removed geometry is visually clear.
4. A reviewer adds a spatial annotation.
5. A reviewer requests changes.
6. The author responds or updates review context.
7. A reviewer approves.
8. The PR is merged or marked accepted.
9. The review timeline records the decision.
10. The review can be exported or shared.

The demo should make the product thesis obvious:

> Syncad gives hardware teams the review clarity that software teams get from GitHub.

