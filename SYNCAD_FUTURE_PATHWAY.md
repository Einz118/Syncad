# Syncad Future Pathway

Date: 2026-05-26  
Purpose: define how Syncad can mature from its current preview-stage prototype into a competitive product against Bild / getbild.com without trying to copy Bild feature-for-feature.

## Executive Direction

Syncad should not try to become a full PDM/PLM platform immediately. Bild is already far ahead on that axis: cloud PDM, PLM workflows, BOMs, supplier collaboration, check-in/check-out, enterprise security, compliance, and integrations.

Syncad's strongest path is narrower and sharper:

> Become the best GitHub-style review layer for hardware and mechatronic changes.

The product should help teams answer one critical question:

> What changed, why does it matter, and is it safe to approve?

CAD diff is the proof layer. MPRs are the workflow. Cross-discipline context is the moat.

## Strategic Positioning

### Do Not Compete As

- a full PDM replacement.
- a PLM suite.
- a BOM management platform.
- a supplier portal.
- a generic CAD file vault.

Those are Bild's strongest areas.

### Compete As

- a hardware pull-request system.
- a visual CAD review layer.
- a mechatronic change review workspace.
- a lightweight approval layer that connects CAD, firmware, electrical, and documentation changes.
- a product that gives hardware teams the clarity software teams get from GitHub pull requests.

Recommended positioning:

> Syncad is the review layer for hardware teams. Compare CAD revisions, understand physical changes, discuss risks, and approve mechatronic work before it reaches the build.

## Competitive Thesis

Bild is where product data is managed.

Syncad should become where product changes are reviewed.

That difference matters. Teams may already have CAD storage, GitHub, shared drives, PLM, or PDM. Syncad does not need to replace all of that on day one. It can sit above those systems and make change review faster, clearer, and more trustworthy.

## Product Pillars

### 1. CAD Change Truth

Syncad must make visual diffing reliable enough that engineers trust it.

Core capabilities:

- ordered before/after comparison.
- clear added, removed, unchanged, and eventually modified/moved geometry.
- explicit confidence labels.
- alignment assumptions shown to users.
- warnings when diff results are approximate.
- repeatable compare outputs.
- persistent diff records tied to MPRs.

Near-term requirements:

- add tests for compare direction and output semantics.
- keep directional diff cache behavior.
- add processing version metadata to cached diff results.
- improve unsupported-format messaging.
- add manual or guided alignment controls before claiming production-grade diffing.

### 2. Mechanical Pull Requests

MPRs should be Syncad's signature workflow.

An MPR should contain:

- source and target revisions.
- CAD diff evidence.
- changed artifact list.
- comments.
- spatial annotations.
- reviewer decisions.
- checks and warnings.
- linked firmware/software PRs.
- approval and merge history.

Every feature should strengthen the MPR loop. If a feature does not help a reviewer understand or approve a change, it is probably not next.

### 3. Mechatronic Context

Bild can own PDM breadth. Syncad should own review context across disciplines.

Syncad should connect:

- mechanical CAD changes.
- firmware commits.
- electrical board files.
- drawings.
- release notes.
- test evidence.
- GitHub PRs.
- issue tracker references.

The differentiator is not just "show a model." It is "show what changed across the system and help the team decide."

### 4. Lightweight Adoption

Syncad should be easy for small hardware teams to try.

Early adoption path:

- upload two CAD revisions.
- generate a review link.
- invite a reviewer.
- add annotations and comments.
- approve or request changes.
- export or share the review packet.

Avoid requiring a full PDM migration before users get value.

## Technical Pathway

### Phase 1: Make The Demo Honest And Reliable

Goal: convert the current polished prototype into a trustworthy design-partner preview.

Priority work:

- Add a real test suite.
- Add tests for:
  - upload validation.
  - compare direction.
  - missing revision handling.
  - review permissions.
  - comment creation.
  - annotation creation/update.
  - merge rules.
