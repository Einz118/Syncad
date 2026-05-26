# Phase 0 Verification Guide

Use these checks before and after each roadmap feature so Syncad stays on a known-good baseline.

## Required Checks

Run from the repository root:

```powershell
python -m compileall app.py utils
```

Run from `frontend/`:

```powershell
npm.cmd run build
```

Both commands must pass before creating a checkpoint commit.

## Local Services

Backend:

```text
http://127.0.0.1:5000
```

Frontend:

```text
http://127.0.0.1:3000
```

Main demo route:

```text
http://127.0.0.1:3000/mpr/repo-orbital-labs/pr-shield-upgrade
```

## Smoke Checks

- `GET /api/health` returns `ok: true`.
- `/` loads the repository dashboard.
- `/repositories/repo-orbital-labs` loads the repository workspace.
- `/mpr/repo-orbital-labs/pr-shield-upgrade` loads the main CAD review demo.
- The MPR route shows:
  - changed-file tree
  - two visible demo CAD models
  - GitHub connector panel
  - comments panel
  - review actions

## Generated Artifact Guardrails

Do not stage these as part of a baseline checkpoint:

- `.next/`
- `frontend/.next/`
- `__pycache__/`
- `data/`
- generated static CAD diff and thumbnail assets
- accidental `frontend/next-env.d.ts` changes from `.next/types/routes.d.ts` to `.next/dev/types/routes.d.ts`

## Visual QA Note

Playwright screenshot capture has timed out in this environment. Until that is repaired, use browser/manual visual checks for screenshot-level layout verification.
