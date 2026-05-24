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
    <form onSubmit={submit} className="rounded-md border border-[#2a313c] bg-[#101620] p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#e6edf3]">New repository</p>
          <p className="mt-1 text-sm text-[#8b949e]">Start a hardware review workspace.</p>
        </div>
        <Plus size={18} className="text-[#8b949e]" />
      </div>
      <div className="mt-4 space-y-3">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="servo-arm-v3"
          className="w-full rounded-md border border-[#343b47] bg-[#0d1117] px-3 py-2 text-sm outline-none focus:border-[#58a6ff]"
        />
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What is this hardware project for?"
          className="min-h-20 w-full rounded-md border border-[#343b47] bg-[#0d1117] px-3 py-2 text-sm outline-none focus:border-[#58a6ff]"
        />
        <label className="flex items-center gap-2 rounded-md border border-[#343b47] bg-[#0d1117] px-3 py-2 text-sm">
          <Github size={16} className="text-[#8b949e]" />
          <input
            value={githubUrl}
            onChange={(event) => setGithubUrl(event.target.value)}
            placeholder="https://github.com/team/firmware"
            className="min-w-0 flex-1 bg-transparent outline-none"
          />
        </label>
      </div>
      {error ? <p className="mt-3 text-sm text-[#f85149]">{error}</p> : null}
      <button
        disabled={previewMode || busy || !name.trim()}
        className="mt-4 rounded-md bg-[#238636] px-3 py-2 text-sm font-semibold text-white hover:bg-[#2ea043] disabled:opacity-50"
      >
        {previewMode ? "Read-only preview" : busy ? "Creating..." : "Create repository"}
      </button>
    </form>
  );
}
