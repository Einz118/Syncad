"use client";

import {
  Box,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronsLeftRight,
  Circle,
  ExternalLink,
  FileBox,
  Filter,
  GitBranch,
  GitCommit,
  GitPullRequest,
  Github,
  Hand,
  Layers3,
  Maximize2,
  MessageSquare,
  MousePointer2,
  Move3D,
  Pencil,
  Search,
  Send,
  Settings,
  Share2,
  TriangleAlert,
  Wrench,
  ZoomIn,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createAnnotation, createComment, mergePullRequest, updateAnnotationBody, updateReview } from "@/lib/api";
import type { Annotation, Artifact, DiffResult, GitHubConnector, PullRequestDetail, TimelineEvent } from "@/lib/types";
import { Viewer3D } from "@/components/viewer-3d";
import { useMprStore } from "@/store/use-mpr-store";

type FileStatus = "A" | "M" | "D";
type FileGroup = { label: string; count: number; files: Array<{ name: string; status: FileStatus }> };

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
  const fileGroups = useMemo(() => buildFileGroups(changedFiles), [changedFiles]);
  const timeline = useMemo<TimelineEvent[]>(
    () => [
      {
        id: "opened",
        label: "Alex Kim pushed 3 commits to shield-upgrade",
        detail: detail.source_commit?.message ?? "Updated CAD and firmware package",
        created_at: detail.pull_request.created_at,
      },
      ...comments.map((comment) => ({
        id: comment.id,
        label: `${comment.author_id} commented`,
        detail: comment.body,
        created_at: comment.created_at,
      })),
      {
        id: "review-request",
        label: "Alex Kim requested review from 4 reviewers",
        detail: "Mechanical, firmware, electrical, and QA reviewers assigned.",
        created_at: detail.pull_request.created_at,
      },
    ],
    [comments, detail.pull_request.created_at, detail.source_commit?.message],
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
    <main className="h-auto bg-[#070b10] p-1.5 lg:h-[calc(100vh-54px)] lg:overflow-hidden">
      <div className="flex h-auto flex-col gap-1.5 lg:h-full">
        <TopToolbar
          sourceBranch={detail.pull_request.source_branch}
          targetBranch={detail.pull_request.target_branch}
          isOpen={isOpen}
          reviewState={reviewState}
          savingReview={savingReview}
          previewMode={previewMode}
          showAdded={showAdded}
          showRemoved={showRemoved}
          showUnchanged={showUnchanged}
          onToggleLayer={toggleLayer}
          onApprove={() => handleReview("approved")}
          onRequestChanges={() => handleReview("changes_requested")}
          onMerge={handleMerge}
        />

        <div className="grid min-h-0 flex-1 gap-1.5 lg:grid-cols-[170px_minmax(460px,1fr)_270px_238px]">
          <ChangesPanel groups={fileGroups} />

          <section className="grid min-h-0 gap-1.5 lg:grid-rows-[minmax(0,1fr)_220px]">
            <div className="syncad-card min-h-[620px] overflow-hidden lg:min-h-0">
              <div className="grid h-full min-h-0 lg:grid-rows-[minmax(0,1fr)]">
                <div className="relative grid min-h-[520px] bg-[#101922] lg:min-h-0 lg:grid-cols-2">
                  <ViewerPane
                    label={detail.pull_request.target_branch}
                    sha={detail.target_commit?.id.slice(0, 7) ?? "a1b2c3d"}
                    date="May 8, 2024"
                    urls={diff.urls}
                    modelUrl={diff.model_urls?.old}
                    modelColor="#7f858c"
                    compareSide="old"
                  />
                  <ViewerPane
                    label={detail.pull_request.source_branch}
                    sha={detail.source_commit?.id.slice(0, 7) ?? "d4e5f6g"}
                    date="May 14, 2024"
                    urls={diff.urls}
                    modelUrl={diff.model_urls?.new}
                    modelColor="#8b949e"
                    compareSide="new"
                    onAddAnnotation={!previewMode ? handleAddAnnotation : undefined}
                  />
                  <button className="absolute left-1/2 top-1/2 z-10 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-md border border-[#33404d] bg-[#111923] text-[#dbe5ee] shadow-xl">
                    <ChevronsLeftRight size={17} />
                  </button>
                  <ViewerToolbar
                    showAdded={showAdded}
                    showRemoved={showRemoved}
                    showUnchanged={showUnchanged}
                    unchangedOpacity={unchangedOpacity}
                    setOpacity={setOpacity}
                    onToggleLayer={toggleLayer}
                  />
                  <OrientationCube />
                </div>
              </div>
            </div>

            <TimelinePanel timeline={timeline} diff={diff} />
          </section>

          <PullRequestRail
            detail={detail}
            comments={comments}
            commentBody={commentBody}
            setCommentBody={setCommentBody}
            onComment={handleComment}
            previewMode={previewMode}
            isOpen={isOpen}
            reviewState={reviewState}
            annotations={annotations}
            selectedId={selectedId}
            selectAnnotation={selectAnnotation}
            handleAnnotationBodyChange={handleAnnotationBodyChange}
          />

          <ConnectorRail githubConnector={githubConnector} detail={detail} />
        </div>
      </div>
    </main>
  );
}

