import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { MprView } from "@/components/mpr-view";
import { getDiff, getPullRequest, getRepository } from "@/lib/api";

function mechanicalRevision(commit: Awaited<ReturnType<typeof getPullRequest>>["source_commit"]) {
  return commit?.artifacts.find((artifact) => artifact.type === "mechanical" && artifact.revision_id)?.revision_id;
}

export default async function MprPage({ params }: { params: Promise<{ repoId: string; prId: string }> }) {
  const { repoId, prId } = await params;
  const repository = await getRepository(repoId);
  const detail = await getPullRequest(repoId, prId).catch(() => null);
  if (!detail) notFound();
  const oldRevision = mechanicalRevision(detail.target_commit);
  const newRevision = mechanicalRevision(detail.source_commit);
  if (!oldRevision || !newRevision) notFound();
  const urls = await getDiff(oldRevision, newRevision);

  return (
    <AppShell breadcrumb={[repository.repository.owner, repository.repository.name, `mpr-${detail.pull_request.number}`]}>
      <MprView detail={detail} urls={urls} />
    </AppShell>
  );
}
