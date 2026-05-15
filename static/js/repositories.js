const grid = document.querySelector("#repositoryGrid");
const modal = document.querySelector("#repositoryModal");
const form = document.querySelector("#repositoryForm");
const nameInput = document.querySelector("#repositoryName");
const descriptionInput = document.querySelector("#repositoryDescription");
const message = document.querySelector("#repositoryMessage");

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function loadRepositories() {
  const response = await fetch("/api/repositories");
  const repositories = await response.json();
  grid.innerHTML = repositories
    .map(
      (repo) => `
      <a class="repository-card" href="/repositories/${escapeHtml(repo.slug)}">
        <span>${escapeHtml(repo.owner)}</span>
        <strong>${escapeHtml(repo.name)}</strong>
        <p>${escapeHtml(repo.description || "No description yet.")}</p>
        <div>
          <em>${repo.open_pull_requests} open PR${repo.open_pull_requests === 1 ? "" : "s"}</em>
          <em>${repo.latest_commit ? escapeHtml(repo.latest_commit.message) : "No commits yet"}</em>
        </div>
      </a>
    `
    )
    .join("");
}

async function createRepository(event) {
  event.preventDefault();
  if (!nameInput.value.trim()) {
    message.textContent = "Repository name is required.";
    return;
  }
  const response = await fetch("/api/repositories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: nameInput.value.trim(), description: descriptionInput.value.trim() }),
  });
  if (!response.ok) {
    const payload = await response.json();
    message.textContent = payload.error || "Repository creation failed.";
    return;
  }
  modal.classList.add("hidden");
  form.reset();
  await loadRepositories();
}

document.querySelector("#openRepositoryModal").addEventListener("click", () => modal.classList.remove("hidden"));
document.querySelector("#closeRepositoryModal").addEventListener("click", () => modal.classList.add("hidden"));
form.addEventListener("submit", createRepository);
loadRepositories();
