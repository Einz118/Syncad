"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, GitBranch, Github, GitPullRequest, RefreshCcw } from "lucide-react";
import { useState } from "react";
import type { RepositorySummary } from "@/lib/types";
import { RepositoryCreateForm } from "@/components/repository-create-form";
import { resetDemo } from "@/lib/api";

export function RepositoryHome({ repositories, previewMode }: { repositories: RepositorySummary[]; previewMode: boolean }) {
  const featured = repositories[0];
  return (
    <main className="mx-auto grid max-w-[1440px] gap-5 p-4 md:p-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="space-y-5">
        <div className="grid gap-4 rounded-md border border-[#2a313c] bg-[#101620] p-5 lg:grid-cols-[minmax(0,1fr)_330px]">
          <div>
            <p className="mono text-xs uppercase tracking-[0.16em] text-[#7d8590]">Interactive MVP demo</p>
            <h1 className="mt-3 max-w-3xl text-3xl font-semibold leading-tight text-[#f0f6fc]">
              Compare CAD changes, review MPRs, and keep firmware linked to hardware.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#8b949e]">
              Syncad turns CAD revisions into a Git-style review flow with 3D geometry diffs, branch history,
              comments, approvals, and a GitHub connector for the programming team.
            </p>
            {featured ? (
              <Link
                href={featured.latest_pull_request ? `/mpr/${featured.id}/${featured.latest_pull_request.id}` : `/repositories/${featured.id}`}
                className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#238636] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2ea043]"
              >
                Open MPR
                <ArrowRight size={16} />
              </Link>
            ) : null}
          </div>
          <div className="grid gap-3 rounded-md border border-[#2f3743] bg-[#0b1118] p-4">
            <Metric label="CAD pull requests" value={String(repositories.reduce((count, repo) => count + repo.open_pull_requests, 0))} />
            <Metric label="Linked GitHub repos" value={String(repositories.filter((repo) => repo.github_connector?.sync_status === "linked").length)} />
            <Metric label="Demo mode" value={previewMode ? "Read only" : "Interactive"} />
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#e6edf3]">Recent hardware projects</h2>
            <DemoResetButton disabled={previewMode} />
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
          {repositories.map((repo) => (
            <Link
              key={repo.id}
              href={`/repositories/${repo.id}`}
              className="group rounded-md border border-[#2a313c] bg-[#101620] p-5 transition hover:border-[#58a6ff]/60"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="mono text-sm text-[#8b949e]">{repo.owner}</span>
                <span className="rounded-full border border-[#343b47] px-2 py-1 text-xs text-[#8b949e]">{repo.visibility}</span>
              </div>
              <h3 className="mt-3 text-xl font-semibold text-[#58a6ff] group-hover:text-[#79c0ff]">{repo.name}</h3>
              <p className="mt-2 text-sm text-[#8b949e]">{repo.description}</p>
              <div className="mt-5 grid gap-2 text-sm text-[#8b949e]">
                <span className="flex items-center gap-2"><GitBranch size={15} /> {repo.latest_commit?.message ?? "No commits yet"}</span>
                <span className="flex items-center gap-2"><GitPullRequest size={15} /> {repo.open_pull_requests} open MPR</span>
                <span className="flex min-w-0 items-center gap-2"><Github size={15} /> <span className="truncate">{repo.github_connector?.github_repo_url || "No GitHub link"}</span></span>
              </div>
              <div className="mt-5 flex flex-wrap gap-2 text-xs">
                {["CAD", "Firmware", "Electrical"].map((item) => (
                  <span key={item} className="mono rounded bg-[#12263a] px-2 py-1 text-[#79c0ff]">{item}</span>
                ))}
              </div>
            </Link>
          ))}
          </div>
        </div>
      </section>
      <aside className="space-y-4">
        <RepositoryCreateForm previewMode={previewMode} />
        <div className="rounded-md border border-[#2a313c] bg-[#101620] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8b949e]">Recent commits</p>
          <div className="mt-4 space-y-4">
            {repositories.map((repo) => (
              <article key={repo.id} className="border-l border-[#343b47] pl-4">
                <p className="mono text-sm text-[#e6edf3]">{repo.latest_commit?.message ?? "No commits yet"}</p>
                <p className="mt-1 text-xs text-[#8b949e]">{repo.name}</p>
              </article>
            ))}
          </div>
        </div>
      </aside>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-[#242932] bg-[#0d1117] p-3">
      <p className="text-xs text-[#8b949e]">{label}</p>
      <p className="mt-1 text-xl font-semibold text-[#f0f6fc]">{value}</p>
    </div>
  );
}

function DemoResetButton({ disabled }: { disabled: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function reset() {
    setBusy(true);
    try {
      await resetDemo();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={reset}
      disabled={disabled || busy}
      className="inline-flex items-center gap-2 rounded-md border border-[#343b47] px-3 py-2 text-sm font-semibold text-[#c9d1d9] hover:bg-[#151b23] disabled:opacity-50"
    >
      <RefreshCcw size={15} />
      {busy ? "Resetting" : "Reset demo"}
    </button>
  );
}
