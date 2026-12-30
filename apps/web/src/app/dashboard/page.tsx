"use client";

import {
  DEFAULT_COMPOSITION,
  type Project,
  type ProjectWithScenesResponse,
} from "@codemotion/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { ApiClientError, apiRequest } from "@/lib/api";

function formatDuration(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ projects: Project[] }>("/api/projects");
      setProjects(data.projects);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not load projects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      void loadProjects();
    }
  }, [user, loadProjects]);

  const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    setError(null);

    try {
      const data = await apiRequest<{ project: Project }>("/api/projects", {
        method: "POST",
        body: { title: title.trim(), description: description.trim() },
      });
      setTitle("");
      setDescription("");
      setShowCreate(false);
      router.push(`/projects/${data.project.id}`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not create project.");
    } finally {
      setCreating(false);
    }
  };

  const handleDuplicate = async (projectId: string) => {
    setError(null);
    try {
      const data = await apiRequest<ProjectWithScenesResponse>(
        `/api/projects/${projectId}/duplicate`,
        { method: "POST" },
      );
      setProjects((prev) => [data.project, ...prev]);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not duplicate project.");
    }
  };

  const handleDelete = async (projectId: string, projectTitle: string) => {
    if (!window.confirm(`Delete "${projectTitle}" and all its scenes?`)) return;
    setError(null);
    try {
      await apiRequest<{ deletedProjectId: string }>(`/api/projects/${projectId}`, {
        method: "DELETE",
      });
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not delete project.");
    }
  };

  return (
    <ProtectedRoute>
      <WorkspaceShell>
        <div className="space-y-8">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-studio-accent">Workspace</p>
              <h1 className="mt-1 text-2xl font-bold text-white">
                Welcome back{user?.name ? `, ${user.name}` : ""}
              </h1>
              <p className="mt-1 text-sm text-zinc-400">
                Manage vertical reel projects ({DEFAULT_COMPOSITION.width}×
                {DEFAULT_COMPOSITION.height}, {DEFAULT_COMPOSITION.fps} FPS).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreate((prev) => !prev)}
              className="rounded-lg bg-studio-accent px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-amber-300"
            >
              {showCreate ? "Cancel" : "+ New Reel"}
            </button>
          </header>

          {showCreate && (
            <form
              onSubmit={(e) => void handleCreate(e)}
              className="space-y-4 rounded-xl border border-studio-border bg-studio-panel p-5"
            >
              <h2 className="text-sm font-semibold text-white">Create New Reel Project</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="title" className="mb-1 block text-xs font-medium text-zinc-300">
                    Title
                  </label>
                  <input
                    id="title"
                    type="text"
                    required
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. git merge loneliness"
                    className="w-full rounded-lg border border-studio-border bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-studio-accent"
                  />
                </div>
                <div>
                  <label htmlFor="desc" className="mb-1 block text-xs font-medium text-zinc-300">
                    Description (optional)
                  </label>
                  <input
                    id="desc"
                    type="text"
                    maxLength={1000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Short visual concept..."
                    className="w-full rounded-lg border border-studio-border bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-studio-accent"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-lg bg-studio-accent px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-60"
                >
                  {creating ? "Creating…" : "Create Project"}
                </button>
              </div>
            </form>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-500/40 bg-red-950/40 px-4 py-2.5 text-xs text-red-300"
            >
              {error}
            </p>
          )}

          <section id="projects">
            {loading ? (
              <div className="rounded-xl border border-studio-border bg-studio-panel p-10 text-center">
                <p className="font-mono text-sm text-zinc-400">Loading projects…</p>
              </div>
            ) : projects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-studio-border bg-studio-panel p-10 text-center">
                <p className="font-mono text-xs uppercase tracking-wider text-zinc-500">
                  Empty workspace
                </p>
                <h2 className="mt-2 text-lg font-semibold text-white">No reel projects yet</h2>
                <p className="mx-auto mt-1 max-w-md text-sm text-zinc-400">
                  Create your first project to organize ASCII, 2D Canvas, and Three.js scenes.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((project) => (
                  <article
                    key={project.id}
                    className="flex flex-col justify-between rounded-xl border border-studio-border bg-studio-panel p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/projects/${project.id}`}
                          className="line-clamp-1 text-base font-semibold text-white transition hover:text-studio-accent"
                        >
                          {project.title}
                        </Link>
                        <span className="shrink-0 rounded bg-zinc-900 px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-400">
                          {project.status}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-xs text-zinc-400">
                        {project.description || "No description"}
                      </p>
                      <p className="mt-3 font-mono text-xs text-zinc-500">
                        {project.aspectRatio} • {project.fps} FPS •{" "}
                        {formatDuration(project.durationMs)}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-studio-border/70 pt-3">
                      <Link
                        href={`/studio/${project.id}`}
                        className="flex-1 rounded-lg bg-studio-accent px-3 py-1.5 text-center text-xs font-semibold text-zinc-950 transition hover:bg-amber-300"
                      >
                        Studio
                      </Link>
                      <Link
                        href={`/projects/${project.id}`}
                        className="rounded-lg bg-zinc-900 px-2.5 py-1.5 text-center text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleDuplicate(project.id)}
                        className="rounded-lg border border-studio-border px-2.5 py-1.5 text-xs text-zinc-300 transition hover:border-zinc-500"
                      >
                        Copy
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(project.id, project.title)}
                        className="rounded-lg border border-studio-border px-2.5 py-1.5 text-xs text-zinc-400 transition hover:border-red-500/60 hover:text-red-300"
                      >
                        Del
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </WorkspaceShell>
    </ProtectedRoute>
  );
}
