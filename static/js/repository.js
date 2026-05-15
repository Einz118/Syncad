const shell = document.querySelector(".repo-shell");
const slug = shell.dataset.slug;
const state = { repository: null, users: [], activePullRequest: null };

const repoOwner = document.querySelector("#repoOwner");
const repoName = document.querySelector("#repoName");
const repoDescription = document.querySelector("#repoDescription");
const overviewPanel = document.querySelector("#overviewPanel");
const filesPanel = document.querySelector("#filesPanel");
const commitsPanel = document.querySelector("#commitsPanel");
const pullsPanel = document.querySelector("#pullsPanel");
const reviewSummary = document.querySelector("#reviewSummary");
const teamList = document.querySelector("#teamList");
const commitModal = document.querySelector("#commitModal");
const commitForm = document.querySelector("#commitForm");
const commitBranch = document.querySelector("#commitBranch");
const commitMessage = document.querySelector("#commitMessage");
const commitFiles = document.querySelector("#commitFiles");
const commitMessageArea = document.querySelector("#commitMessageArea");
const prModal = document.querySelector("#prModal");
const prForm = document.querySelector("#prForm");
const prSourceBranch = document.querySelector("#prSourceBranch");
const prTargetBranch = document.querySelector("#prTargetBranch");
const prTitleInput = document.querySelector("#prTitleInput");
const prMessageArea = document.querySelector("#prMessageArea");
const branchModal = document.querySelector("#branchModal");
const branchForm = document.querySelector("#branchForm");
const branchName = document.querySelector("#branchName");
const branchSource = document.querySelector("#branchSource");
const branchMessageArea = document.querySelector("#branchMessageArea");

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function userName(id) {
  return state.users.find((user) => user.id === id)?.name || "Unknown";
}

