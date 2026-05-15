import { AppShell } from "@/components/app-shell";
import { RepositoryHome } from "@/components/repository-home";
import { getRepositories } from "@/lib/api";

export default async function Page() {
  const repositories = await getRepositories();
  return (
    <AppShell breadcrumb={["Syncad", "Repositories"]}>
      <RepositoryHome repositories={repositories} />
    </AppShell>
  );
}
