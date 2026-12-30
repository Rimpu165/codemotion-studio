"use client";

import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";

export function HeaderAuthActions() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <span className="font-mono text-xs text-zinc-500">…</span>;
  }

  if (user) {
    return (
      <Link
        href="/dashboard"
        className="rounded-lg bg-studio-accent px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-300"
      >
        Open Dashboard
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href="/login"
        className="rounded-lg border border-studio-border px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-500"
      >
        Sign in
      </Link>
      <Link
        href="/signup"
        className="rounded-lg bg-studio-accent px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-300"
      >
        Get started
      </Link>
    </div>
  );
}
