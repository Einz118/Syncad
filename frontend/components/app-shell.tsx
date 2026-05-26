"use client";

import {
  Activity,
  Box,
  Boxes,
  ChevronDown,
  CircleDot,
  GitBranch,
  GitCommit,
  GitPullRequest,
  Home,
  Layers3,
  Library,
  Package,
  Search,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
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
  const repoName = repository?.name ?? breadcrumb[breadcrumb.length - 1] ?? "servo-arm-v2";
  const repoHref = repositoryId ? `/repositories/${repositoryId}` : "/";
  const pullHref = repositoryId ? `${repoHref}#pull-requests` : "/";
  const nav = [
    { label: "Overview", href: repoHref, icon: Home },
    { label: "Commits", href: repoHref, icon: GitCommit },
    { label: "Branches", href: repoHref, icon: GitBranch },
    { label: "Pull requests", href: pullHref, icon: GitPullRequest, count: 2 },
    { label: "CAD Library", href: repoHref, icon: Library },
    { label: "Releases", href: repoHref, icon: ShieldCheck },
    { label: "Reviews", href: repositoryId ? `/mpr/${repositoryId}/pr-shield-upgrade` : "/", icon: CircleDot },
    { label: "Activity", href: repoHref, icon: Activity },
  ];
  const projectNav = [
    { label: "CAD Files", href: repoHref, icon: Box },
    { label: "Assemblies", href: repoHref, icon: Boxes },
    { label: "Drawings", href: repoHref, icon: Layers3 },
    { label: "Materials", href: repoHref, icon: Package },
  ];

  return (
    <div className="syncad-shell lg:grid lg:grid-cols-[164px_minmax(0,1fr)]">
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-[164px] border-r border-[#202a36] bg-[#080e15] lg:flex lg:flex-col">
        <div className="flex h-[54px] items-center gap-2 px-4">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-[#6d5dfc] text-white shadow-[0_0_20px_rgba(109,93,252,.34)]">
            <Boxes size={17} />
          </span>
          <span className="text-[15px] font-semibold text-white">Syncad</span>
        </div>

        <div className="px-3">
          <Link href={repoHref} className="flex h-8 items-center justify-between rounded-md border border-[#26313d] bg-[#101821] px-3 text-[12px] text-[#d9e2ec]">
            <span className="flex min-w-0 items-center gap-2">
              <GitBranch size={13} className="text-[#8f9aa7]" />
              <span className="truncate">{repoName}</span>
            </span>
            <ChevronDown size={13} className="text-[#8f9aa7]" />
          </Link>
          <div className="mt-2 flex h-8 items-center gap-2 rounded-md border border-[#202a36] bg-[#0d141d] px-3 text-[12px] text-[#7f8b98]">
            <Search size={13} />
            <span className="min-w-0 flex-1">Search</span>
            <span className="text-[11px]">⌘K</span>
          </div>
        </div>

        <nav className="syncad-scrollbar mt-3 flex-1 overflow-y-auto px-3 pb-4">
          <NavGroup>
            {nav.map((item) => (
              <SidebarLink
                key={item.label}
                href={item.href}
                icon={<item.icon size={14} />}
                active={item.label === activeTab || (activeTab === "CAD diff" && item.label === "Pull requests")}
                count={item.count}
              >
                {item.label}
              </SidebarLink>
            ))}
          </NavGroup>
          <NavGroup label="Project">
            {projectNav.map((item) => (
              <SidebarLink key={item.label} href={item.href} icon={<item.icon size={14} />}>
                {item.label}
              </SidebarLink>
            ))}
          </NavGroup>
          <NavGroup label="Settings">
            <SidebarLink href={repoHref} icon={<Settings size={14} />}>Integrations</SidebarLink>
            <SidebarLink href={repoHref} icon={<Users size={14} />}>Members</SidebarLink>
            <SidebarLink href={repoHref} icon={<Settings size={14} />}>Repository settings</SidebarLink>
          </NavGroup>
        </nav>

        <div className="border-t border-[#202a36] p-3">
          <div className="flex items-center gap-2 rounded-md px-1 py-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#313946] text-xs font-semibold text-[#dbe5ee]">AK</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] font-semibold">Alex Kim</span>
              <span className="block truncate text-[11px] text-[#7f8b98]">Mech Lead</span>
            </span>
            <ChevronDown size={13} className="text-[#7f8b98]" />
          </div>
        </div>
      </aside>

      <div className="min-w-0 lg:col-start-2">
        <div className="sticky top-0 z-30 border-b border-[#202a36] bg-[#080d13]/95 backdrop-blur">
          <div className="flex h-[54px] items-center gap-3 px-4">
            <div className="min-w-0 flex-1">
              {repository ? (
                <div className="flex min-w-0 items-center gap-2">
                  <h1 className="truncate text-[15px] font-semibold text-white">{repository.name}</h1>
                  <span className="rounded border border-[#3b4654] bg-[#111923] px-1.5 py-0.5 text-[10px] font-semibold text-[#b9c4d0]">
                    {repository.visibility ?? "Private"}
                  </span>
                </div>
              ) : (
                <div className="mono truncate text-[12px] text-[#87919d]">{breadcrumb.join(" / ")}</div>
              )}
            </div>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

function NavGroup({ label, children }: { label?: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-[#202a36] py-3 last:border-b-0">
      {label ? <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#687382]">{label}</p> : null}
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function SidebarLink({
  href,
  icon,
  active = false,
  count,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  active?: boolean;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`flex h-7 items-center gap-2 rounded-md px-2 text-[12px] ${
        active ? "bg-[#202a36] text-white" : "text-[#a5afbb] hover:bg-[#121a23] hover:text-white"
      }`}
    >
      <span className="text-[#9ba6b3]">{icon}</span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {count ? <span className="rounded bg-[#374150] px-1.5 py-0.5 text-[10px] text-[#cbd5df]">{count}</span> : null}
    </Link>
  );
}