- Replace hardcoded UI counts and timestamps with real backend data.
- Remove or disable purely theatrical controls.
- Show when data is demo-seeded.
- Improve API error messages in the frontend.
- Preserve preview mode for public demos.

Success criteria:

- a user can complete one MPR review without encountering fake controls.
- build and backend checks pass reliably.
- the product is clearly labeled as preview-stage where appropriate.

### Phase 2: Make Review Data Durable

Goal: make comments, annotations, reviews, and MPR state safe enough for real users.

Priority work:

- Replace JSON files with a database.
- Store CAD files and generated assets in object storage.
- Add repository/workspace membership.
- Add real authentication.
- Remove trusted `X-User-Id` identity.
- Add authorization to every mutation endpoint.
- Add audit events for:
  - review submitted.
  - comment added.
  - annotation added.
  - annotation edited.
  - PR approved.
  - PR merged.
- Add transaction-like guarantees between file storage and metadata updates.

Success criteria:

- two users can work without overwriting each other's state.
- review history survives restarts and deployments.
- every mutation has a real actor.

### Phase 3: Make CAD Processing Production-Shaped

Goal: expensive CAD work should be asynchronous, observable, and retryable.

Priority work:

- Move CAD conversion, thumbnail generation, and diffing into background jobs.
- Add job status endpoints.
- Add frontend loading states for processing.
- Add retries and failure states.
- Add retention policy for generated diff assets.
- Track processing time, file size, face count, method, confidence, and warnings.
- Store diff results by ordered revision pair and processing version.

Success criteria:

- large compares do not block request workers.
- users can see progress and failure reasons.
- generated files do not grow forever.

### Phase 4: Build The Review Intelligence Layer

Goal: compete with Bild Delta's CAD difference analyzer by making Syncad's MPRs more useful than raw visual diffs.

Priority work:

- Generate structured change summaries.
- Identify likely changed regions.
- Attach annotations to geometry regions.
- Add reviewer checklist templates.
- Add impact tags:
  - manufacturing.
  - clearance.
  - strength.
  - wiring.
  - thermal.
  - cost.
  - assembly.
- Add exportable review packets.
- Add side-by-side before/after screenshots.
- Add "request changes" comments tied to geometry.

Success criteria:

- a reviewer can understand the change without opening native CAD.
- an MPR becomes a durable decision record.
- the diff output explains risk, not only geometry.

### Phase 5: Integrate, Do Not Replace

Goal: connect to systems teams already use.

Priority integrations:

- GitHub:
  - link software PRs.
  - show commit status.
  - post Syncad review links.
  - optionally mirror approval state.
- CAD/PDM import:
  - manual upload first.
  - later connect to cloud storage, Onshape, SolidWorks PDM exports, or other file sources.
- Issue trackers:
  - Linear, Jira, GitHub Issues.
- Export:
  - PDF review packet.
  - STEP/STL/diff asset bundle.
  - JSON review record.

Success criteria:

- Syncad can enter a team's workflow without forcing migration.
- every MPR can point back to source systems.

## Product Roadmap

### Milestone 1: Trustworthy MPR Preview

Timeline target: immediate next milestone.

Deliver:

- one polished MPR route.
- real comments.
- real annotations.
- approve/request-changes/merge backed by durable-enough logic.
- clear diff confidence.
- no misleading controls.
- tests for core API behavior.

This is the minimum product that can be shown seriously to design partners.

### Milestone 2: Collaborative Private Beta

Deliver:

- authentication.
- organizations/workspaces.
- repository membership.
- database persistence.
- object storage.
- background CAD jobs.
- audit timeline.
- email or in-app review invitations.

This is the minimum product that real teams can safely use for non-critical reviews.

### Milestone 3: Competitive Review Intelligence

Deliver:

- automatic change summaries.
- geometry-region annotations.
- reviewer checklist templates.
- CAD screenshots and review packet exports.
- linked GitHub PR context.
- issue tracker links.
- searchable review history.