function formatDate(value) {
  return new Date(value).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function latestPullRequest() {
  return [...state.repository.pull_requests].reverse()[0];
}

function renderOverview() {
  const latestCommit = [...state.repository.commits].reverse()[0];
  const openPrs = state.repository.pull_requests.filter((pr) => pr.status === "open");
  overviewPanel.innerHTML = `
    <div class="overview-grid">
      <article class="metric-card">
        <span>Branches</span>
        <strong>${state.repository.branches.length}</strong>
      </article>
      <article class="metric-card">
        <span>Commits</span>
        <strong>${state.repository.commits.length}</strong>
      </article>
      <article class="metric-card">
        <span>Open pull requests</span>
        <strong>${openPrs.length}</strong>
      </article>
    </div>
    <article class="content-card">
      <span class="eyebrow">Latest commit</span>
      <h2>${latestCommit ? escapeHtml(latestCommit.message) : "No commits yet"}</h2>
      <p>${latestCommit ? `${escapeHtml(userName(latestCommit.author_id))} · ${formatDate(latestCommit.created_at)}` : "Create the first mixed mechatronic commit to begin."}</p>
    </article>
  `;
}

function renderFiles() {
  const branch = state.repository.branches.find((item) => item.name === "shield-upgrade") || state.repository.branches[0];
  const commit = state.repository.commits.find((item) => item.id === branch.head_commit_id);
  const groups = ["mechanical", "electrical", "firmware", "document", "other"];
  filesPanel.innerHTML = groups
    .map((type) => {
      const items = commit?.artifacts.filter((artifact) => artifact.type === type) || [];
      return `
        <article class="content-card file-group">
          <h2>${type}</h2>
          ${
            items.length
              ? items.map((item) => `<div class="file-row"><span>${escapeHtml(item.path)}</span><em>${escapeHtml(item.type)}</em></div>`).join("")
              : '<p class="muted-copy">No files.</p>'
          }
        </article>
      `;
    })
    .join("");
}

function renderCommits() {
  commitsPanel.innerHTML = state.repository.commits
    .slice()
    .reverse()
    .map(
      (commit) => `
      <article class="content-card commit-card">
        <h2>${escapeHtml(commit.message)}</h2>
        <p>${escapeHtml(userName(commit.author_id))} · ${escapeHtml(commit.branch)} · ${formatDate(commit.created_at)}</p>
        <div class="artifact-chip-row">
          ${commit.artifacts.map((artifact) => `<span>${escapeHtml(artifact.type)} · ${escapeHtml(artifact.filename)}</span>`).join("")}
        </div>
      </article>
    `
    )
    .join("");
}

function mechanicalPair(pr, sourceCommit, targetCommit) {
  const source = sourceCommit?.artifacts.find((artifact) => artifact.type === "mechanical" && artifact.revision_id);
  const target = targetCommit?.artifacts.find((artifact) => artifact.type === "mechanical" && artifact.revision_id);
  return source && target ? [target.revision_id, source.revision_id] : null;
}

async function renderPullRequest(pr) {
  const response = await fetch(`/api/repositories/${state.repository.id}/pull-requests/${pr.id}`);
  const detail = await response.json();
  state.activePullRequest = detail;
  const pair = mechanicalPair(pr, detail.source_commit, detail.target_commit);
  const sourceArtifacts = detail.source_commit?.artifacts || [];
  pullsPanel.innerHTML = `
    <article class="content-card pr-card">
      <div class="pr-heading">
        <div>
          <span class="eyebrow">Pull request #${pr.number}</span>
          <h2>${escapeHtml(pr.title)}</h2>
          <p>${escapeHtml(pr.source_branch)} → ${escapeHtml(pr.target_branch)} · ${escapeHtml(pr.review_state.replace("_", " "))}</p>
        </div>
        <div class="pr-actions">
          <button class="btn btn-outline" data-review="changes_requested" type="button">Request changes</button>
          <button class="btn btn-primary" data-review="approved" type="button">Approve</button>
          <button class="btn btn-outline" data-merge type="button">Merge</button>
        </div>
      </div>
      <div class="artifact-chip-row">
        ${sourceArtifacts.map((artifact) => `<span>${escapeHtml(artifact.type)} · ${escapeHtml(artifact.filename)}</span>`).join("")}
      </div>
      ${
        pair
          ? `<div class="embedded-diff">
              <strong>Mechanical review</strong>
              <p>Visual diff available for this branch pair.</p>
              <a class="btn btn-outline" href="/demo?compare=${pair.join(",")}">Open CAD diff</a>
            </div>`
          : ""
      }
    </article>
    <article class="content-card">
      <h2>Comments</h2>
      <div class="comment-list">
        ${pr.comments.map((comment) => `<div class="comment"><strong>${escapeHtml(userName(comment.author_id))}</strong><p>${escapeHtml(comment.body)}</p></div>`).join("")}
      </div>
      <form id="commentForm" class="comment-form">
        <input id="commentBody" type="text" placeholder="Leave a PR comment" />
        <button class="btn btn-outline" type="submit">Comment</button>
      </form>
    </article>
  `;
  pullsPanel.querySelectorAll("[data-review]").forEach((button) => button.addEventListener("click", () => reviewPr(button.dataset.review)));
  pullsPanel.querySelector("[data-merge]")?.addEventListener("click", mergePr);
  pullsPanel.querySelector("#commentForm")?.addEventListener("submit", submitComment);
}

function renderPulls() {
  const prs = state.repository.pull_requests;
  if (!prs.length) {
    pullsPanel.innerHTML = '<article class="content-card"><h2>No pull requests yet</h2><p class="muted-copy">Open a branch review to compare mechatronic changes before merge.</p></article>';
    return;
  }
  renderPullRequest(latestPullRequest());
}

function renderRail() {
  const openPr = latestPullRequest();
  reviewSummary.innerHTML = openPr
    ? `<p><strong>${escapeHtml(openPr.title)}</strong></p><span>${escapeHtml(openPr.review_state.replace("_", " "))}</span>`
    : "<p>No pull requests yet.</p>";
  teamList.innerHTML = state.users.map((user) => `<div class="team-row"><strong>${escapeHtml(user.name)}</strong><span>${escapeHtml(user.role)}</span></div>`).join("");
}

function renderAll() {
  repoOwner.textContent = state.repository.owner;
  repoName.textContent = state.repository.name;
  repoDescription.textContent = state.repository.description;
  commitBranch.innerHTML = state.repository.branches.map((branch) => `<option>${escapeHtml(branch.name)}</option>`).join("");
  prSourceBranch.innerHTML = state.repository.branches
    .filter((branch) => branch.name !== "main")
    .map((branch) => `<option>${escapeHtml(branch.name)}</option>`)
    .join("");
  prTargetBranch.innerHTML = state.repository.branches.map((branch) => `<option>${escapeHtml(branch.name)}</option>`).join("");
  branchSource.innerHTML = state.repository.branches.map((branch) => `<option>${escapeHtml(branch.name)}</option>`).join("");
  renderOverview();
  renderFiles();
  renderCommits();
  renderPulls();
  renderRail();
}

async function reviewPr(stateValue) {
  const pr = latestPullRequest();
  await fetch(`/api/repositories/${state.repository.id}/pull-requests/${pr.id}/review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ state: stateValue }),
  });
  await loadRepository();
}

async function mergePr() {
  const pr = latestPullRequest();
  const response = await fetch(`/api/repositories/${state.repository.id}/pull-requests/${pr.id}/merge`, { method: "POST" });
  if (!response.ok) return;
  await loadRepository();
}

async function submitComment(event) {
  event.preventDefault();
  const body = pullsPanel.querySelector("#commentBody").value.trim();
  if (!body) return;
  const pr = latestPullRequest();
  await fetch(`/api/repositories/${state.repository.id}/pull-requests/${pr.id}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ body }),
  });
  await loadRepository();
}

