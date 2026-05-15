"use client";

import { useMemo, useState } from "react";

const entries = [
  "main_assembly.step",
  "flight_controller_v3.PcbDoc",
  "feat(chassis): offset M4 mounting holes by 2mm",
  "fix(pcb): reroute I2C traces away from motor driver",
  "c-feature-002",
];

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () => entries.filter((entry) => entry.toLowerCase().includes(query.toLowerCase())),
    [query],
  );
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/60 p-4" onClick={onClose}>
      <div
        className="mx-auto mt-[12vh] max-w-xl overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search files, commits, hashes..."
          className="w-full border-b border-zinc-800 bg-transparent px-4 py-4 outline-none"
        />
        <div className="max-h-72 p-2">
          {filtered.map((entry) => (
            <div key={entry} className="mono rounded-xl px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800">
              {entry}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
