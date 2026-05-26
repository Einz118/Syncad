"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Box, GitBranch, Github, GitPullRequest, Link2, UploadCloud } from "lucide-react";
import { createBranch, createCommit, createPullRequest, updateGithubLink } from "@/lib/api";
import type { Artifact, RepositoryDetail } from "@/lib/types";

export function RepositoryWorkspace({
  detail,
  tree,
  previewMode,
}: {
  detail: RepositoryDetail;
  tree: Artifact[];
  previewMode: boolean;
}) {
  const router = useRouter();
  const repo = detail.repository;
  const connector = repo.github_connector;
  const [branchName, setBranchName] = useState("");
  const [sourceBranch, setSourceBranch] = useState("main");
  const [commitBranch, setCommitBranch] = useState(repo.branches[0]?.name ?? "main");
  const [message, setMessage] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [prTitle, setPrTitle] = useState("");
  const [prSource, setPrSource] = useState(repo.branches.find((branch) => branch.name !== "main")?.name ?? "main");
  const [prTarget, setPrTarget] = useState("main");
  const [githubUrl, setGithubUrl] = useState(connector?.github_repo_url ?? "");
  const [status, setStatus] = useState("");
  const commitsById = useMemo(() => new Map(repo.commits.map((commit) => [commit.id, commit])), [repo.commits]);
  const openPullRequests = useMemo(() => repo.pull_requests.filter((pr) => pr.status === "open"), [repo.pull_requests]);

  const branchMechanicalReady = (name: string) => {
    const branch = repo.branches.find((item) => item.name === name);
    const commit = branch?.head_commit_id ? commitsById.get(branch.head_commit_id) : null;
    return Boolean(commit?.artifacts.some((artifact) => artifact.revision_id));
  };
  const sourceReady = branchMechanicalReady(prSource);
  const targetReady = branchMechanicalReady(prTarget);

  async function handleBranch(event: React.FormEvent) {
    event.preventDefault();
    if (previewMode) return;
    try {
      await createBranch(repo.id, { name: branchName, source: sourceBranch });
      setBranchName("");
      setStatus("Branch created.");
      router.refresh();
    } catch {
      setStatus("Could not create branch.");
    }
  }

  async function handleCommit(event: React.FormEvent) {
    event.preventDefault();
    if (previewMode) return;
    try {
      await createCommit(repo.id, { branch: commitBranch, message, files });
      setMessage("");
      setFiles([]);
      setStatus("Commit created.");
      router.refresh();
    } catch {
      setStatus("Could not create commit.");
    }
  }

  async function handlePr(event: React.FormEvent) {
    event.preventDefault();
    if (previewMode) return;
    try {
      const pr = await createPullRequest(repo.id, {
        title: prTitle,
        source_branch: prSource,
        target_branch: prTarget,
      });
      router.push(`/mpr/${repo.id}/${pr.id}`);
      router.refresh();
    } catch {
      setStatus("Could not open pull request.");
    }
  }

  async function handleGithub(event: React.FormEvent) {
    event.preventDefault();
    if (previewMode) return;
    try {
      await updateGithubLink(repo.id, { github_repo_url: githubUrl });
      setStatus("GitHub connector updated.");
      router.refresh();
    } catch {
      setStatus("Could not update GitHub connector.");
    }
  }

  return (
    <main className="min-h-[calc(100vh-54px)] bg-[#070b10] p-1.5">
      <div className="grid gap-1.5 xl:grid-cols-[220px_minmax(0,1fr)_300px]">
        <aside className="space-y-1.5">
          <Panel title="Branches" icon={<GitBranch size={14} />}>
            <div className="space-y-1.5">
              {repo.branches.map((branch) => {
                const head = branch.head_commit_id ? commitsById.get(branch.head_commit_id) : null;
                return (
                  <div key={branch.name} className="rounded border border-[#202a36] bg-[#0f151d] p-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="mono truncate text-[12px] text-white">{branch.name}</span>
                      <span className={branchMechanicalReady(branch.name) ? "text-[10px] text-[#39b96f]" : "text-[10px] text-[#d9a441]"}>
                        {branchMechanicalReady(branch.name) ? "CAD ready" : "No CAD"}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[11px] text-[#87919d]">{head?.message ?? "No commits"}</p>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel title="GitHub connector" icon={<Github size={14} />}>
            <form onSubmit={handleGithub} className="space-y-2">
              <p className="text-[11px] leading-5 text-[#87919d]">Link mechanical work to the firmware repository.</p>
              <input value={githubUrl} onChange={(event) => setGithubUrl(event.target.value)} className="field" />
              <button disabled={previewMode || !githubUrl.trim()} className="syncad-btn">
                <Link2 size={13} />
                Link project
              </button>
            </form>
          </Panel>
        </aside>

        <section className="space-y-1.5">
          <Panel title="Files on main" icon={<Box size={14} />}>
            {tree.length === 0 ? (
              <p className="text-[12px] text-[#87919d]">No files yet. Upload a first commit to begin.</p>
            ) : (
              <div className="overflow-hidden rounded border border-[#202a36]">
                {tree.map((artifact) => (
                  <div key={artifact.id} className="grid grid-cols-[minmax(0,1fr)_90px_76px] items-center gap-3 border-b border-[#202a36] px-3 py-2 text-[12px] last:border-b-0">
                    <span className="truncate text-[#dce6f1]">{artifact.path}</span>
                    <span className="uppercase text-[#87919d]">{artifact.type}</span>
                    <span className={artifact.revision_id ? "text-[#39b96f]" : "text-[#87919d]"}>{artifact.revision_id ? "versioned" : "tracked"}</span>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Pull requests" id="pull-requests" icon={<GitPullRequest size={14} />}>
            <div className="grid gap-1.5">
              {repo.pull_requests.map((pr) => (
                <Link key={pr.id} href={`/mpr/${repo.id}/${pr.id}`} className="rounded border border-[#202a36] bg-[#0f151d] p-3 hover:border-[#49617a]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-[13px] font-semibold text-white">#{pr.number} {pr.title}</span>
                    <span className="rounded-full bg-[#153722] px-2 py-0.5 text-[10px] font-semibold text-[#6bdf91]">{pr.status}</span>
                  </div>
                  <p className="mt-1 text-[12px] text-[#87919d]">{pr.source_branch} into {pr.target_branch}</p>
                  <p className="mt-2 flex min-w-0 items-center gap-2 text-[12px] text-[#6f9cff]"><Github size={13} /> <span className="truncate">{pr.github_pr_url ?? connector?.github_repo_url}</span></p>
                </Link>
              ))}
            </div>
          </Panel>
        </section>

        <aside className="space-y-1.5">
          {previewMode ? (
            <Panel title="Preview mode">
              <p className="text-[12px] text-[#87919d]">This deployment is read-only. Run the backend with PREVIEW_MODE=false to work live.</p>
            </Panel>
          ) : null}
          <Panel title="Create branch">
            <form onSubmit={handleBranch} className="space-y-2">
              <input value={branchName} onChange={(event) => setBranchName(event.target.value)} placeholder="sensor-tab-relocation" className="field" />
              <select value={sourceBranch} onChange={(event) => setSourceBranch(event.target.value)} className="field">
                {repo.branches.map((branch) => <option key={branch.name}>{branch.name}</option>)}
              </select>
              <button disabled={previewMode || !branchName.trim()} className="primary-action">Create branch</button>
            </form>
          </Panel>

          <Panel title="Upload commit" icon={<UploadCloud size={14} />}>
            <form onSubmit={handleCommit} className="space-y-2">
              <select value={commitBranch} onChange={(event) => setCommitBranch(event.target.value)} className="field">
                {repo.branches.map((branch) => <option key={branch.name}>{branch.name}</option>)}
              </select>
              <input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Move sensor tab 3mm right" className="field" />
              <input type="file" multiple onChange={(event) => setFiles(Array.from(event.target.files ?? []))} className="block w-full text-[12px] text-[#87919d]" />
              <button disabled={previewMode || !message.trim() || files.length === 0} className="primary-action">Create commit</button>
            </form>
          </Panel>

          <Panel title="Open MPR">
            <form onSubmit={handlePr} className="space-y-2">
              <input value={prTitle} onChange={(event) => setPrTitle(event.target.value)} placeholder="Review bracket clearance" className="field" />
              <select value={prSource} onChange={(event) => setPrSource(event.target.value)} className="field">
                {repo.branches.map((branch) => <option key={branch.name}>{branch.name}</option>)}
              </select>
              <select value={prTarget} onChange={(event) => setPrTarget(event.target.value)} className="field">
                {repo.branches.map((branch) => <option key={branch.name}>{branch.name}</option>)}
              </select>
              {!sourceReady || !targetReady ? <p className="text-[11px] text-[#d9a441]">CAD review requires mechanical revisions on both selected branches.</p> : null}
              <button disabled={previewMode || !prTitle.trim() || prSource === prTarget || !sourceReady || !targetReady} className="primary-action">Open MPR</button>
            </form>
          </Panel>

          {status ? <p className="syncad-card p-3 text-[12px] text-[#6bdf91]">{status}</p> : null}
          <Panel title="At a glance">
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <Stat label="branches" value={repo.branches.length} />
              <Stat label="commits" value={repo.commits.length} />
              <Stat label="open MPRs" value={openPullRequests.length} />
            </div>
          </Panel>
        </aside>
      </div>
    </main>
  );
}

function Panel({ title, children, id, icon }: { title: string; children: React.ReactNode; id?: string; icon?: React.ReactNode }) {
  return (
    <section id={id} className="syncad-card overflow-hidden">
      <header className="syncad-card-header flex items-center gap-2">
        {icon}
        {title}
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded border border-[#202a36] bg-[#0f151d] p-2">
      <p className="text-[17px] font-semibold text-white">{value}</p>
      <p className="text-[10px] text-[#87919d]">{label}</p>
    </div>
  );
}
