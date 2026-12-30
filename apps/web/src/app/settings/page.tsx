"use client";

import type { User } from "@codemotion/shared";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { ApiClientError, apiRequest } from "@/lib/api";

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [status, setStatus] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.name) {
      setName(user.name);
    }
  }, [user?.name]);

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);
    setSaving(true);

    try {
      const data = await apiRequest<{ user: User }>("/api/auth/me", {
        method: "PATCH",
        body: { name },
      });
      setUser(data.user);
      setStatus({ kind: "success", message: "Profile updated." });
    } catch (err) {
      setStatus({
        kind: "error",
        message: err instanceof ApiClientError ? err.message : "Could not update profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProtectedRoute>
      <WorkspaceShell>
        <div className="max-w-lg space-y-6">
          <header>
            <p className="font-mono text-xs text-studio-accent">Account</p>
            <h1 className="mt-1 text-2xl font-bold text-white">Settings</h1>
            <p className="mt-1 text-sm text-zinc-400">Manage your CodeMotion Studio profile.</p>
          </header>

          <form
            onSubmit={(e) => void handleSave(e)}
            className="space-y-4 rounded-xl border border-studio-border bg-studio-panel p-6"
          >
            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-zinc-400">
                Email
              </label>
              <input
                id="email"
                type="email"
                disabled
                value={user?.email ?? ""}
                className="w-full cursor-not-allowed rounded-lg border border-studio-border bg-zinc-900/60 px-3 py-2 text-sm text-zinc-400"
              />
            </div>

            <div>
              <label htmlFor="name" className="mb-1.5 block text-xs font-medium text-zinc-300">
                Display name
              </label>
              <input
                id="name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-studio-border bg-zinc-950 px-3 py-2 text-sm text-white outline-none transition focus:border-studio-accent"
              />
            </div>

            {status && (
              <p
                role="status"
                className={`rounded-lg border px-3 py-2 text-xs ${
                  status.kind === "success"
                    ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-300"
                    : "border-red-500/40 bg-red-950/40 text-red-300"
                }`}
              >
                {status.message}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-studio-accent px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </form>
        </div>
      </WorkspaceShell>
    </ProtectedRoute>
  );
}
