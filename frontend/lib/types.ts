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
};

export type Artifact = {
  id: string;
  path: string;
  filename: string;
  type: string;
  revision_id?: string;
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
};

export type RepositoryDetail = {
  repository: {
    id: string;
    slug: string;
    name: string;
    owner: string;
    description: string;
    branches: Array<{ name: string; head_commit_id: string | null }>;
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

export type Annotation = {
  id: string;
  index: number;
  position: [number, number, number];
  body: string;
};
