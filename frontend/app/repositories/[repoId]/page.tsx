import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { RepositoryWorkspace } from "@/components/repository-workspace";
import { getHealth, getRepository, getRepositoryTree } from "@/lib/api";

export default async function RepositoryPage({ params }: { params: Promise<{ repoId: string }> }) {
  const { repoId } = await params;
  const [detail, tree, health] = await Promise.all([
    getRepository(repoId).catch(() => null),
    getRepositoryTree(repoId).catch(() => []),
    getHealth(),
  ]);
  if (!detail) notFound();

  return (
    <AppShell
      breadcrumb={[detail.repository.owner, detail.repository.name]}
      repository={{
        owner: detail.repository.owner,
        name: detail.repository.name,
        visibility: detail.repository.visibility ?? "private",
        description: detail.repository.description,
      }}
      repositoryId={detail.repository.id}
      activeTab="Code"
    >
      <RepositoryWorkspace detail={detail} tree={tree} previewMode={health.preview_mode} />
    </AppShell>
  );
}
