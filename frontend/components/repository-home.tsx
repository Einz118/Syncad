"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Boxes, GitBranch, Github, GitPullRequest, RefreshCcw } from "lucide-react";
import { useState } from "react";
import type { RepositorySummary } from "@/lib/types";
import { RepositoryCreateForm } from "@/components/repository-create-form";
import { resetDemo } from "@/lib/api";

export function RepositoryHome({ repositories, previewMode }: { repositories: RepositorySummary[]; previewMode: boolean }) {
  const featured = repositories[0];
  return (
    <main className="min-h-[calc(100vh-54px)] bg-[#070b10] p-1.5">
      <div className="grid gap-1.5 xl:grid-cols-[minmax(0,1fr)_316px]">
        <section className="space-y-1.5">
          <div className="syncad-card p-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="mono text-[11px] uppercase tracking-[0.08em] text-[#87919d]">Interactive MVP demo</p>
                <h1 className="mt-2 text-[24px] font-semibold leading-tight text-white">
                  Git-style CAD review for mechatronic teams
                </h1>
                <p className="mt-2 max-w-3xl text-[13px] leading-6 text-[#8f9aa7]">
                  Compare geometry, review branch changes, keep firmware linked through GitHub, and test the full MPR workflow.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {featured ? (
                  <Link
                    href={featured.latest_pull_request ? `/mpr/${featured.id}/${featured.latest_pull_request.id}` : `/repositories/${featured.id}`}
                    className="syncad-btn syncad-btn-green"
                  >
                    Open MPR
                    <ArrowRight size={14} />
                  </Link>
                ) : null}
                <DemoResetButton disabled={previewMode} />
              </div>
            </div>
          </div>

          <div className="grid gap-1.5 md:grid-cols-3">
            <Metric label="CAD pull requests" value={String(repositories.reduce((count, repo) => count + repo.open_pull_requests, 0))} />
            <Metric label="Linked GitHub repos" value={String(repositories.filter((repo) => repo.github_connector?.sync_status === "linked").length)} />
            <Metric label="Demo mode" value={previewMode ? "Read only" : "Interactive"} />
          </div>

          <section className="syncad-card overflow-hidden">
            <div className="syncad-card-header flex items-center gap-2">
              <Boxes size={14} />
              Recent hardware projects
            </div>
            <div className="divide-y divide-[#202a36]">
              {repositories.map((repo) => (
                <Link key={repo.id} href={`/repositories/${repo.id}`} className="grid gap-3 p-4 hover:bg-[#121a23] md:grid-cols-[minmax(0,1fr)_170px_110px] md:items-center">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate text-[15px] font-semibold text-[#75a2ff]">{repo.name}</h2>
                      <span className="rounded border border-[#344151] px-1.5 py-0.5 text-[10px] text-[#b8c3ce]">{repo.visibility}</span>
                    </div>
                    <p className="mt-1 truncate text-[12px] text-[#8f9aa7]">{repo.description}</p>
                    <p className="mt-2 flex min-w-0 items-center gap-2 text-[12px] text-[#8f9aa7]">
                      <Github size={13} />
                      <span className="truncate">{repo.github_connector?.github_repo_url || "No GitHub link"}</span>
                    </p>
                  </div>
                  <span className="flex items-center gap-2 text-[12px] text-[#aeb9c5]">
                    <GitBranch size={14} />
                    {repo.latest_commit?.message ?? "No commits yet"}
                  </span>
                  <span className="flex items-center gap-2 text-[12px] text-[#aeb9c5]">
                    <GitPullRequest size={14} />
                    {repo.open_pull_requests} open MPR
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </section>

        <aside className="space-y-1.5">
          <RepositoryCreateForm previewMode={previewMode} />
          <section className="syncad-card overflow-hidden">
            <div className="syncad-card-header">Recent commits</div>
            <div className="space-y-3 p-3">
              {repositories.map((repo) => (
                <article key={repo.id} className="border-l border-[#344151] pl-3">
                  <p className="mono text-[12px] text-[#dce6f1]">{repo.latest_commit?.message ?? "No commits yet"}</p>
                  <p className="mt-1 text-[11px] text-[#87919d]">{repo.name}</p>
                </article>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="syncad-card p-3">
      <p className="text-[11px] text-[#87919d]">{label}</p>
      <p className="mt-1 text-[22px] font-semibold text-white">{value}</p>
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
    <button onClick={reset} disabled={disabled || busy} className="syncad-btn">
      <RefreshCcw size={14} />
      {busy ? "Resetting" : "Reset demo"}
    </button>
  );
}
