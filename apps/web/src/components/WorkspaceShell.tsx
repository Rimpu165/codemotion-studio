"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", enabled: true },
  { href: "/dashboard#projects", label: "Projects", enabled: true },
  { href: "/assets", label: "Assets (M16)", enabled: false },
  { href: "/settings", label: "Settings", enabled: true },
];

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <div className="flex min-h-screen bg-studio-bg text-zinc-100">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-studio-border bg-studio-panel p-4 md:flex">
        <Link href="/dashboard" className="px-2 py-1 text-lg font-bold tracking-tight text-white">
          CodeMotion <span className="text-studio-accent">Studio</span>
        </Link>

        <nav className="mt-6 flex flex-1 flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive = item.href === pathname;
            if (!item.enabled) {
              return (
                <span
                  key={item.label}
                  className="cursor-not-allowed rounded-lg px-3 py-2 text-sm text-zinc-600"
                >
                  {item.label}
                </span>
              );
            }
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-zinc-900 text-studio-accent"
                    : "text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-100"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-studio-border pt-4">
          <p className="truncate px-2 text-sm font-medium text-zinc-200">{user?.name}</p>
          <p className="truncate px-2 text-xs text-zinc-500">{user?.email}</p>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="mt-3 w-full rounded-lg border border-studio-border px-3 py-1.5 text-left text-xs font-medium text-zinc-300 transition hover:border-red-500/60 hover:text-red-300"
          >
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-studio-border bg-studio-panel/60 px-6 py-3 md:hidden">
          <Link href="/dashboard" className="text-base font-bold text-white">
            CodeMotion <span className="text-studio-accent">Studio</span>
          </Link>
          <div className="flex items-center gap-3 text-xs">
            <Link href="/settings" className="text-zinc-300 hover:text-white">
              Settings
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded border border-studio-border px-2.5 py-1 text-zinc-300"
            >
              Sign out
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">{children}</main>
      </div>
    </div>
  );
}
