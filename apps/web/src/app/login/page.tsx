"use client";

import type { AuthSessionResponse } from "@codemotion/shared";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ApiClientError, apiRequest } from "@/lib/api";

function safeNextPath(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/dashboard";
  }
  return value;
}

function LoginForm() {
  const { setUser } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const data = await apiRequest<AuthSessionResponse>("/api/auth/login", {
        method: "POST",
        body: { email, password },
      });
      setUser(data.user);
      router.replace(safeNextPath(searchParams.get("next")));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not sign in. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-2xl border border-studio-border bg-studio-panel p-8">
      <div className="mb-6 space-y-1">
        <Link href="/" className="font-mono text-xs text-studio-accent">
          ← CodeMotion Studio
        </Link>
        <h1 className="pt-2 text-2xl font-bold text-white">Sign in</h1>
        <p className="text-sm text-zinc-400">Access your creative coding workspace.</p>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-zinc-300">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-studio-border bg-zinc-950 px-3 py-2 text-sm text-white outline-none transition focus:border-studio-accent"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-zinc-300">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-lg border border-studio-border bg-zinc-950 px-3 py-2 text-sm text-white outline-none transition focus:border-studio-accent"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs text-red-300"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-studio-accent px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-zinc-400">
        New here?{" "}
        <Link href="/signup" className="font-medium text-studio-accent hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-studio-bg px-4 py-12">
      <Suspense fallback={<p className="font-mono text-sm text-zinc-400">Loading…</p>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