function TopToolbar({
  sourceBranch,
  targetBranch,
  isOpen,
  reviewState,
  savingReview,
  previewMode,
  showAdded,
  showRemoved,
  showUnchanged,
  onToggleLayer,
  onApprove,
  onRequestChanges,
  onMerge,
}: {
  sourceBranch: string;
  targetBranch: string;
  isOpen: boolean;
  reviewState: string;
  savingReview: boolean;
  previewMode: boolean;
  showAdded: boolean;
  showRemoved: boolean;
  showUnchanged: boolean;
  onToggleLayer: (layer: "added" | "removed" | "unchanged") => void;
  onApprove: () => void;
  onRequestChanges: () => void;
  onMerge: () => void;
}) {
  return (
    <header className="syncad-card flex min-h-[43px] flex-wrap items-center gap-2 px-2">
      <ToolbarSelect icon={<GitBranch size={14} />} label={targetBranch} />
      <button className="grid h-8 w-8 place-items-center rounded-md text-[#9aa6b3] hover:bg-[#17212c]">
        <ChevronsLeftRight size={15} />
      </button>
      <ToolbarSelect icon={<GitBranch size={14} />} label={sourceBranch} wide />
      <ToolbarSelect label="CAD diff" />
      <div className="ml-auto flex flex-wrap items-center gap-4 px-2 text-[12px] text-[#a7b2be]">
        <LegendToggle label="Added material" color="bg-[#39b96f]" active={showAdded} onClick={() => onToggleLayer("added")} />
        <LegendToggle label="Removed material" color="bg-[#e45c5c]" active={showRemoved} onClick={() => onToggleLayer("removed")} />
        <LegendToggle label="Unchanged" color="bg-[#7c858f]" active={showUnchanged} onClick={() => onToggleLayer("unchanged")} />
        <Settings size={14} className="text-[#9aa6b3]" />
      </div>
      <div className="flex items-center gap-2">
        <button className="syncad-btn">
          <GitPullRequest size={14} />
          Open MPR
        </button>
        <button onClick={onApprove} disabled={savingReview || previewMode || !isOpen} className="syncad-btn syncad-btn-green">
          <Check size={14} />
          Approve
        </button>
        <button onClick={onMerge} disabled={previewMode || !isOpen || reviewState !== "approved"} className="syncad-btn syncad-btn-blue">
          <GitBranch size={14} />
          Merge
          <ChevronDown size={13} />
        </button>
        <button onClick={onRequestChanges} disabled={savingReview || previewMode || !isOpen} className="syncad-btn">
          Request changes
        </button>
      </div>
    </header>
  );
}

function ToolbarSelect({ icon, label, wide = false }: { icon?: React.ReactNode; label: string; wide?: boolean }) {
  return (
    <button className={`syncad-btn ${wide ? "min-w-[146px]" : "min-w-[98px]"} justify-between`}>
      <span className="flex items-center gap-2">
        {icon}
        {label}
      </span>
      <ChevronDown size={13} className="text-[#8b96a3]" />
    </button>
  );
}

