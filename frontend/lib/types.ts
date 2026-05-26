export type RepositorySummary = {
  id: string;
  slug: string;
  name: string;
  owner: string;
  description: string;
  visibility: string;
  open_pull_requests: number;
  latest_commit: Commit | null;
  latest_pull_request?: PullRequest | null;
  github_connector: GitHubConnector;
};

export type GitHubConnector = {
  github_repo_url: string;
  github_project_url: string;
  sync_status: "linked" | "syncing" | "unlinked" | string;
  latest_software_commit: {
    sha: string;
    message: string;
    author: string;
    created_at: string;
    url: string;
  } | null;
  cross_team_reviewers: Array<{
    name: string;
    discipline: string;
    status: string;
  }>;
};

export type Artifact = {
  id: string;
  path: string;
  filename: string;
  type: string;
  revision_id?: string;
};

export type Branch = {
  name: string;
  head_commit_id: string | null;
};

export type Commit = {
  id: string;
  message: string;
  author_id: string;
  created_at: string;
  branch: string;
  artifacts: Artifact[];
};

export type PullRequest = {
  id: string;
  number: number;
  title: string;
  source_branch: string;
  target_branch: string;
  github_pr_url?: string;
  sync_status?: string;
  author_id: string;
  status: string;
  review_state: string;
  created_at: string;
  comments: Array<{
    id: string;
    author_id: string;
    body: string;
    created_at: string;
  }>;
  annotations: Annotation[];
};

export type RepositoryDetail = {
  repository: {
    id: string;
    slug: string;
    name: string;
    owner: string;
    description: string;
    visibility?: string;
    github_connector: GitHubConnector;
    branches: Branch[];
    commits: Commit[];
    pull_requests: PullRequest[];
  };
  users: Array<{ id: string; name: string; role: string }>;
};

export type PullRequestDetail = {
  pull_request: PullRequest;
  source_commit: Commit | null;
  target_commit: Commit | null;
  users: Array<{ id: string; name: string; role: string }>;
};

export type DiffOverlayUrls = {
  unchanged: string;
  added: string;
  removed: string;
};

export type DiffResult = {
  urls: DiffOverlayUrls;
  model_urls?: {
    old: string;
    new: string;
  };
  metrics: {
    added_volume: number;
    removed_volume: number;
    unchanged_ratio: number;
  };
  method: string;
  confidence: "high" | "approximate";
  warning: string | null;
};

export type Health = {
  ok: boolean;
  preview_mode: boolean;
  demo_reset_available?: boolean;
  frontend_origin?: string;
};

export type Annotation = {
  id: string;
  index: number;
  position: [number, number, number];
  body: string;
  created_at?: string;
};

export type ReviewStatus = {
  label: string;
  tone: "passed" | "warning" | "neutral";
};

export type TimelineEvent = {
  id: string;
  label: string;
  detail: string;
  created_at: string;
};
