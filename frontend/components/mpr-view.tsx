"use client";

import { Box, CheckCircle2, Grid3X3, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import type { DiffOverlayUrls, PullRequestDetail } from "@/lib/types";
import { useMprStore } from "@/store/use-mpr-store";
import { Viewer3D } from "@/components/viewer-3d";

export function MprView({
  detail,
  urls,
}: {
  detail: PullRequestDetail;
  urls: DiffOverlayUrls;
}) {
  const [tab, setTab] = useState<"conversation" | "files" | "checks">("conversation");
  const annotations = useMprStore((state) => state.annotations);
  const selectedId = useMprStore((state) => state.selectedId);
  const selectAnnotation = useMprStore((state) => state.selectAnnotation);
  const updateAnnotation = useMprStore((state) => state.updateAnnotation);
  const opacity = useMprStore((state) => state.unchangedOpacity);
  const setOpacity = useMprStore((state) => state.setUnchangedOpacity);
  const changedFiles = detail.source_commit?.artifacts ?? [];

  return (
    <main className="grid min-h-[calc(100vh-4rem)] xl:grid-cols-[minmax(0,1fr)_380px]">
      <section className="border-r border-zinc-800">
        <header className="border-b border-zinc-800 p-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">Open</span>
            <span className="mono text-xs text-zinc-500">PR #{detail.pull_request.number}</span>
          </div>
          <h1 className="mt-3 text-2xl font-semibold text-white">{detail.pull_request.title}</h1>
          <p className="mono mt-2 text-sm text-zinc-500">
            {detail.pull_request.source_branch} → {detail.pull_request.target_branch}
          </p>
        </header>
        <div className="relative h-[calc(100vh-12rem)] min-h-[520px] viewer-grid">
          <Viewer3D urls={urls} />
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            {[
              { label: "Wireframe", icon: Grid3X3 },
              { label: "Top", icon: Box },
              { label: "Front", icon: Box },
              { label: "Side", icon: Box },
            ].map(({ label, icon: Icon }) => (
              <button
                key={label}
                disabled
                className="flex h-10 items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950/85 px-3 text-sm text-zinc-300 backdrop-blur transition hover:bg-zinc-800"
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </div>
          <label className="absolute bottom-4 left-4 right-4 rounded-2xl border border-zinc-700 bg-zinc-950/85 p-4 backdrop-blur">
            <div className="mb-3 flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-zinc-300">
                <SlidersHorizontal size={16} />
                Unchanged opacity
              </span>
              <span className="mono text-zinc-500">{Math.round(opacity * 100)}%</span>
            </div>
            <input
              value={opacity}
              onChange={(event) => setOpacity(Number(event.target.value))}
              type="range"
              min="0"
              max="1"
              step="0.05"
              className="w-full accent-emerald-500"
            />
          </label>
        </div>
      </section>

      <aside className="flex min-h-0 flex-col bg-zinc-950">
        <div className="grid grid-cols-3 border-b border-zinc-800 text-sm">
          {(["conversation", "files", "checks"] as const).map((item) => (
            <button
              key={item}
              onClick={() => setTab(item)}
              className={`px-3 py-4 capitalize transition ${
                tab === item ? "border-b-2 border-emerald-400 text-white" : "text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200"
              }`}
            >
              {item === "files" ? `Files (${changedFiles.length})` : item}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {tab === "conversation" && (
            <div className="space-y-4">
              {detail.pull_request.comments.map((comment) => (
                <article key={comment.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
                  <p className="text-sm font-semibold text-white">{comment.author_id}</p>
                  <p className="mt-2 text-sm text-zinc-300">{comment.body}</p>
                </article>
              ))}
              {annotations.map((annotation) => (
                <button
                  key={annotation.id}
                  onClick={() => selectAnnotation(annotation.id)}
                  className={`block w-full rounded-2xl border p-4 text-left transition ${
                    selectedId === annotation.id ? "border-emerald-400 bg-emerald-500/10" : "border-zinc-800 bg-zinc-900/70 hover:bg-zinc-900"
                  }`}
                >
                  <p className="mono text-xs text-zinc-500">
                    Annotation {annotation.index} · ({annotation.position.map((value) => value.toFixed(2)).join(", ")})
                  </p>
                  <textarea
                    value={annotation.body}
                    onChange={(event) => updateAnnotation(annotation.id, event.target.value)}
                    onClick={(event) => event.stopPropagation()}
                    placeholder="Leave a spatial review note..."
                    className="mt-3 min-h-20 w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-sm outline-none placeholder:text-zinc-600"
                  />
                </button>
              ))}
            </div>
          )}
          {tab === "files" && (
            <div className="space-y-3">
              {changedFiles.map((artifact) => (
                <div key={artifact.id} className="mono rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 text-sm">
                  <p>{artifact.path}</p>
                  <p className="mt-1 text-xs uppercase text-zinc-500">{artifact.type}</p>
                </div>
              ))}
            </div>
          )}
          {tab === "checks" && (
            <div className="space-y-3">
              <p className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-sm text-amber-100">
                Preview checks shown for product direction only; automation is not persisted yet.
              </p>
              {["Boolean CAD diff generated", "Artifact bundle synchronized", "No unresolved review checks"].map((check) => (
                <div key={check} className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 text-sm">
                  <CheckCircle2 size={16} className="text-emerald-400" />
                  {check}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="border-t border-zinc-800 p-4">
          <p className="mb-3 text-xs text-zinc-500">Preview only: decisions are shown, not persisted.</p>
          <div className="grid grid-cols-2 gap-3">
            <button disabled className="h-11 rounded-xl border border-zinc-700 text-sm font-semibold text-zinc-500">
              Request changes
            </button>
            <button disabled className="h-11 rounded-xl bg-emerald-500/70 text-sm font-semibold text-zinc-950">
              Approve
            </button>
          </div>
        </div>
      </aside>
    </main>
  );
}