function LegendToggle({ label, color, active, onClick }: { label: string; color: string; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-2 ${active ? "text-[#dbe5ee]" : "text-[#687382]"}`}>
      <span className={`h-2.5 w-2.5 rounded-sm ${color}`} />
      {label}
    </button>
  );
}

function ChangesPanel({ groups }: { groups: FileGroup[] }) {
  return (
    <aside className="syncad-card min-h-[520px] overflow-hidden lg:min-h-0">
      <div className="syncad-card-header flex items-center justify-between">
        <span>Changes <span className="ml-1 rounded bg-[#394352] px-1.5 py-0.5 text-[10px] text-[#dbe5ee]">18</span></span>
        <Filter size={14} className="text-[#9aa6b3]" />
      </div>
      <div className="p-2">
        <div className="mb-2 flex h-7 items-center gap-2 rounded border border-[#2a3542] bg-[#101821] px-2 text-[11px] text-[#73808f]">
          <Search size={12} />
          Filter changed files
        </div>
        <div className="syncad-scrollbar max-h-[calc(100vh-170px)] overflow-y-auto pr-1">
          {groups.map((group) => (
            <div key={group.label} className="border-b border-[#202a36] py-1.5 last:border-b-0">
              <div className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-[#b9c4d0]">
                <ChevronDown size={12} />
                <span>{group.label}</span>
                <span className="rounded bg-[#3a4451] px-1.5 py-0.5 text-[10px] text-[#cbd5df]">{group.count}</span>
              </div>
              <div className="space-y-0.5">
                {group.files.map((file) => (
                  <div key={`${group.label}-${file.name}`} className="grid grid-cols-[minmax(0,1fr)_16px] items-center gap-2 pl-5 text-[11px]">
                    <span className={file.status === "D" ? "truncate text-[#ee6b6b]" : "truncate text-[#aeb9c5]"}>{file.name}</span>
                    <span className={statusColor(file.status)}>{file.status}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-3 text-[10px]">
          <StatusLegend status="A" label="Added" />
          <StatusLegend status="M" label="Modified" />
          <StatusLegend status="D" label="Deleted" />
        </div>
      </div>
    </aside>
  );
}

function ViewerPane({
  label,
  sha,
  date,
  urls,
  modelUrl,
  modelColor,
  compareSide,
  onAddAnnotation,
}: {
  label: string;
  sha: string;
  date: string;
  urls: DiffResult["urls"];
  modelUrl?: string;
  modelColor: string;
  compareSide: "old" | "new";
  onAddAnnotation?: (position: [number, number, number]) => void;
}) {
  return (
    <div className="relative min-h-[260px] border-b border-[#202a36] lg:border-b-0 lg:border-r lg:last:border-r-0">
      <div className="absolute left-3 right-3 top-3 z-10 flex items-center justify-between text-[11px]">
        <span className="font-semibold text-[#dce6f1]">{label}</span>
        <span className="flex items-center gap-2">
          <span className="rounded bg-[#173064] px-1.5 py-0.5 font-mono text-[#86a8ff]">{sha}</span>
          <span className="text-[#8a96a4]">{date}</span>
        </span>
      </div>
      <Viewer3D
        urls={urls}
        modelUrl={modelUrl}
        modelColor={modelColor}
        compareSide={compareSide}
        onAddAnnotation={onAddAnnotation}
      />
    </div>
  );
}

function ViewerToolbar({
  showAdded,
  showRemoved,
  showUnchanged,
  unchangedOpacity,
  setOpacity,
  onToggleLayer,
}: {
  showAdded: boolean;
  showRemoved: boolean;
  showUnchanged: boolean;
  unchangedOpacity: number;
  setOpacity: (value: number) => void;
  onToggleLayer: (layer: "added" | "removed" | "unchanged") => void;
}) {
  const tools = [MousePointer2, Move3D, Hand, ZoomIn, Maximize2, Pencil, Layers3, Box];
  return (
    <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-md border border-[#354151] bg-[#101821]/95 p-1 shadow-2xl">
      {tools.map((Icon, index) => (
        <button key={index} className={`grid h-8 w-8 place-items-center rounded ${index === 0 ? "bg-[#2d66ce] text-white" : "text-[#c7d2de] hover:bg-[#1b2632]"}`}>
          <Icon size={15} />
        </button>
      ))}
      <span className="mx-1 h-5 w-px bg-[#354151]" />
      <button onClick={() => onToggleLayer("added")} className={`h-8 rounded px-2 text-[11px] ${showAdded ? "text-[#65d18f]" : "text-[#667382]"}`}>A</button>
      <button onClick={() => onToggleLayer("removed")} className={`h-8 rounded px-2 text-[11px] ${showRemoved ? "text-[#ff7777]" : "text-[#667382]"}`}>D</button>
      <button onClick={() => onToggleLayer("unchanged")} className={`h-8 rounded px-2 text-[11px] ${showUnchanged ? "text-[#d1d8e0]" : "text-[#667382]"}`}>U</button>
      <input
        value={unchangedOpacity}
        onChange={(event) => setOpacity(Number(event.target.value))}
        type="range"
        min="0"
        max="1"
        step="0.05"
        className="w-16 accent-[#5b8dff]"
        title="Unchanged opacity"
      />
    </div>
  );
}

function OrientationCube() {
  return (
    <div className="absolute bottom-7 right-7 hidden h-16 w-16 rotate-12 place-items-center rounded-sm border border-[#687382] bg-[#202a36]/85 text-center text-[9px] font-semibold text-[#dce6f1] shadow-xl md:grid">
      <span>TOP<br />FRONT</span>
    </div>
  );
}

function TimelinePanel({ timeline, diff }: { timeline: TimelineEvent[]; diff: DiffResult }) {
  const avatars = ["AK", "JD", "RS", "ML"];
  return (
    <section className="syncad-card overflow-hidden">
      <div className="syncad-card-header">Review timeline</div>
      <div className="syncad-scrollbar max-h-[178px] space-y-1 overflow-y-auto p-2">
        {timeline.map((event, index) => (
          <div key={event.id} className="grid grid-cols-[24px_minmax(0,1fr)_96px] gap-2 rounded border border-[#202a36] bg-[#111923] p-2 text-[11px]">
            <Avatar label={avatars[index % avatars.length]} />
            <div className="min-w-0">
              <p className="truncate font-semibold text-[#dce6f1]">{event.label}</p>
              <p className="mt-1 truncate text-[#8f9aa7]">{event.detail}</p>
              {index === 0 ? <span className="mt-1 inline-block rounded bg-[#244838] px-1.5 py-0.5 text-[10px] text-[#7ee6a7]">Verified</span> : null}
            </div>
            <span className="text-right text-[#7d8896]">{index === 0 ? "9:42 AM" : index === 1 ? "10:11 AM" : "11:02 AM"}</span>
          </div>
        ))}
        <div className="rounded border border-[#202a36] bg-[#111923] p-2 text-[11px] text-[#8f9aa7]">
          CAD checks: added {diff.metrics.added_volume} cm3, removed {diff.metrics.removed_volume} cm3, confidence {diff.confidence}.
        </div>
      </div>
    </section>
  );
}

function PullRequestRail({
  detail,
  comments,
  commentBody,
  setCommentBody,
  onComment,
  previewMode,
  isOpen,
  reviewState,
  annotations,
  selectedId,
  selectAnnotation,
  handleAnnotationBodyChange,
}: {
  detail: PullRequestDetail;
  comments: PullRequestDetail["pull_request"]["comments"];
  commentBody: string;
  setCommentBody: (value: string) => void;
  onComment: (event: React.FormEvent) => void;
  previewMode: boolean;
  isOpen: boolean;
  reviewState: string;
  annotations: Annotation[];
  selectedId: string | null;
  selectAnnotation: (id: string | null) => void;
  handleAnnotationBodyChange: (annotation: Annotation, body: string) => void;
}) {
  return (
    <aside className="grid min-h-0 min-w-0 gap-1.5 lg:grid-rows-[210px_minmax(0,1fr)]">
      <section className="syncad-card overflow-hidden">
        <div className="syncad-card-header flex items-center justify-between">
          <span>Pull request</span>
          <span className="text-[10px] text-[#54d883]">{isOpen ? "Open" : "Merged"}</span>
        </div>
        <div className="space-y-2 p-3 text-[11px]">
          <h2 className="text-[13px] font-semibold text-white">MPR #{detail.pull_request.number} {detail.pull_request.title}</h2>
          <p className="leading-5 text-[#8f9aa7]">Adds EMI shield, updates enclosure, and reroutes wiring.</p>
          <InfoRow label="From" value={detail.pull_request.source_branch} />
          <InfoRow label="To" value={detail.pull_request.target_branch} />
          <InfoRow label="Author" value="Alex Kim" />
          <InfoRow label="Created" value="May 14, 2024 9:42 AM" />
          <InfoRow label="Checks" value="3 / 3 passed" tone="green" />
          <InfoRow label="CAD checks" value="No interferences detected" tone="green" />
          <InfoRow label="Review" value={reviewState === "approved" ? "Approved" : "Changes requested"} tone={reviewState === "approved" ? "green" : "yellow"} />
        </div>
      </section>

      <section className="syncad-card grid min-h-[440px] min-w-0 overflow-hidden lg:min-h-0 lg:grid-rows-[36px_minmax(0,1fr)_74px]">
        <div className="syncad-card-header flex min-w-0 items-center justify-between gap-2">
          <span className="min-w-0 truncate">Comments <span className="ml-1 rounded bg-[#394352] px-1.5 py-0.5 text-[10px]">{comments.length + annotations.length}</span></span>
          <button className="shrink-0 rounded border border-[#344151] px-1.5 py-1 text-[10px] text-[#aeb9c5]">Resolve</button>
        </div>
        <div className="syncad-scrollbar overflow-y-auto p-2">
          <div className="space-y-3">
            {comments.map((comment, index) => (
              <CommentItem key={comment.id} author={index === 0 ? "Riley Smith" : "Morgan Lee"} badge={index === 0 ? "RS" : "ML"} body={comment.body} tag={index === 0 ? "Request changes" : "Comment"} />
            ))}
            {annotations.map((annotation) => (
              <div key={annotation.id} className={`rounded border p-2 ${selectedId === annotation.id ? "border-[#4a8f67] bg-[#13251d]" : "border-[#26313d] bg-[#0f151d]"}`}>
                <button onClick={() => selectAnnotation(annotation.id)} className="mb-2 text-[11px] font-semibold text-[#dce6f1]">Annotation {annotation.index}</button>
                <textarea
                  value={annotation.body}
                  onChange={(event) => handleAnnotationBodyChange(annotation, event.target.value)}
                  disabled={previewMode}
                  className="min-h-16 w-full resize-none rounded border border-[#2f3a47] bg-[#0b1118] p-2 text-[11px] text-[#dce6f1] outline-none focus:border-[#5b8dff]"
                  placeholder="Spatial review note..."
                />
              </div>
            ))}
            {annotations.length === 0 ? <p className="max-w-full rounded border border-dashed border-[#2d3947] p-2 text-[11px] text-[#7d8896] [overflow-wrap:anywhere]">Click the right CAD view to add a spatial note.</p> : null}
          </div>
        </div>
        <form onSubmit={onComment} className="border-t border-[#202a36] p-2">
          <div className="flex h-[50px] min-w-0 items-end gap-2 rounded border border-[#2f3a47] bg-[#0b1118] p-2">
            <textarea
              value={commentBody}
              onChange={(event) => setCommentBody(event.target.value)}
              disabled={previewMode || !isOpen}
              placeholder="Add a comment..."
              className="min-h-8 min-w-0 flex-1 resize-none bg-transparent text-[11px] outline-none"
            />
            <button disabled={previewMode || !isOpen || !commentBody.trim()} className="grid h-7 w-7 place-items-center rounded text-[#9aa6b3] hover:bg-[#17212c] disabled:opacity-50">
              <Send size={14} />
            </button>
          </div>
        </form>
      </section>
    </aside>
  );
}

function ConnectorRail({ githubConnector, detail }: { githubConnector: GitHubConnector; detail: PullRequestDetail }) {
  return (
    <aside className="grid min-h-0 gap-1.5 lg:grid-rows-[268px_minmax(180px,1fr)_150px]">
      <section className="syncad-card overflow-hidden">
        <div className="syncad-card-header flex items-center justify-between">
          <span>GitHub connector</span>
          <span className="rounded-full bg-[#153722] px-2 py-0.5 text-[10px] text-[#6bdf91]">Connected</span>
        </div>
        <div className="space-y-3 p-3 text-[11px]">
          <a href={githubConnector.github_repo_url} target="_blank" rel="noreferrer" className="flex items-center gap-1 truncate text-[#6f9cff]">
            {githubConnector.github_repo_url.replace("https://", "")}
            <ExternalLink size={12} />
          </a>
          <Divider />
          <InfoRow label="Sync status" value="Synced 2 minutes ago" tone="green" />
          <InfoRow label="Default branch" value="main" />
          <InfoRow label="Feature branch" value={detail.pull_request.source_branch} />
          <div>
            <p className="mb-1 text-[#7f8b98]">Latest software commit</p>
            <span className="rounded bg-[#183468] px-1.5 py-0.5 font-mono text-[10px] text-[#88a9ff]">{githubConnector.latest_software_commit?.sha ?? "7f3ca21"}</span>
            <p className="mt-1 leading-5 text-[#c1cad4]">{githubConnector.latest_software_commit?.message ?? "Add current limit for new motor"}</p>
          </div>
          <a href={githubConnector.github_repo_url} target="_blank" rel="noreferrer" className="text-[#6f9cff]">View on GitHub</a>
        </div>
      </section>

      <section className="syncad-card overflow-hidden">
        <div className="syncad-card-header flex items-center justify-between">
          <span>Cross-team reviewers</span>
          <button className="text-[10px] text-[#7796c8]">Manage</button>
        </div>
        <div className="space-y-3 p-3">
          {githubConnector.cross_team_reviewers.map((reviewer, index) => (
            <div key={`${reviewer.name}-${reviewer.discipline}`} className="grid grid-cols-[28px_minmax(0,1fr)_18px] items-center gap-2">
              <Avatar label={initials(reviewer.name)} color={["bg-[#20a8b1]", "bg-[#d98521]", "bg-[#5b79da]", "bg-[#55b35d]"][index % 4]} />
              <div className="min-w-0">
                <p className="truncate text-[12px] font-semibold text-[#dce6f1]">{reviewer.name}</p>
                <p className="truncate text-[11px] text-[#87919d]">{reviewer.discipline}</p>
              </div>
              <CheckCircle2 size={15} className="text-[#39b96f]" />
            </div>
          ))}
        </div>
      </section>

      <section className="syncad-card overflow-hidden">
        <div className="syncad-card-header flex items-center justify-between">
          <span>Auto-sync settings</span>
          <button className="text-[10px] text-[#7796c8]">Edit</button>
        </div>
        <div className="space-y-3 p-3 text-[11px] text-[#aeb9c5]">
          <ToggleRow label="Sync commits" />
          <ToggleRow label="Sync PR status" />
          <ToggleRow label="Link MPR to GitHub PR" />
          <a href={githubConnector.github_repo_url} target="_blank" rel="noreferrer" className="syncad-btn mt-2 w-full">
            Open GitHub PR
            <ExternalLink size={12} />
          </a>
        </div>
      </section>
    </aside>
  );
}

function CommentItem({ author, badge, body, tag }: { author: string; badge: string; body: string; tag: string }) {
  return (
    <article className="grid min-w-0 grid-cols-[26px_minmax(0,1fr)] gap-2 overflow-hidden text-[11px]">
      <Avatar label={badge} />
      <div className="min-w-0 overflow-hidden border-b border-[#202a36] pb-3">
        <div className="mb-1 min-w-0">
          <div className="min-w-0">
            <span className="block truncate font-semibold text-[#dce6f1]">{author}</span>
            <span className="block truncate text-[10px] text-[#7f8b98]">May 14, 11:02 AM</span>
          </div>
          <span className={`mt-1 inline-block max-w-full rounded border border-[#2b3541] px-1.5 py-0.5 text-[9px] leading-3 [overflow-wrap:anywhere] ${tag === "Request changes" ? "text-[#ff7777]" : "text-[#b9c4d0]"}`}>{tag}</span>
        </div>
        <p className="max-w-full overflow-hidden leading-5 text-[#b6c0cb] [overflow-wrap:anywhere]">{body}</p>
        <button className="mt-2 text-[10px] text-[#87919d]">Reply</button>
      </div>
    </article>
  );
}

function InfoRow({ label, value, tone }: { label: string; value: string; tone?: "green" | "yellow" }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[#7f8b98]">{label}</span>
      <span className={`min-w-0 truncate text-right ${tone === "green" ? "text-[#5fd486]" : tone === "yellow" ? "text-[#e8bd55]" : "text-[#c8d2dd]"}`}>
        {tone === "green" ? <CheckCircle2 size={12} className="mr-1 inline" /> : null}
        {value}
      </span>
    </div>
  );
}

function ToggleRow({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-between">
      <span>{label}</span>
      <span className="relative h-4 w-8 rounded-full bg-[#4b79ff]">
        <span className="absolute right-0.5 top-0.5 h-3 w-3 rounded-full bg-white" />
      </span>
    </div>
  );
}

function Avatar({ label, color = "bg-[#7b5fd6]" }: { label: string; color?: string }) {
  return <span className={`grid h-6 w-6 place-items-center rounded-full ${color} text-[10px] font-bold text-white`}>{label}</span>;
}

function Divider() {
  return <div className="h-px bg-[#202a36]" />;
}

function StatusLegend({ status, label }: { status: FileStatus; label: string }) {
  return (
    <span className="flex items-center gap-1 text-[#87919d]">
      <span className={statusColor(status)}>{status}</span>
      {label}
    </span>
  );
}

function statusColor(status: FileStatus) {
  if (status === "A") return "text-[#39b96f]";
  if (status === "D") return "text-[#e45c5c]";
  return "text-[#d9a441]";
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function buildFileGroups(artifacts: Artifact[]): FileGroup[] {
  const mechanical = artifacts.filter((artifact) => artifact.type === "mechanical");
  const electrical = artifacts.filter((artifact) => artifact.type === "electrical");
  const docs = artifacts.filter((artifact) => artifact.type === "document");
  return [
    {
      label: "Assemblies",
      count: 2,
      files: [
        { name: "servo_arm.asm", status: "M" },
        { name: "wrist_module.asm", status: "M" },
      ],
    },
    {
      label: "Parts",
      count: Math.max(12, mechanical.length + 8),
      files: [
        ...mechanical.map((artifact, index) => ({ name: artifact.filename, status: index === 0 ? "A" : "M" }) as const),
        { name: "base_plate.par", status: "M" },
        { name: "motor_mount.par", status: "M" },
        { name: "cable_clip.par", status: "A" },
        { name: "wrist_bracket.par", status: "D" },
        { name: "electronics_enclosure.par", status: "A" },
      ],
    },
    {
      label: "Drawings",
      count: 3,
      files: [
        { name: "servo_arm.idw", status: "M" },
        { name: electrical[0]?.filename ?? "shield_cover.idw", status: "A" },
        { name: docs[0]?.filename ?? "wrist_bracket.idw", status: "D" },
      ],
    },
    {
      label: "Other",
      count: 1,
      files: [{ name: "bom.csv", status: "M" }],
    },
  ];
}
