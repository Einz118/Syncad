import type { Annotation, Artifact, Branch, Commit, DiffResult, GitHubConnector, Health, PullRequest, PullRequestDetail, RepositoryDetail, RepositorySummary } from "@/lib/types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:5000";
const DEMO_USER_ID = "u-owner";

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, { cache: "no-store" });
  if (!response.ok) throw new Error(`Request failed: ${path}`);
  return response.json() as Promise<T>;
}

export async function getRepositories() {
  return getJson<RepositorySummary[]>("/api/repositories");
}

export async function getHealth() {
  return getJson<Health>("/api/health");
}

export async function getRepository(id: string) {
  return getJson<RepositoryDetail>(`/api/repositories/${id}`);
}

export async function getRepositoryTree(id: string, branch = "main") {
  return getJson<Artifact[]>(`/api/repositories/${id}/tree?branch=${encodeURIComponent(branch)}`);
}

export async function getPullRequest(repoId: string, prId: string) {
  return getJson<PullRequestDetail>(`/api/repositories/${repoId}/pull-requests/${prId}`);
}

export async function getDiff(id1: string, id2: string): Promise<DiffResult> {
  const response = await fetch(`${API_BASE}/api/compare`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id1, id2 }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Could not load CAD diff.");
  const payload = await response.json();
  return {
    urls: {
      unchanged: `${API_BASE}${payload.urls.unchanged}`,
      added: `${API_BASE}${payload.urls.added}`,
      removed: `${API_BASE}${payload.urls.removed}`,
    },
    model_urls: {
      old: `${API_BASE}${payload.model_urls?.old ?? `/api/revisions/${id1}/model`}`,
      new: `${API_BASE}${payload.model_urls?.new ?? `/api/revisions/${id2}/model`}`,
    },
    metrics: payload.metrics,
    method: payload.method,
    confidence: payload.confidence,
    warning: payload.warning,
  };
}

export async function updateReview(repoId: string, prId: string, state: "approved" | "changes_requested") {
  const response = await fetch(`${API_BASE}/api/repositories/${repoId}/pull-requests/${prId}/review`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-User-Id": DEMO_USER_ID },
    body: JSON.stringify({ state }),
  });
  if (!response.ok) throw new Error("Could not update review.");
  return response.json() as Promise<PullRequest>;
}

export async function createAnnotation(
  repoId: string,
  prId: string,
  position: [number, number, number],
) {
  const response = await fetch(`${API_BASE}/api/repositories/${repoId}/pull-requests/${prId}/annotations`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-User-Id": DEMO_USER_ID },
    body: JSON.stringify({ position }),
  });
  if (!response.ok) throw new Error("Could not create annotation.");
  return response.json() as Promise<Annotation>;
}

export async function updateAnnotationBody(repoId: string, prId: string, annotationId: string, body: string) {
  const response = await fetch(
    `${API_BASE}/api/repositories/${repoId}/pull-requests/${prId}/annotations/${annotationId}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "X-User-Id": DEMO_USER_ID },
      body: JSON.stringify({ body }),
    },
  );
  if (!response.ok) throw new Error("Could not update annotation.");
  return response.json() as Promise<Annotation>;
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-User-Id": DEMO_USER_ID },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Request failed: ${path}`);
  return response.json() as Promise<T>;
}

export async function createRepository(input: {
  name: string;
  owner?: string;
  description?: string;
  visibility?: string;
  github_repo_url?: string;
  github_project_url?: string;
}) {
  return postJson<RepositoryDetail["repository"]>("/api/repositories", input);
}

export async function updateGithubLink(
  repoId: string,
  input: { github_repo_url: string; github_project_url?: string },
) {
  const response = await fetch(`${API_BASE}/api/repositories/${repoId}/github-link`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", "X-User-Id": DEMO_USER_ID },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error("Could not update GitHub connector.");
  return response.json() as Promise<GitHubConnector>;
}

export async function createBranch(repoId: string, input: { name: string; source: string }) {
  return postJson<Branch>(`/api/repositories/${repoId}/branches`, input);
}

export async function createCommit(repoId: string, input: {
  branch: string;
  message: string;
  author_id?: string;
  files: File[];
}) {
  const form = new FormData();
  form.append("branch", input.branch);
  form.append("message", input.message);
  form.append("author_id", input.author_id ?? "u-member");
  input.files.forEach((file) => form.append("files", file));
  const response = await fetch(`${API_BASE}/api/repositories/${repoId}/commits`, {
    method: "POST",
    headers: { "X-User-Id": DEMO_USER_ID },
    body: form,
  });
  if (!response.ok) throw new Error("Could not create commit.");
  return response.json() as Promise<Commit>;
}

export async function createPullRequest(repoId: string, input: {
  title: string;
  source_branch: string;
  target_branch: string;
  author_id?: string;
}) {
  return postJson<PullRequest>(`/api/repositories/${repoId}/pull-requests`, input);
}

export async function createComment(repoId: string, prId: string, body: string) {
  return postJson<PullRequest["comments"][number]>(
    `/api/repositories/${repoId}/pull-requests/${prId}/comments`,
    { body },
  );
}

export async function mergePullRequest(repoId: string, prId: string) {
  return postJson<PullRequest>(`/api/repositories/${repoId}/pull-requests/${prId}/merge`, {});
}

export async function resetDemo() {
  const response = await fetch(`${API_BASE}/api/demo/reset`, {
    method: "POST",
    headers: { "X-User-Id": DEMO_USER_ID },
  });
  if (!response.ok) throw new Error("Could not reset demo.");
  return response.json() as Promise<{ ok: boolean }>;
}
