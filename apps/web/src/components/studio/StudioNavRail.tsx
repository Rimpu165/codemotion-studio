"use client";

import Link from "next/link";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dash", title: "Dashboard", enabled: true },
  { href: "/dashboard#projects", label: "Proj", title: "Projects", enabled: true },
  { href: "/assets", label: "Asset", title: "Assets (M16)", enabled: false },
  { href: "/settings", label: "Set", title: "Settings", enabled: true },
];

export function StudioNavRail() {
  return (
    <aside className="flex w-14 shrink-0 flex-col items-center border-r border-studio-border bg-studio-panel py-3">
      <Link
        href="/dashboard"
        title="CodeMotion Studio"
        className="flex h-9 w-9 items-center justify-center rounded-lg bg-studio-accent font-mono text-xs font-black text-zinc-950"
      >
        CM
      </Link>

      <nav className="mt-6 flex flex-1 flex-col items-center gap-2">
        {NAV_LINKS.map((item) =>
          item.enabled ? (
            <Link
              key={item.label}
              href={item.href}
              title={item.title}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-transparent text-[10px] font-medium text-zinc-400 transition hover:border-studio-border hover:bg-zinc-900 hover:text-zinc-100"
            >
              {item.label}
            </Link>
          ) : (
            <span
              key={item.label}
              title={item.title}
              className="flex h-10 w-10 cursor-not-allowed items-center justify-center rounded-lg text-[10px] font-medium text-zinc-700"
            >
              {item.label}
            </span>
          ),
        )}
      </nav>
    </aside>
  );
}
