"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Boxes, GitBranch, Github, GitPullRequest, Link2, UploadCloud } from "lucide-react";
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
    <main className="mx-auto grid max-w-[1440px] gap-4 p-4 md:p-6 xl:grid-cols-[250px_minmax(0,1fr)_340px]">
      <aside className="space-y-4">
        <Panel title="Branches" icon={<GitBranch size={16} />}>
          <div className="space-y-2">
            {repo.branches.map((branch) => {
              const head = branch.head_commit_id ? commitsById.get(branch.head_commit_id) : null;
              return (
                <div key={branch.name} className="rounded border border-[#242932] bg-[#0d1117] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="mono text-sm text-[#f0f6fc]">{branch.name}</span>
                    <span className={branchMechanicalReady(branch.name) ? "text-xs text-[#3fb950]" : "text-xs text-[#d29922]"}>
                      {branchMechanicalReady(branch.name) ? "CAD ready" : "No CAD"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#8b949e]">{head?.message ?? "No commits"}</p>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel title="GitHub connector" icon={<Github size={16} />}>
          <form onSubmit={handleGithub} className="space-y-3">
            <p className="text-sm text-[#8b949e]">Link the mechanical project to the firmware repository.</p>
            <input
              value={githubUrl}
              onChange={(event) => setGithubUrl(event.target.value)}
              className="w-full rounded-md border border-[#343b47] bg-[#0d1117] px-3 py-2 text-sm outline-none focus:border-[#58a6ff]"
            />
            <button disabled={previewMode || !githubUrl.trim()} className="inline-flex items-center gap-2 rounded-md border border-[#343b47] px-3 py-2 text-sm font-semibold disabled:opacity-50">
              <Link2 size={15} />
              Link project
            </button>
          </form>
          {connector?.latest_software_commit ? (
            <div className="mt-4 rounded border border-[#242932] bg-[#0d1117] p-3 text-sm">
              <p className="mono text-[#79c0ff]">{connector.latest_software_commit.sha}</p>
              <p className="mt-1 text-[#c9d1d9]">{connector.latest_software_commit.message}</p>
            </div>
          ) : null}
        </Panel>
      </aside>

      <section className="space-y-4">
        <Panel title="Files on main" icon={<Boxes size={16} />}>
          {tree.length === 0 ? (
            <p className="text-sm text-[#8b949e]">No files yet. Upload a first commit to begin.</p>
          ) : (
            <div className="overflow-hidden rounded-md border border-[#242932]">
              {tree.map((artifact) => (
                <div key={artifact.id} className="grid grid-cols-[minmax(0,1fr)_100px_90px] items-center gap-3 border-b border-[#242932] px-3 py-3 text-sm last:border-b-0">
                  <span className="truncate text-[#e6edf3]">{artifact.path}</span>
                  <span className="uppercase text-[#8b949e]">{artifact.type}</span>
                  <span className={artifact.revision_id ? "text-[#3fb950]" : "text-[#8b949e]"}>{artifact.revision_id ? "versioned" : "tracked"}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Pull requests" id="pull-requests" icon={<GitPullRequest size={16} />}>
          {repo.pull_requests.length === 0 ? (
            <p className="text-sm text-[#8b949e]">No pull requests yet.</p>
          ) : (
            <div className="grid gap-3">
              {repo.pull_requests.map((pr) => (
                <Link key={pr.id} href={`/mpr/${repo.id}/${pr.id}`} className="rounded-md border border-[#2a313c] bg-[#0d1117] p-4 hover:border-[#58a6ff]/60">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-semibold text-[#f0f6fc]">#{pr.number} {pr.title}</span>
                    <span className="rounded-full bg-[#12301f] px-2 py-1 text-xs font-semibold text-[#7ee787]">{pr.status}</span>
                  </div>
                  <p className="mt-2 text-sm text-[#8b949e]">{pr.source_branch} into {pr.target_branch}</p>
                  <p className="mt-2 flex items-center gap-2 text-sm text-[#79c0ff]"><Github size={14} /> {pr.github_pr_url ?? connector?.github_repo_url}</p>
                </Link>
              ))}
            </div>
          )}
        </Panel>
      </section>

      <aside className="space-y-4">
        {previewMode ? (
          <Panel title="Preview mode">
            <p className="text-sm text-[#8b949e]">This deployment is read-only. Run the backend with PREVIEW_MODE=false to work live.</p>
          </Panel>
        ) : null}

        <Panel title="Create branch">
          <form onSubmit={handleBranch} className="space-y-3">
            <input value={branchName} onChange={(event) => setBranchName(event.target.value)} placeholder="sensor-tab-relocation" className="field" />
            <select value={sourceBranch} onChange={(event) => setSourceBranch(event.target.value)} className="field">
              {repo.branches.map((branch) => <option key={branch.name}>{branch.name}</option>)}
            </select>
            <button disabled={previewMode || !branchName.trim()} className="primary-action">Create branch</button>
          </form>
        </Panel>

        <Panel title="Upload commit" icon={<UploadCloud size={16} />}>
          <form onSubmit={handleCommit} className="space-y-3">
            <select value={commitBranch} onChange={(event) => setCommitBranch(event.target.value)} className="field">
              {repo.branches.map((branch) => <option key={branch.name}>{branch.name}</option>)}
            </select>
            <input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Move sensor tab 3mm right" className="field" />
            <input type="file" multiple onChange={(event) => setFiles(Array.from(event.target.files ?? []))} className="block w-full text-sm text-[#8b949e]" />
            <button disabled={previewMode || !message.trim() || files.length === 0} className="primary-action">Create commit</button>
          </form>
        </Panel>

        <Panel title="Open MPR">
          <form onSubmit={handlePr} className="space-y-3">
            <input value={prTitle} onChange={(event) => setPrTitle(event.target.value)} placeholder="Review bracket clearance" className="field" />
            <select value={prSource} onChange={(event) => setPrSource(event.target.value)} className="field">
              {repo.branches.map((branch) => <option key={branch.name}>{branch.name}</option>)}
            </select>
            <select value={prTarget} onChange={(event) => setPrTarget(event.target.value)} className="field">
              {repo.branches.map((branch) => <option key={branch.name}>{branch.name}</option>)}
            </select>
            {!sourceReady || !targetReady ? <p className="text-sm text-[#d29922]">CAD review requires mechanical revisions on both selected branches.</p> : null}
            <button disabled={previewMode || !prTitle.trim() || prSource === prTarget || !sourceReady || !targetReady} className="primary-action">Open MPR</button>
          </form>
        </Panel>

        {status ? <p className="rounded-md border border-[#2a313c] bg-[#0d1117] p-3 text-sm text-[#7ee787]">{status}</p> : null}
        <Panel title="At a glance">
          <div className="grid grid-cols-3 gap-2 text-center text-sm">
            <Stat label="branches" value={repo.branches.length} />
            <Stat label="commits" value={repo.commits.length} />
            <Stat label="open MPRs" value={openPullRequests.length} />
          </div>
        </Panel>
      </aside>
    </main>
  );
}

function Panel({ title, children, id, icon }: { title: string; children: React.ReactNode; id?: string; icon?: React.ReactNode }) {
  return (
    <section id={id} className="rounded-md border border-[#2a313c] bg-[#101620]">
      <header className="flex items-center gap-2 border-b border-[#242932] px-4 py-3 text-sm font-semibold text-[#f0f6fc]">
        {icon}
        {title}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded border border-[#242932] bg-[#0d1117] p-2">
      <p className="text-lg font-semibold text-[#f0f6fc]">{value}</p>
      <p className="text-xs text-[#8b949e]">{label}</p>
    </div>
  );
}
