"use client";

import { CheckCircle2, Eye, EyeOff, GitBranch, Github, GitCommit, GitCompareArrows, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createAnnotation, createComment, mergePullRequest, updateAnnotationBody, updateReview } from "@/lib/api";
import type { Annotation, DiffResult, GitHubConnector, PullRequestDetail, ReviewStatus, TimelineEvent } from "@/lib/types";
import { Viewer3D } from "@/components/viewer-3d";
import { useMprStore } from "@/store/use-mpr-store";

const views = [
  { label: "Front", cameraPosition: [0, 0, 6] as [number, number, number] },
  { label: "Top", cameraPosition: [0, 6, 0.01] as [number, number, number] },
  { label: "Right", cameraPosition: [6, 0, 0] as [number, number, number] },
];

export function MprView({
  repoId,
  detail,
  diff,
  previewMode,
  githubConnector,
}: {
  repoId: string;
  detail: PullRequestDetail;
  diff: DiffResult;
  previewMode: boolean;
  githubConnector: GitHubConnector;
}) {
  const [reviewState, setReviewState] = useState(detail.pull_request.review_state);
  const [savingReview, setSavingReview] = useState(false);
  const [comments, setComments] = useState(detail.pull_request.comments);
  const [commentBody, setCommentBody] = useState("");
  const [merged, setMerged] = useState(detail.pull_request.status === "merged");
  const annotations = useMprStore((state) => state.annotations);
  const selectedId = useMprStore((state) => state.selectedId);
  const setAnnotations = useMprStore((state) => state.setAnnotations);
  const selectAnnotation = useMprStore((state) => state.selectAnnotation);
  const updateLocalAnnotation = useMprStore((state) => state.updateAnnotation);
  const unchangedOpacity = useMprStore((state) => state.unchangedOpacity);
  const setOpacity = useMprStore((state) => state.setUnchangedOpacity);
  const showAdded = useMprStore((state) => state.showAdded);
  const showRemoved = useMprStore((state) => state.showRemoved);
  const showUnchanged = useMprStore((state) => state.showUnchanged);
  const toggleLayer = useMprStore((state) => state.toggleLayer);

  useEffect(() => {
    setAnnotations(detail.pull_request.annotations ?? []);
  }, [detail.pull_request.annotations, setAnnotations]);

  const changedFiles = detail.source_commit?.artifacts ?? [];
  const isOpen = !merged;
  const reviewStatuses = useMemo<ReviewStatus[]>(
    () => [
      { label: diff.method === "boolean" ? "Boolean CAD diff" : "Distance CAD diff", tone: diff.confidence === "high" ? "passed" : "warning" },
      { label: reviewState === "approved" ? "Review approved" : "Reviewer feedback", tone: reviewState === "approved" ? "passed" : "warning" },
      { label: `${changedFiles.length} changed artifacts`, tone: "neutral" },
    ],
    [changedFiles.length, diff.confidence, diff.method, reviewState],
  );
  const timeline = useMemo<TimelineEvent[]>(
    () => [
      {
        id: "opened",
        label: "MPR opened",
        detail: `${detail.pull_request.source_branch} into ${detail.pull_request.target_branch}`,
        created_at: detail.pull_request.created_at,
      },
      ...comments.map((comment) => ({
        id: comment.id,
        label: "Review comment",
        detail: comment.body,
        created_at: comment.created_at,
      })),
    ],
    [comments, detail.pull_request.created_at, detail.pull_request.source_branch, detail.pull_request.target_branch],
  );

  async function handleReview(nextState: "approved" | "changes_requested") {
    if (previewMode) return;
    setSavingReview(true);
    try {
      const updated = await updateReview(repoId, detail.pull_request.id, nextState);
      setReviewState(updated.review_state);
    } finally {
      setSavingReview(false);
    }
  }

  async function handleAddAnnotation(position: [number, number, number]) {
    if (previewMode) return;
    const annotation = await createAnnotation(repoId, detail.pull_request.id, position);
    setAnnotations([...annotations, annotation]);
    selectAnnotation(annotation.id);
  }

  async function handleAnnotationBodyChange(annotation: Annotation, body: string) {
    if (previewMode) return;
    updateLocalAnnotation(annotation.id, body);
    await updateAnnotationBody(repoId, detail.pull_request.id, annotation.id, body);
  }

  async function handleComment(event: React.FormEvent) {
    event.preventDefault();
    if (previewMode || !commentBody.trim()) return;
    const comment = await createComment(repoId, detail.pull_request.id, commentBody);
    setComments([...comments, comment]);
    setCommentBody("");
  }

  async function handleMerge() {
    if (previewMode || reviewState !== "approved" || !isOpen) return;
    await mergePullRequest(repoId, detail.pull_request.id);
    setMerged(true);
  }

  return (
    <main className="mx-auto grid max-w-[1440px] gap-4 p-4 md:p-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section className="space-y-4">
        <article className="rounded-md border border-[#2a313c] bg-[#101620]">
          <header className="grid gap-4 border-b border-[#242932] p-4 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#12301f] px-2.5 py-1 text-xs font-semibold text-[#7ee787]">{isOpen ? "Open" : "Merged"}</span>
                <span className="mono text-sm text-[#8b949e]">MPR #{detail.pull_request.number}</span>
              </div>
              <h1 className="mt-2 text-2xl font-semibold text-[#f0f6fc]">{detail.pull_request.title}</h1>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#8b949e]">
                <GitBranch size={15} />
                {detail.pull_request.source_branch} into {detail.pull_request.target_branch}
                <span className="text-[#3fb950]">CAD diff ready</span>
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Metric label="Added material" value={`+${diff.metrics.added_volume} cm3`} tone="positive" />
              <Metric label="Removed material" value={`-${diff.metrics.removed_volume} cm3`} tone="negative" />
            </div>
          </header>

          <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_240px]">
            <div className="h-[540px] border-b border-[#242932] bg-[#07090d] lg:border-b-0 lg:border-r">
              <Viewer3D urls={diff.urls} onAddAnnotation={!previewMode ? handleAddAnnotation : undefined} />
            </div>
            <aside className="space-y-5 p-4">
              <div>
                <p className="text-sm font-semibold text-[#f0f6fc]">Layers</p>
                <div className="mt-3 space-y-2">
                  <LayerButton label="Added" active={showAdded} onClick={() => toggleLayer("added")} tone="added" />
                  <LayerButton label="Removed" active={showRemoved} onClick={() => toggleLayer("removed")} tone="removed" />
                  <LayerButton label="Unchanged" active={showUnchanged} onClick={() => toggleLayer("unchanged")} tone="neutral" />
                </div>
              </div>
              <label className="block">
                <div className="flex items-center justify-between text-sm">
                  <span>Unchanged opacity</span>
                  <span className="text-[#8b949e]">{Math.round(unchangedOpacity * 100)}%</span>
                </div>
                <input value={unchangedOpacity} onChange={(event) => setOpacity(Number(event.target.value))} type="range" min="0" max="1" step="0.05" className="mt-3 w-full accent-emerald-500" />
              </label>
              <div className="rounded border border-[#242932] bg-[#0d1117] p-3 text-sm text-[#8b949e]">
                {diff.method === "boolean" ? "Boolean comparison" : "Approximate distance comparison"} · {diff.confidence} confidence
              </div>
            </aside>
          </div>
          {diff.warning ? <div className="border-t border-[#3d2f13] bg-[#2d2106] px-4 py-3 text-sm text-[#d29922]">{diff.warning}</div> : null}
        </article>

        <div className="grid gap-3 md:grid-cols-3">
          {views.map((view) => (
            <article key={view.label} className="overflow-hidden rounded-md border border-[#2a313c] bg-[#101620]">
              <header className="flex items-center justify-between border-b border-[#242932] px-3 py-2 text-sm">
                <span>{view.label} view</span>
                <span className="text-xs text-[#8b949e]">R/G diff</span>
              </header>
              <div className="h-[180px] bg-[#07090d]">
                <Viewer3D urls={diff.urls} cameraPosition={view.cameraPosition} interactive={false} />
              </div>
            </article>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="Changed artifacts">
            <div className="space-y-2">
              {changedFiles.map((artifact) => (
                <div key={artifact.id} className="grid grid-cols-[minmax(0,1fr)_90px] gap-3 rounded border border-[#242932] bg-[#0d1117] px-3 py-2 text-sm">
                  <span className="truncate">{artifact.path}</span>
                  <span className="uppercase text-[#8b949e]">{artifact.type}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Spatial annotations">
            {annotations.length === 0 ? <p className="rounded border border-dashed border-[#343b47] p-3 text-sm text-[#8b949e]">Click the main CAD viewer to leave a spatial note.</p> : null}
            <div className="space-y-3">
              {annotations.map((annotation) => (
                <div key={annotation.id} className={`rounded border p-3 ${selectedId === annotation.id ? "border-[#3fb950] bg-[#12301f]" : "border-[#242932] bg-[#0d1117]"}`}>
                  <button onClick={() => selectAnnotation(annotation.id)} className="text-left text-xs text-[#8b949e]">Annotation {annotation.index}</button>
                  <textarea value={annotation.body} onChange={(event) => handleAnnotationBodyChange(annotation, event.target.value)} disabled={previewMode} className="mt-2 min-h-20 w-full resize-none rounded-md border border-[#343b47] bg-[#07090d] p-2 text-sm text-[#e6edf3] outline-none" placeholder="Leave a spatial review note..." />
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <Panel title="Review notes">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3">
              {comments.map((comment) => (
                <div key={comment.id} className="rounded border border-[#242932] bg-[#0d1117] p-3">
                  <p className="text-sm font-semibold">{comment.author_id}</p>
                  <p className="mt-1 text-sm text-[#8b949e]">{comment.body}</p>
                </div>
              ))}
            </div>
            <form onSubmit={handleComment} className="space-y-2">
              <textarea value={commentBody} onChange={(event) => setCommentBody(event.target.value)} disabled={previewMode || !isOpen} placeholder="Add review comment..." className="min-h-28 w-full rounded-md border border-[#343b47] bg-[#0d1117] p-3 text-sm outline-none focus:border-[#58a6ff]" />
              <button disabled={previewMode || !isOpen || !commentBody.trim()} className="primary-action">Comment</button>
            </form>
          </div>
        </Panel>
      </section>

      <aside className="space-y-4">
        <Rail title="GitHub connector" icon={<Github size={16} />}>
          <p className="text-sm font-semibold text-[#f0f6fc]">Linked software repository</p>
          <a href={githubConnector.github_repo_url} target="_blank" rel="noreferrer" className="block truncate text-sm text-[#79c0ff]">{githubConnector.github_repo_url}</a>
          {detail.pull_request.github_pr_url ? <a href={detail.pull_request.github_pr_url} target="_blank" rel="noreferrer" className="block truncate text-sm text-[#79c0ff]">Linked GitHub PR</a> : null}
          {githubConnector.latest_software_commit ? (
            <div className="rounded border border-[#242932] bg-[#0d1117] p-3">
              <p className="flex items-center gap-2 text-sm font-semibold"><GitCommit size={15} /> {githubConnector.latest_software_commit.sha}</p>
              <p className="mt-1 text-sm text-[#8b949e]">{githubConnector.latest_software_commit.message}</p>
            </div>
          ) : null}
        </Rail>

        <Rail title="Cross-team reviewers">
          {githubConnector.cross_team_reviewers.map((reviewer) => (
            <div key={`${reviewer.name}-${reviewer.discipline}`} className="flex items-center justify-between gap-3 text-sm">
              <span>
                <span className="block font-semibold text-[#e6edf3]">{reviewer.name}</span>
                <span className="text-xs text-[#8b949e]">{reviewer.discipline}</span>
              </span>
              <span className="rounded border border-[#343b47] px-2 py-1 text-xs text-[#8b949e]">{reviewer.status}</span>
            </div>
          ))}
        </Rail>

        <Rail title="Review status">
          {reviewStatuses.map((status) => (
            <div key={status.label} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2">
                {status.tone === "passed" ? <CheckCircle2 size={15} className="text-[#3fb950]" /> : status.tone === "warning" ? <TriangleAlert size={15} className="text-[#d29922]" /> : <GitCompareArrows size={15} className="text-[#8b949e]" />}
                {status.label}
              </span>
              <span className="text-xs text-[#8b949e]">{status.tone === "passed" ? "Passed" : status.tone === "warning" ? "Review" : "Tracked"}</span>
            </div>
          ))}
        </Rail>

        <Rail title="Timeline">
          <div className="space-y-3">
            {timeline.map((event) => (
              <div key={event.id} className="border-l border-[#343b47] pl-3">
                <p className="text-sm font-semibold">{event.label}</p>
                <p className="text-sm text-[#8b949e]">{event.detail}</p>
              </div>
            ))}
          </div>
        </Rail>

        <Rail title="Decision">
          {previewMode ? <p className="text-sm text-[#8b949e]">Preview mode is read-only; decisions are shown but not editable.</p> : null}
          {!isOpen ? <p className="text-sm text-[#8b949e]">This review is already merged; the decision is locked.</p> : null}
          <div className="grid gap-2">
            <button onClick={() => handleReview("changes_requested")} disabled={savingReview || previewMode || !isOpen} className="rounded-md border border-[#343b47] px-3 py-2 text-sm font-semibold disabled:opacity-50">Request changes</button>
            <button onClick={() => handleReview("approved")} disabled={savingReview || previewMode || !isOpen} className="rounded-md bg-[#1f883d] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Approve</button>
            <button onClick={handleMerge} disabled={previewMode || !isOpen || reviewState !== "approved"} className="rounded-md bg-[#8250df] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Merge</button>
          </div>
        </Rail>
      </aside>
    </main>
  );
}

function Metric({ label, value, tone }: { label: string; value: string; tone: "positive" | "negative" }) {
  return (
    <div className="rounded border border-[#242932] bg-[#0d1117] p-3">
      <p className="text-xs text-[#8b949e]">{label}</p>
      <p className={`mt-1 text-xl font-semibold ${tone === "positive" ? "text-[#3fb950]" : "text-[#f85149]"}`}>{value}</p>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-md border border-[#2a313c] bg-[#101620]">
      <header className="border-b border-[#242932] px-4 py-3 text-sm font-semibold">{title}</header>
      <div className="space-y-3 p-4">{children}</div>
    </section>
  );
}

function Rail({ title, children, icon }: { title: string; children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <section className="rounded-md border border-[#2a313c] bg-[#101620]">
      <header className="flex items-center gap-2 border-b border-[#242932] px-4 py-3 text-sm font-semibold">{icon}{title}</header>
      <div className="space-y-3 p-4">{children}</div>
    </section>
  );
}

function LayerButton({ label, active, onClick, tone }: { label: string; active: boolean; onClick: () => void; tone: "added" | "removed" | "neutral" }) {
  const dot = tone === "added" ? "bg-[#3fb950]" : tone === "removed" ? "bg-[#f85149]" : "bg-[#8b949e]";
  return (
    <button onClick={onClick} className="flex w-full items-center justify-between rounded-md border border-[#343b47] bg-[#0d1117] px-3 py-2 text-sm">
      <span className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${dot}`} />{label}</span>
      {active ? <Eye size={15} /> : <EyeOff size={15} className="text-[#8b949e]" />}
    </button>
  );
}