async function submitCommit(event) {
  event.preventDefault();
  if (!commitMessage.value.trim() || !commitFiles.files.length) {
    commitMessageArea.textContent = "Add a commit message and at least one file.";
    return;
  }
  const formData = new FormData();
  formData.append("branch", commitBranch.value);
  formData.append("message", commitMessage.value.trim());
  [...commitFiles.files].forEach((file) => formData.append("files", file));
  const response = await fetch(`/api/repositories/${state.repository.id}/commits`, { method: "POST", body: formData });
  if (!response.ok) {
    const payload = await response.json();
    commitMessageArea.textContent = payload.error || "Commit failed.";
    return;
  }
  commitModal.classList.add("hidden");
  commitForm.reset();
  await loadRepository();
}

async function submitPullRequest(event) {
  event.preventDefault();
  if (!prSourceBranch.value) {
    prMessageArea.textContent = "Create a feature branch before opening a pull request.";
    return;
  }
  const response = await fetch(`/api/repositories/${state.repository.id}/pull-requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      source_branch: prSourceBranch.value,
      target_branch: prTargetBranch.value,
      title: prTitleInput.value.trim(),
    }),
  });
  if (!response.ok) {
    const payload = await response.json();
    prMessageArea.textContent = payload.error || "Pull request failed.";
    return;
  }
  prModal.classList.add("hidden");
  prForm.reset();
  await loadRepository();
}

async function submitBranch(event) {
  event.preventDefault();
  if (!branchName.value.trim()) {
    branchMessageArea.textContent = "Branch name is required.";
    return;
  }
  const response = await fetch(`/api/repositories/${state.repository.id}/branches`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: branchName.value.trim(), source: branchSource.value }),
  });
  if (!response.ok) {
    const payload = await response.json();
    branchMessageArea.textContent = payload.error || "Branch creation failed.";
    return;
  }
  branchModal.classList.add("hidden");
  branchForm.reset();
  await loadRepository();
}

async function loadRepository() {
  const repos = await fetch("/api/repositories").then((response) => response.json());
  const repo = repos.find((item) => item.slug === slug);
  const detail = await fetch(`/api/repositories/${repo.id}`).then((response) => response.json());
  state.repository = detail.repository;
  state.users = detail.users;
  renderAll();
}

document.querySelectorAll(".repo-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".repo-tab").forEach((item) => item.classList.toggle("active", item === tab));
    [overviewPanel, filesPanel, commitsPanel, pullsPanel].forEach((panel) => panel.classList.add("hidden"));
    document.querySelector(`#${tab.dataset.tab}Panel`).classList.remove("hidden");
  });
});
document.querySelector("#openCommitModal").addEventListener("click", () => commitModal.classList.remove("hidden"));
document.querySelector("#closeCommitModal").addEventListener("click", () => commitModal.classList.add("hidden"));
document.querySelector("#openBranchModal").addEventListener("click", () => branchModal.classList.remove("hidden"));
document.querySelector("#closeBranchModal").addEventListener("click", () => branchModal.classList.add("hidden"));
document.querySelector("#openPrModal").addEventListener("click", () => prModal.classList.remove("hidden"));
document.querySelector("#closePrModal").addEventListener("click", () => prModal.classList.add("hidden"));
commitForm.addEventListener("submit", submitCommit);
prForm.addEventListener("submit", submitPullRequest);
branchForm.addEventListener("submit", submitBranch);
loadRepository();
