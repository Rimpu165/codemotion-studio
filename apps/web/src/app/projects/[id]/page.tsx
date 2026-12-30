"use client";

import {
  ENGINE_TYPES,
  type EngineType,
  type Project,
  type ProjectWithScenesResponse,
  type Scene,
} from "@codemotion/shared";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { ApiClientError, apiRequest } from "@/lib/api";

function ProjectEditorContent() {
  const params = useParams<{ id: string }>();
  const projectId = params?.id;

  const [project, setProject] = useState<Project | null>(null);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [fps, setFps] = useState(30);
  const [previewQuality, setPreviewQuality] = useState<"low" | "medium" | "high">("medium");
  const [saving, setSaving] = useState(false);

  const [newEngine, setNewEngine] = useState<EngineType>("ascii");
  const [newDurationMs, setNewDurationMs] = useState(5000);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);

  const isDirty = Boolean(
    project &&
    (title !== project.title ||
      description !== project.description ||
      fps !== project.fps ||
      previewQuality !== project.settings.previewQuality),
  );

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const loadProject = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<ProjectWithScenesResponse>(`/api/projects/${projectId}`);
      setProject(data.project);
      setScenes(data.scenes);
      setTitle(data.project.title);
      setDescription(data.project.description);
      setFps(data.project.fps);
      setPreviewQuality(data.project.settings.previewQuality);
      setSelectedSceneId(data.project.settings.lastOpenedSceneId ?? data.scenes[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not load project.");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadProject();
  }, [loadProject]);

  const handleSaveProject = async () => {
    if (!project) return;
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const data = await apiRequest<{ project: Project }>(`/api/projects/${project.id}`, {
        method: "PATCH",
        body: {
          title: title.trim(),
          description: description.trim(),
          fps,
          settings: {
            previewQuality,
            ...(selectedSceneId ? { lastOpenedSceneId: selectedSceneId } : {}),
          },
        },
      });
      setProject(data.project);
      setTitle(data.project.title);
      setDescription(data.project.description);
      setFps(data.project.fps);
      setPreviewQuality(data.project.settings.previewQuality);
      setNotice("Project saved.");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not save project.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddScene = async () => {
    if (!project) return;
    setError(null);
    try {
      const data = await apiRequest<{ scene: Scene; durationMs: number }>(
        `/api/projects/${project.id}/scenes`,
        {
          method: "POST",
          body: { engineType: newEngine, durationMs: newDurationMs },
        },
      );
      setScenes((prev) => [...prev, data.scene]);
      setProject((prev) => (prev ? { ...prev, durationMs: data.durationMs } : prev));
      setSelectedSceneId(data.scene.id);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not add scene.");
    }
  };

  const handleReorder = async (index: number, direction: -1 | 1) => {
    if (!project) return;
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= scenes.length) return;

    const next = [...scenes];
    const current = next[index];
    const swapped = next[targetIdx];
    if (!current || !swapped) return;

    next[index] = swapped;
    next[targetIdx] = current;

    try {
      const data = await apiRequest<{ scenes: Scene[] }>(
        `/api/projects/${project.id}/scenes/reorder`,
        {
          method: "POST",
          body: { orderedSceneIds: next.map((s) => s.id) },
        },
      );
      setScenes(data.scenes);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not reorder scenes.");
    }
  };

  const handleDuplicateScene = async (sceneId: string) => {
    try {
      await apiRequest<{ scene: Scene; durationMs: number }>(`/api/scenes/${sceneId}/duplicate`, {
        method: "POST",
      });
      await loadProject();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not duplicate scene.");
    }
  };

  const handleDeleteScene = async (sceneId: string) => {
    try {
      await apiRequest<{ deletedSceneId: string; durationMs: number }>(`/api/scenes/${sceneId}`, {
        method: "DELETE",
      });
      await loadProject();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not delete scene.");
    }
  };

  const selectedScene = scenes.find((s) => s.id === selectedSceneId) ?? null;

  if (loading) {
    return <p className="font-mono text-sm text-zinc-400">Loading project…</p>;
  }

  if (!project) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-red-300">{error ?? "Project not found."}</p>
        <Link href="/dashboard" className="text-xs text-studio-accent hover:underline">
          ← Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/dashboard" className="font-mono text-xs text-zinc-400 hover:text-zinc-200">
            ← Projects
          </Link>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white">{project.title}</h1>
            {isDirty && (
              <span className="rounded-full border border-amber-500/40 bg-amber-950/50 px-2.5 py-0.5 font-mono text-[11px] text-amber-300">
                Unsaved changes
              </span>
            )}
          </div>
          <p className="mt-1 font-mono text-xs text-zinc-500">
            {project.aspectRatio} • {project.resolution.width}×{project.resolution.height} •{" "}
            {(project.durationMs / 1000).toFixed(1)}s total
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/studio/${project.id}`}
            className="rounded-lg border border-studio-accent/60 bg-studio-accent/10 px-4 py-2 text-sm font-semibold text-studio-accent transition hover:bg-studio-accent/20"
          >
            Open Studio
          </Link>
          <button
            type="button"
            disabled={!isDirty || saving}
            onClick={() => void handleSaveProject()}
            className="rounded-lg bg-studio-accent px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-950/40 px-4 py-2 text-xs text-red-300"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-2 text-xs text-emerald-300"
        >
          {notice}
        </p>
      )}

      <section className="grid gap-4 rounded-xl border border-studio-border bg-studio-panel p-5 sm:grid-cols-2">
        <div>
          <label htmlFor="p-title" className="mb-1 block text-xs font-medium text-zinc-300">
            Title
          </label>
          <input
            id="p-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-studio-border bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-studio-accent"
          />
        </div>
        <div>
          <label htmlFor="p-desc" className="mb-1 block text-xs font-medium text-zinc-300">
            Description
          </label>
          <input
            id="p-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-studio-border bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-studio-accent"
          />
        </div>
        <div>
          <label htmlFor="p-fps" className="mb-1 block text-xs font-medium text-zinc-300">
            FPS
          </label>
          <input
            id="p-fps"
            type="number"
            min={1}
            max={60}
            value={fps}
            onChange={(e) => setFps(Number(e.target.value) || 30)}
            className="w-full rounded-lg border border-studio-border bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-studio-accent"
          />
        </div>
        <div>
          <label htmlFor="p-quality" className="mb-1 block text-xs font-medium text-zinc-300">
            Preview quality
          </label>
          <select
            id="p-quality"
            value={previewQuality}
            onChange={(e) => setPreviewQuality(e.target.value as "low" | "medium" | "high")}
            className="w-full rounded-lg border border-studio-border bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-studio-accent"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-studio-border bg-studio-panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
            Scenes ({scenes.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={newEngine}
              onChange={(e) => setNewEngine(e.target.value as EngineType)}
              className="rounded-lg border border-studio-border bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-white"
            >
              {ENGINE_TYPES.map((engine) => (
                <option key={engine} value={engine}>
                  {engine}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={100}
              max={120000}
              step={500}
              value={newDurationMs}
              onChange={(e) => setNewDurationMs(Number(e.target.value) || 5000)}
              className="w-24 rounded-lg border border-studio-border bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-white"
              aria-label="Scene duration in ms"
            />
            <button
              type="button"
              onClick={() => void handleAddScene()}
              className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-700"
            >
              + Add Scene
            </button>
          </div>
        </div>

        {scenes.length === 0 ? (
          <p className="rounded-lg border border-dashed border-studio-border p-6 text-center text-sm text-zinc-500">
            No scenes yet. Add an ASCII, 2D Canvas, or Three.js scene above.
          </p>
        ) : (
          <div className="space-y-2">
            {scenes.map((scene, index) => (
              <div
                key={scene.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 ${
                  selectedSceneId === scene.id
                    ? "border-studio-accent bg-zinc-900/90"
                    : "border-studio-border bg-zinc-950/70"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedSceneId(scene.id)}
                  className="flex flex-1 items-center gap-3 text-left"
                >
                  <span className="font-mono text-xs text-zinc-500">#{index + 1}</span>
                  <span className="rounded bg-zinc-800 px-2 py-0.5 font-mono text-xs text-studio-accent">
                    {scene.engineType}
                  </span>
                  <span className="font-mono text-xs text-zinc-300">
                    {(scene.durationMs / 1000).toFixed(1)}s
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">v{scene.codeVersion}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => void handleReorder(index, -1)}
                    className="rounded border border-studio-border px-2 py-1 text-xs text-zinc-300 disabled:opacity-40"
                    title="Move up"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={index === scenes.length - 1}
                    onClick={() => void handleReorder(index, 1)}
                    className="rounded border border-studio-border px-2 py-1 text-xs text-zinc-300 disabled:opacity-40"
                    title="Move down"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDuplicateScene(scene.id)}
                    className="rounded border border-studio-border px-2 py-1 text-xs text-zinc-300"
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteScene(scene.id)}
                    className="rounded border border-studio-border px-2 py-1 text-xs text-zinc-400 hover:text-red-300"
                  >
                    Del
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {selectedScene && (
          <div className="rounded-lg border border-studio-border bg-zinc-950 p-4">
            <p className="mb-2 font-mono text-xs text-zinc-400">
              Selected scene JSON snapshot (schemaVersion: {selectedScene.sceneSpec.schemaVersion},
              codeVersion: {selectedScene.codeVersion})
            </p>
            <pre className="max-h-56 overflow-auto font-mono text-xs text-zinc-300">
              {selectedScene.codeSnapshot || JSON.stringify(selectedScene.sceneSpec, null, 2)}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}

export default function ProjectPage() {
  return (
    <ProtectedRoute>
      <WorkspaceShell>
        <ProjectEditorContent />
      </WorkspaceShell>
    </ProtectedRoute>
  );
}