This is where Syncad begins to compete meaningfully despite not being a full PDM.

### Milestone 4: System Of Record Optionality

Only after the review loop is strong, consider:

- revision release states.
- lightweight part records.
- basic BOM awareness.
- supplier-facing review links.
- PLM/PDM export or sync.

Do this only if customers repeatedly pull Syncad in that direction.

## Competitive Strategy Against Bild

### Bild's Strengths

- PDM/PLM completeness.
- enterprise security posture.
- supplier workflows.
- BOM/change-order management.
- multi-CAD organization support.
- commercial maturity.
- Meru Delta CAD change intelligence.

### Syncad's Target Strengths

- faster adoption.
- GitHub-style review UX.
- MPR workflow.
- mechatronic change context.
- lightweight collaboration.
- review packets that combine geometry, software, electrical, and documentation evidence.

### Avoid Direct Feature Chasing

Do not prioritize:

- full BOM management.
- supplier portals.
- enterprise PLM workflows.
- broad part lifecycle states.
- complex check-in/check-out.

These are valid later, but they are not the right early battleground.

### Win On Review Quality

Syncad should aim to be better at:

- explaining a specific change.
- helping reviewers find risk.
- connecting CAD diffs to software/electrical changes.
- making approval history legible.
- giving small teams GitHub-like review without PLM overhead.

## Ideal Early Customers

Best early users:

- robotics startups.
- university engineering teams becoming companies.
- small aerospace or drone teams.
- hardware teams already using GitHub for firmware.
- teams with frequent mechanical/electrical/software interactions.
- teams too early for heavy PDM/PLM rollout but already feeling review pain.

Poor early users:

- large enterprises requiring mature PDM replacement.
- companies needing ITAR/SOC2/SSO before any pilot.
- teams whose main problem is BOM or supplier management.
- organizations looking for full PLM governance on day one.

## Pricing Direction

Syncad should not charge primarily per CAD diff. The value is review risk reduction.

Possible early pricing:

- Free:
  - limited private reviews.
  - manual upload.
  - basic CAD diff.
  - shareable preview links.

- Team:
  - persistent review history.
  - more storage.
  - comments and annotations.
  - GitHub links.
  - review packets.
  - team permissions.

- Pro / Business:
  - background processing.
  - integrations.
  - audit history.
  - advanced exports.
  - organization controls.

- Enterprise later:
  - SSO.
  - compliance.
  - retention policies.
  - private deployment.
  - PLM/PDM integrations.

## Key Metrics

Track product value through review outcomes, not vanity usage.

Important metrics:

- time from upload to review link.
- time from MPR opened to decision.
- number of comments per MPR.
- number of annotations per MPR.
- percentage of MPRs with linked software/electrical/docs context.
- percentage of reviews completed without opening native CAD.
- compare failure rate.
- background job duration and failure rate.
- repeat teams creating multiple MPRs.

## Immediate Next Actions

1. Commit or isolate the current frontend redesign work.
2. Add a focused backend test suite.
3. Replace remaining hardcoded MPR UI data with backend-derived values.
4. Add a "preview/demo" badge and remove misleading controls.
5. Add real persistence planning:
   - database choice.
   - object storage choice.
   - job queue choice.
6. Define the MPR data model as the core product object.
7. Build a clean design-partner demo script around one complete review.

## Final Recommendation

Syncad can be competitive with Bild only by choosing a different first battlefield.

Bild already owns the mature PDM/PLM story. Syncad should own the hardware review story.

The next winning version of Syncad is not broader. It is more trustworthy, more focused, and more useful in one narrow workflow:

> Open an MPR, see exactly what changed, discuss it in context, and make a confident review decision.

If Syncad becomes excellent at that, it can later expand toward system-of-record capabilities from a position of real product pull instead of trying to rebuild Bild too early.
