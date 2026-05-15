"use client";

import { Boxes, GitPullRequest, Home, Radar, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CommandPalette } from "@/components/command-palette";

export function AppShell({
  breadcrumb,
  children,
}: {
  breadcrumb: string[];
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200">
      <aside className="fixed inset-y-0 left-0 hidden w-16 border-r border-zinc-800 bg-zinc-950 lg:flex lg:flex-col lg:items-center lg:gap-4 lg:py-5">
        <Boxes className="mb-4 text-emerald-400" />
        <Link href="/" className="rounded-xl p-3 text-zinc-400 transition hover:bg-zinc-900 hover:text-white">
          <Home />
        </Link>
        <Link href="/" className="rounded-xl p-3 text-zinc-400 transition hover:bg-zinc-900 hover:text-white">
          <GitPullRequest />
        </Link>
        <button className="rounded-xl p-3 text-zinc-400 transition hover:bg-zinc-900 hover:text-white">
          <Radar />
        </button>
      </aside>

      <div className="lg:pl-16">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-zinc-800 bg-zinc-950/90 px-4 backdrop-blur md:px-6">
          <div className="mono flex min-w-0 items-center gap-2 text-sm text-zinc-400">
            {breadcrumb.map((part, index) => (
              <span key={`${part}-${index}`} className={index === breadcrumb.length - 1 ? "truncate text-zinc-100" : ""}>
                {index > 0 ? " / " : ""}
                {part}
              </span>
            ))}
          </div>
          <button
            onClick={() => setOpen(true)}
            className="flex h-10 items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-400 transition hover:bg-zinc-800"
          >
            <Search size={16} />
            <span className="hidden sm:inline">Search files or commits</span>
            <kbd className="mono rounded border border-zinc-700 px-1.5 py-0.5 text-xs">⌘K</kbd>
          </button>
        </header>
        <div className="border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-200 md:px-6">
          Preview build · seeded demo data · review actions are intentionally read-only.
        </div>
        {children}
      </div>
      <CommandPalette open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
