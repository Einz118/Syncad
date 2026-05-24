import { AppShell } from "@/components/app-shell";
import { RepositoryHome } from "@/components/repository-home";
import { getHealth, getRepositories } from "@/lib/api";

export default async function Page() {
  const [repositories, health] = await Promise.all([getRepositories(), getHealth()]);
  return (
    <AppShell breadcrumb={["Syncad", "Repositories"]}>
      <RepositoryHome repositories={repositories} previewMode={health.preview_mode} />
    </AppShell>
  );
}
