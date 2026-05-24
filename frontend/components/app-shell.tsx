"use client";

import { Boxes, GitBranch, GitPullRequest, Home, Layers3, Search, Settings2 } from "lucide-react";
import Link from "next/link";

export function AppShell({
  breadcrumb,
  repository,
  repositoryId,
  activeTab = "CAD diff",
  children,
}: {
  breadcrumb: string[];
  repository?: { owner: string; name: string; visibility?: string; description?: string };
  repositoryId?: string;
  activeTab?: string;
  children: React.ReactNode;
}) {
  const tabs = [
    { label: "Code", href: repositoryId ? `/repositories/${repositoryId}` : undefined },
    { label: "Pull requests", href: repositoryId ? `/repositories/${repositoryId}#pull-requests` : undefined },
    { label: "CAD diff", href: undefined },
  ];

  return (
    <div className="min-h-screen bg-[#07090d] text-[#e6edf3]">
      <header className="sticky top-0 z-40 border-b border-[#242932] bg-[#05070a]/95 text-white backdrop-blur">
        <div className="flex h-14 items-center gap-3 px-4">
          <Link href="/" className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-[#f0f6fc] text-[#010409]">
            <Boxes size={18} />
          </Link>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight">Syncad</p>
            <p className="hidden text-xs text-[#8b949e] sm:block">CAD pull requests for mechatronic teams</p>
          </div>
          <div className="ml-auto hidden h-9 min-w-[320px] items-center gap-2 rounded-md border border-[#2f3743] bg-[#0d1117] px-3 text-sm text-[#8b949e] md:flex">
            <Search size={15} />
            Search files, commits, MPRs
            <span className="ml-auto rounded border border-[#30363d] px-1.5 py-0.5 text-[11px]">Ctrl K</span>
          </div>
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#1f883d] text-xs font-bold">LT</span>
        </div>
      </header>

      <div className="grid min-h-[calc(100vh-56px)] lg:grid-cols-[72px_minmax(0,1fr)]">
        <aside className="hidden border-r border-[#242932] bg-[#090c12] px-3 py-4 lg:block">
          <nav className="space-y-2">
            <RailLink href="/" icon={<Home size={18} />} active={!repositoryId} label="Home" />
            <RailLink href={repositoryId ? `/repositories/${repositoryId}` : "/"} icon={<GitBranch size={18} />} active={activeTab === "Code"} label="Repo" />
            <RailLink href={repositoryId ? `/repositories/${repositoryId}#pull-requests` : "/"} icon={<GitPullRequest size={18} />} active={activeTab === "Pull requests"} label="MPRs" />
            <RailLink href="#" icon={<Layers3 size={18} />} active={activeTab === "CAD diff"} label="Diff" />
            <RailLink href="#" icon={<Settings2 size={18} />} active={false} label="Settings" />
          </nav>
        </aside>

        <div className="min-w-0">
          <div className="border-b border-[#242932] bg-[#0b0f16] px-4 md:px-6">
            {repository ? (
              <>
                <section className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm text-[#8b949e]">
                      <GitBranch size={16} />
                      <span>{repository.owner}</span>
                      <span>/</span>
                      <strong className="truncate text-xl font-semibold text-[#e6edf3]">{repository.name}</strong>
                      {repository.visibility ? (
                        <span className="rounded-full border border-[#343b47] px-2 py-0.5 text-xs">{repository.visibility}</span>
                      ) : null}
                    </div>
                    {repository.description ? <p className="mt-1 max-w-3xl text-sm text-[#8b949e]">{repository.description}</p> : null}
                  </div>
                </section>
                <nav className="flex gap-1 overflow-x-auto text-sm">
                  {tabs.map((tab) => {
                    const className = `whitespace-nowrap border-b-2 px-3 py-3 ${
                      tab.label === activeTab ? "border-[#f78166] font-semibold text-[#e6edf3]" : "border-transparent text-[#8b949e] hover:text-[#e6edf3]"
                    }`;
                    return tab.href ? (
                      <Link key={tab.label} href={tab.href} className={className}>
                        {tab.label}
                      </Link>
                    ) : (
                      <span key={tab.label} className={className}>
                        {tab.label}
                      </span>
                    );
                  })}
                </nav>
              </>
            ) : (
              <div className="mono py-4 text-sm text-[#8b949e]">{breadcrumb.join(" / ")}</div>
            )}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

function RailLink({
  href,
  icon,
  active,
  label,
}: {
  href: string;
  icon: React.ReactNode;
  active: boolean;
  label: string;
}) {
  return (
    <Link
      href={href}
      title={label}
      className={`grid h-11 w-11 place-items-center rounded-md border ${
        active ? "border-[#3fb950]/50 bg-[#12301f] text-[#7ee787]" : "border-transparent text-[#8b949e] hover:bg-[#151b23] hover:text-[#e6edf3]"
      }`}
    >
      {icon}
    </Link>
  );
}
