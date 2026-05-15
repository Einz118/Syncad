import type { DiffOverlayUrls, PullRequestDetail, RepositoryDetail, RepositorySummary } from "@/lib/types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:5000";

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, { cache: "no-store" });
  if (!response.ok) throw new Error(`Request failed: ${path}`);
  return response.json() as Promise<T>;
}

export async function getRepositories() {
  return getJson<RepositorySummary[]>("/api/repositories");
}

export async function getRepository(id: string) {
  return getJson<RepositoryDetail>(`/api/repositories/${id}`);
}

export async function getPullRequest(repoId: string, prId: string) {
  return getJson<PullRequestDetail>(`/api/repositories/${repoId}/pull-requests/${prId}`);
}

export async function getDiff(id1: string, id2: string): Promise<DiffOverlayUrls> {
  const response = await fetch(`${API_BASE}/api/compare`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id1, id2 }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Could not load CAD diff.");
  const payload = await response.json();
  return {
    unchanged: `${API_BASE}${payload.urls.unchanged}`,
    added: `${API_BASE}${payload.urls.added}`,
    removed: `${API_BASE}${payload.urls.removed}`,
  };
}
