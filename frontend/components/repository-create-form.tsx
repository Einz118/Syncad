"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Github, Plus } from "lucide-react";
import { createRepository } from "@/lib/api";

export function RepositoryCreateForm({ previewMode }: { previewMode: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (previewMode) return;
    setBusy(true);
    setError("");
    try {
      const repo = await createRepository({ name, description, github_repo_url: githubUrl });
      router.push(`/repositories/${repo.id}`);
      router.refresh();
    } catch {
      setError("Could not create repository.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="syncad-card p-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[13px] font-semibold text-[#e6edf3]">New repository</p>
          <p className="mt-1 text-[11px] text-[#8b949e]">Start a hardware review workspace.</p>
        </div>
        <Plus size={16} className="text-[#8b949e]" />
      </div>
      <div className="mt-3 space-y-2">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="servo-arm-v3"
          className="field"
        />
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What is this hardware project for?"
          className="field min-h-20"
        />
        <label className="field flex items-center gap-2">
          <Github size={14} className="text-[#8b949e]" />
          <input
            value={githubUrl}
            onChange={(event) => setGithubUrl(event.target.value)}
            placeholder="https://github.com/team/firmware"
            className="min-w-0 flex-1 bg-transparent outline-none"
          />
        </label>
      </div>
      {error ? <p className="mt-3 text-[12px] text-[#f85149]">{error}</p> : null}
      <button
        disabled={previewMode || busy || !name.trim()}
        className="primary-action mt-3"
      >
        {previewMode ? "Read-only preview" : busy ? "Creating..." : "Create repository"}
      </button>
    </form>
  );
}
