# Feature 3.2: Repository Membership And Roles

## Phase

Phase 3: Authentication And Permissions

## Objective

Make permissions repository-scoped instead of global demo roles.

## Technical Plan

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
- Enforce permission boundaries across mutation endpoints.
- Add tests for role behavior.

## Acceptance Criteria

- Role checks are repository-scoped.
- Viewers cannot mutate.
- Reviewers can comment, annotate, and review but cannot merge unless policy allows.
- Unauthorized requests return consistent 403 errors.

