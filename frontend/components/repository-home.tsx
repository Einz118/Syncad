import Link from "next/link";
import type { RepositorySummary } from "@/lib/types";

export function RepositoryHome({ repositories }: { repositories: RepositorySummary[] }) {
  return (
    <main className="grid gap-6 p-4 md:grid-cols-[minmax(0,1fr)_320px] md:p-6">
      <section>
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">Repositories</p>
          <h1 className="mt-2 text-2xl font-semibold text-white">Recent hardware projects</h1>
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          {repositories.map((repo) => (
            <Link
              key={repo.id}
              href={repo.latest_pull_request ? `/mpr/${repo.id}/${repo.latest_pull_request.id}` : "#"}
              className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 transition hover:border-zinc-700 hover:bg-zinc-900"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="mono text-sm text-zinc-500">{repo.owner}</span>
                <span className="rounded-full border border-zinc-700 px-2 py-1 text-xs text-zinc-400">{repo.visibility}</span>
              </div>
              <h2 className="mt-3 text-xl font-semibold text-white">{repo.name}</h2>
              <p className="mt-2 text-sm text-zinc-400">{repo.description}</p>
              <div className="mt-5 flex flex-wrap gap-2 text-xs">
                {["SOLIDWORKS", "ALTIUM", "C++"].map((item) => (
                  <span key={item} className="mono rounded-full bg-zinc-800 px-2 py-1 text-zinc-300">
                    {item}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </section>
      <aside className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">Recent commits</p>
        <div className="mt-4 space-y-4">
          {repositories.map((repo) => (
            <article key={repo.id} className="border-l border-zinc-800 pl-4">
              <p className="mono text-sm text-zinc-100">{repo.latest_commit?.message ?? "No commits yet"}</p>
              <p className="mt-1 text-xs text-zinc-500">{repo.name}</p>
            </article>
          ))}
        </div>
      </aside>
    </main>
  );
}
