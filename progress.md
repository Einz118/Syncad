# Syncad Progress

Date: 2026-05-25

## Summary

We polished Syncad from a basic MVP preview into a GitHub-style CAD review demo. The app now presents a dark engineering workspace with a fixed sidebar, repository context, branch comparison toolbar, CAD diff viewer, changed-file tree, pull request review rail, comments, GitHub connector, cross-team reviewers, and auto-sync settings.

## Completed Work

- Added GitHub connector demo data and frontend display for the linked software repository.
- Added interactive demo reset support.
- Preserved the current backend contract and local JSON-backed demo behavior.
- Restyled the Next.js app shell to match the provided Syncad/GitHub-style screenshot.
- Reworked the MPR page as the primary demo surface:
  - Changes/file tree.
  - Side-by-side CAD comparison area.
  - Floating CAD viewer toolbar.
  - Review timeline.
  - Pull request metadata.
  - Comments and spatial annotations.
  - GitHub connector and reviewer panels.
- Restyled the repository home and repository workspace to match the same visual system.
- Fixed the comment section overflow where author names, timestamps, status labels, and comment text could exceed the panel frame.

## Preserved Functionality

- CAD layer toggles and opacity controls.
- Spatial annotation creation and editing.
- Review comments.
- Approve, request changes, and merge actions.
- Branch creation.
- Commit upload.
- MPR creation.
- GitHub link display and update.
- Demo reset.

## Verification Run

- `npm.cmd run build` passed.
- `python -m compileall app.py utils` passed.
- Local route smoke checks passed:
  - `/`
  - `/repositories/repo-orbital-labs`
  - `/mpr/repo-orbital-labs/pr-shield-upgrade`
- Backend mutation smoke checks passed:
  - approve
  - comment
  - annotation
  - merge
  - GitHub link update
  - reset

## GitHub Status

- The earlier MVP demo polish was committed and pushed to GitHub:
  - Commit: `82bd064 Polish Syncad MVP demo`
  - Branch: `main`
  - Remote: `https://github.com/Einz118/Syncad.git`
- The latest screenshot-matched UI redesign and comment overflow fix are local changes and have not been committed or pushed yet.

## Notes

- Playwright screenshot capture timed out in this environment, so visual QA was limited to build, route, content, and server smoke checks.
- Frontend and backend local dev servers were used during verification:
  - Frontend: `http://127.0.0.1:3000`
  - Backend: `http://127.0.0.1:5000`
