import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { MprView } from "@/components/mpr-view";
import { MissingDiffState } from "@/components/missing-diff-state";
import { getDiff, getHealth, getPullRequest, getRepository } from "@/lib/api";

function mechanicalRevision(commit: Awaited<ReturnType<typeof getPullRequest>>["source_commit"]) {
  return commit?.artifacts.find((artifact) => artifact.type === "mechanical" && artifact.revision_id)?.revision_id;
}

export default async function MprPage({ params }: { params: Promise<{ repoId: string; prId: string }> }) {
  const { repoId, prId } = await params;
  const [repository, detail, health] = await Promise.all([
    getRepository(repoId),
    getPullRequest(repoId, prId).catch(() => null),
    getHealth(),
  ]);
  if (!detail) notFound();
  const oldRevision = mechanicalRevision(detail.target_commit);
  const newRevision = mechanicalRevision(detail.source_commit);
  const diff = oldRevision && newRevision ? await getDiff(oldRevision, newRevision) : null;

  return (
    <AppShell
      breadcrumb={[repository.repository.owner, repository.repository.name, `mpr-${detail.pull_request.number}`]}
      repository={{
        owner: repository.repository.owner,
        name: repository.repository.name,
        visibility: repository.repository.visibility ?? "private",
        description: repository.repository.description,
      }}
      repositoryId={repository.repository.id}
      activeTab="CAD diff"
    >
      {diff ? (
        <MprView
          repoId={repoId}
          detail={detail}
          diff={diff}
          previewMode={health.preview_mode}
          githubConnector={repository.repository.github_connector}
        />
      ) : (
        <MissingDiffState />
      )}
    </AppShell>
  );
}
