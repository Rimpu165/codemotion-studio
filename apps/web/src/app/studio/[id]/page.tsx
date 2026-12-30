"use client";

import { validateSceneSpec, type SceneValidationIssue } from "@codemotion/scene-schema";
import type {
  Asset,
  EngineType,
  Project,
  ProjectWithScenesResponse,
  Scene,
  ScenePlanResponse,
  SceneSpecBase,
} from "@codemotion/shared";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AudioStudioPanel } from "@/components/studio/AudioStudioPanel";
import { CodeEditorPanel } from "@/components/studio/CodeEditorPanel";
import { PreviewViewport } from "@/components/studio/PreviewViewport";
import { PromptScenePanel } from "@/components/studio/PromptScenePanel";
import { StudioNavRail } from "@/components/studio/StudioNavRail";
import { TimelineShell } from "@/components/studio/TimelineShell";
import { ApiClientError, apiRequest } from "@/lib/api";
import { recordCanvasVideo, triggerBlobDownload } from "@/lib/canvasExport";

function findSceneAtTime(scenes: Scene[], timeMs: number): { scene: Scene | null; offsetMs: number } {
  let cursor = 0;
  for (const scene of scenes) {
    const end = cursor + scene.durationMs;
    if (timeMs >= cursor && timeMs < end) {
      return { scene, offsetMs: cursor };
    }
    cursor = end;
  }
  const last = scenes[scenes.length - 1] ?? null;
  const lastOffset = last ? Math.max(0, cursor - last.durationMs) : 0;
  return { scene: last, offsetMs: lastOffset };
}

function StudioWorkspaceContent() {
  const params = useParams<{ id: string }>();
  const projectId = params?.id;

  const [project, setProject] = useState<Project | null>(null);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [prompt, setPrompt] = useState("");
  const [mood, setMood] = useState("developer");
  const [newEngine, setNewEngine] = useState<EngineType>("ascii");
  const [newDurationMs, setNewDurationMs] = useState(5000);
  const [addingScene, setAddingScene] = useState(false);
  const [generatingPlan, setGeneratingPlan] = useState(false);

  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);
  const [codeDraft, setCodeDraft] = useState("");
  const [readOnly, setReadOnly] = useState(true);
  const [savingCode, setSavingCode] = useState(false);
  const [codeHistory, setCodeHistory] = useState<string[]>([]);
  const [syntaxError, setSyntaxError] = useState<string | null>(null);
  const [validationIssues, setValidationIssues] = useState<SceneValidationIssue[]>([]);
  const [liveSpecOverride, setLiveSpecOverride] = useState<
    (SceneSpecBase & Record<string, unknown>) | null
  >(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeMs, setCurrentTimeMs] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  const totalDurationMs = useMemo(
    () => scenes.reduce((sum, scene) => sum + scene.durationMs, 0),
    [scenes],
  );

  const selectedScene = useMemo(
    () => scenes.find((scene) => scene.id === selectedSceneId) ?? null,
    [scenes, selectedSceneId],
  );

  const savedCode = useMemo(() => {
    if (!selectedScene) return "";
    return selectedScene.codeSnapshot || JSON.stringify(selectedScene.sceneSpec, null, 2);
  }, [selectedScene]);

  const isCodeDirty = Boolean(selectedScene && codeDraft !== savedCode);

  useEffect(() => {
    if (!isCodeDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isCodeDirty]);

  const loadWorkspace = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<ProjectWithScenesResponse>(`/api/projects/${projectId}`);
      setProject(data.project);
      setScenes(data.scenes);

      const initialSceneId = data.project.settings.lastOpenedSceneId ?? data.scenes[0]?.id ?? null;
      setSelectedSceneId(initialSceneId);
      const initialScene = data.scenes.find((s) => s.id === initialSceneId) ?? null;
      setCodeDraft(
        initialScene
          ? initialScene.codeSnapshot || JSON.stringify(initialScene.sceneSpec, null, 2)
          : "",
      );
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not load Studio project.");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  // Deterministic playback ticker bounded by total project duration.
  useEffect(() => {
    if (!isPlaying || totalDurationMs <= 0) {
      lastFrameRef.current = null;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = now - lastFrameRef.current;
      lastFrameRef.current = now;

      setCurrentTimeMs((prev) => {
        const next = prev + delta;
        if (next >= totalDurationMs) {
          setIsPlaying(false);
          return totalDurationMs;
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isPlaying, totalDurationMs]);

  // Live debounced JSON + SceneSpec allowlist validation driving instant preview sync (M11).
  useEffect(() => {
    if (!selectedScene) {
      setSyntaxError(null);
      setValidationIssues([]);
      setLiveSpecOverride(null);
      return;
    }

    const timer = setTimeout(() => {
      try {
        const parsed: unknown = JSON.parse(codeDraft);
        const result = validateSceneSpec(parsed);
        if (result.ok) {
          setSyntaxError(null);
          setValidationIssues([]);
          setLiveSpecOverride(result.spec as unknown as SceneSpecBase & Record<string, unknown>);
        } else {
          setSyntaxError(null);
          setValidationIssues(result.issues);
          setLiveSpecOverride(null);
        }
      } catch (err) {
        setSyntaxError(err instanceof Error ? err.message : "Invalid JSON");
        setValidationIssues([]);
        setLiveSpecOverride(null);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [codeDraft, selectedScene]);

  const handleSelectScene = (sceneId: string) => {
    if (isCodeDirty && !window.confirm("Discard unsaved SceneSpec changes?")) {
      return;
    }
    const target = scenes.find((s) => s.id === sceneId) ?? null;
    setSelectedSceneId(sceneId);
    setCodeDraft(target ? target.codeSnapshot || JSON.stringify(target.sceneSpec, null, 2) : "");
    setLiveSpecOverride(null);
    setSyntaxError(null);
    setValidationIssues([]);
    setNotice(null);
  };

  const handleAddScene = async () => {
    if (!project) return;
    setAddingScene(true);
    setError(null);
    setNotice(null);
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
      setCodeDraft(data.scene.codeSnapshot || JSON.stringify(data.scene.sceneSpec, null, 2));
      setNotice(`Added ${data.scene.engineType} scene.`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not add scene.");
    } finally {
      setAddingScene(false);
    }
  };

  const handleGeneratePlan = async () => {
    if (!project || prompt.trim().length < 3) return;
    setGeneratingPlan(true);
    setError(null);
    setNotice(null);
    try {
      const plan = await apiRequest<ScenePlanResponse>("/api/ai/scene-plan", {
        method: "POST",
        body: {
          prompt: prompt.trim(),
          mood: mood as "romantic" | "sad" | "dreamy" | "cyber" | "developer",
          projectId: project.id,
        },
      });

      const createdScenes: Scene[] = [];
      let latestDuration = project.durationMs;
      for (const shot of plan.shots) {
        const res = await apiRequest<{ scene: Scene; durationMs: number }>(
          `/api/projects/${project.id}/scenes`,
          {
            method: "POST",
            body: {
              engineType: shot.engineType,
              durationMs: shot.durationMs,
              sceneSpec: shot.sceneSpec,
            },
          },
        );
        createdScenes.push(res.scene);
        latestDuration = res.durationMs;
      }

      if (createdScenes.length > 0) {
        setScenes((prev) => [...prev, ...createdScenes]);
        setProject((prev) => (prev ? { ...prev, durationMs: latestDuration } : prev));
        const first = createdScenes[0]!;
        setSelectedSceneId(first.id);
        setCodeDraft(first.codeSnapshot || JSON.stringify(first.sceneSpec, null, 2));
        setCurrentTimeMs(0);
      }

      const warningText = plan.warnings.length > 0 ? ` (${plan.warnings[0]})` : "";
      setNotice(
        `Generated ${createdScenes.length} scene(s) via ${plan.provider} [${plan.model}]${warningText}`,
      );
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not generate scene plan.");
    } finally {
      setGeneratingPlan(false);
    }
  };

  const handleReorderScene = async (index: number, direction: -1 | 1) => {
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
        { method: "POST", body: { orderedSceneIds: next.map((s) => s.id) } },
      );
      setScenes(data.scenes);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not reorder scenes.");
    }
  };

  const handleTrimScene = async (sceneId: string, deltaMs: number) => {
    const target = scenes.find((s) => s.id === sceneId);
    if (!target) return;
    const nextDurationMs = Math.max(500, Math.min(60_000, target.durationMs + deltaMs));
    try {
      const data = await apiRequest<{ scene: Scene; durationMs: number }>(`/api/scenes/${sceneId}`, {
        method: "PATCH",
        body: {
          durationMs: nextDurationMs,
          sceneSpec: { ...target.sceneSpec, durationMs: nextDurationMs },
        },
      });
      setScenes((prev) => prev.map((s) => (s.id === data.scene.id ? data.scene : s)));
      setProject((prev) => (prev ? { ...prev, durationMs: data.durationMs } : prev));
      if (selectedSceneId === sceneId) {
        setCodeDraft(JSON.stringify(data.scene.sceneSpec, null, 2));
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not trim scene.");
    }
  };

  const handleDuplicateScene = async (sceneId: string) => {
    if (!project) return;
    try {
      await apiRequest<{ scene: Scene; durationMs: number }>(`/api/scenes/${sceneId}/duplicate`, {
        method: "POST",
      });
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not duplicate scene.");
    }
  };

  const handleDeleteScene = async (sceneId: string) => {
    if (!project) return;
    try {
      await apiRequest<{ deletedSceneId: string; durationMs: number }>(`/api/scenes/${sceneId}`, {
        method: "DELETE",
      });
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not delete scene.");
    }
  };

  const handleSaveCode = async () => {
    if (!selectedScene) return;
    setError(null);
    setNotice(null);

    let parsedSpec: Record<string, unknown> | undefined;
    try {
      const maybeObject: unknown = JSON.parse(codeDraft);
      if (typeof maybeObject !== "object" || maybeObject === null || Array.isArray(maybeObject)) {
        setError("SceneSpec must be a JSON object.");
        return;
      }
      parsedSpec = maybeObject as Record<string, unknown>;
    } catch {
      setError("Invalid JSON syntax. Fix the highlighted error before saving.");
      return;
    }

    setSavingCode(true);
    try {
      const previousSaved = selectedScene.codeSnapshot;
      const data = await apiRequest<{ scene: Scene; durationMs: number }>(
        `/api/scenes/${selectedScene.id}`,
        {
          method: "PATCH",
          body: {
            codeSnapshot: codeDraft,
            sceneSpec: parsedSpec,
          },
        },
      );
      if (previousSaved) {
        setCodeHistory((prev) => [previousSaved, ...prev].slice(0, 10));
      }
      setScenes((prev) => prev.map((s) => (s.id === data.scene.id ? data.scene : s)));
      setProject((prev) => (prev ? { ...prev, durationMs: data.durationMs } : prev));
      setCodeDraft(data.scene.codeSnapshot);
      setNotice(`Saved SceneSpec v${data.scene.codeVersion}.`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not save SceneSpec.");
    } finally {
      setSavingCode(false);
    }
  };

  const handleInstantExport = async () => {
    const canvas = previewCanvasRef.current;
    const targetScene = activePreview.scene ?? selectedScene;
    if (!project || !canvas || !targetScene) {
      setError("Select an active scene to export.");
      return;
    }

    setExporting(true);
    setExportPct(0);
    setError(null);
    setNotice("Recording live canvas…");
    setCurrentTimeMs(activePreview.offsetMs);
    setIsPlaying(true);

    try {
      const recorded = await recordCanvasVideo(
        canvas,
        targetScene.durationMs,
        project.fps,
        (ratio) => setExportPct(Math.round(ratio * 100)),
      );
      setIsPlaying(false);

      const safeTitle = project.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40) || "reel";
      const fileName = `${safeTitle}-${targetScene.engineType}.${recorded.extension}`;
      triggerBlobDownload(recorded.blob, fileName);

      // Save copy straight into private Supabase S3 bucket when configured.
      setNotice("Downloaded! Saving copy to Supabase Storage…");
      try {
        const presign = await apiRequest<{
          asset: Asset;
          uploadUrl: string | null;
          storageConfigured: boolean;
        }>("/api/assets/upload-url", {
          method: "POST",
          body: {
            type: "export",
            mimeType: recorded.mimeType,
            sizeBytes: Math.max(1, recorded.blob.size),
            originalName: fileName,
          },
        });

        if (presign.storageConfigured && presign.uploadUrl) {
          const putRes = await fetch(presign.uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": recorded.mimeType },
            body: recorded.blob,
          });
          if (!putRes.ok) {
            throw new Error(`Storage upload failed (HTTP ${putRes.status})`);
          }
          setNotice(`Exported "${fileName}" & saved to Asset Library!`);
        } else {
          setNotice(`Downloaded "${fileName}" locally.`);
        }
      } catch (uploadErr) {
        setNotice(
          `Downloaded "${fileName}" locally (cloud save skipped: ${uploadErr instanceof Error ? uploadErr.message : "error"}).`,
        );
      }
    } catch (err) {
      setIsPlaying(false);
      setError(err instanceof Error ? err.message : "Video export failed.");
    } finally {
      setExporting(false);
      setExportPct(0);
    }
  };

  const activePreview = useMemo(
    () => (scenes.length > 0 ? findSceneAtTime(scenes, currentTimeMs) : { scene: null, offsetMs: 0 }),
    [scenes, currentTimeMs],
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-studio-bg text-zinc-400">
        <p className="font-mono text-sm">Loading Creative Studio…</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-studio-bg p-6 text-center">
        <p className="text-sm text-red-300">{error ?? "Project not found."}</p>
        <Link href="/dashboard" className="font-mono text-xs text-studio-accent hover:underline">
          ← Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-screen min-h-[640px] flex-col overflow-hidden bg-studio-bg text-zinc-100">
      <header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-studio-border bg-studio-panel px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={`/projects/${project.id}`}
            className="font-mono text-xs text-zinc-400 hover:text-zinc-200"
          >
            ← Project
          </Link>
          <span className="truncate text-sm font-semibold text-white">{project.title}</span>
          {isCodeDirty && (
            <span className="rounded bg-amber-950/60 px-2 py-0.5 font-mono text-[10px] text-amber-300">
              Unsaved
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px] text-zinc-400">
          <span className="hidden sm:inline">
            {project.resolution.width}×{project.resolution.height} • {project.fps} FPS
          </span>
          <button
            type="button"
            disabled={exporting || scenes.length === 0}
            onClick={() => void handleInstantExport()}
            className="rounded bg-studio-accent px-3 py-1 text-[10px] font-semibold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-50"
          >
            {exporting ? `Exporting ${exportPct}%…` : "Export Video"}
          </button>
          <button
            type="button"
            onClick={async () => {
              if (!project) return;
              setError(null);
              try {
                const res = await apiRequest<{ renderJob: { id: string; status: string } }>(
                  `/api/projects/${project.id}/render`,
                  { method: "POST", body: { preset: "final_1080x1920" } },
                );
                setNotice(
                  `Render job queued (${res.renderJob.id.slice(-6)}) • ${res.renderJob.status}`,
                );
              } catch (err) {
                setError(
                  err instanceof ApiClientError ? err.message : "Could not queue render job.",
                );
              }
            }}
            className="rounded border border-studio-accent/60 bg-studio-accent/10 px-2.5 py-1 text-[10px] font-semibold text-studio-accent transition hover:bg-studio-accent/20"
          >
            Queue Render
          </button>
        </div>
      </header>

      {(error || notice) && (
        <div
          className={`shrink-0 border-b border-studio-border px-4 py-1.5 text-xs ${
            error ? "bg-red-950/60 text-red-200" : "bg-emerald-950/50 text-emerald-200"
          }`}
        >
          {error ?? notice}
        </div>
      )}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <StudioNavRail />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="flex min-h-0 flex-1 flex-col overflow-auto lg:flex-row lg:overflow-hidden">
            <PromptScenePanel
              prompt={prompt}
              onPromptChange={setPrompt}
              mood={mood}
              onMoodChange={setMood}
              scenes={scenes}
              selectedSceneId={selectedSceneId}
              onSelectScene={handleSelectScene}
              newEngine={newEngine}
              onNewEngineChange={setNewEngine}
              newDurationMs={newDurationMs}
              onNewDurationMsChange={setNewDurationMs}
              onAddScene={() => void handleAddScene()}
              addingScene={addingScene}
              onGeneratePlan={() => void handleGeneratePlan()}
              generatingPlan={generatingPlan}
            />
            <CodeEditorPanel
              scene={selectedScene}
              code={codeDraft}
              readOnly={readOnly}
              onToggleReadOnly={() => setReadOnly((prev) => !prev)}
              onCodeChange={setCodeDraft}
              isDirty={isCodeDirty}
              saving={savingCode}
              onSave={() => void handleSaveCode()}
              onReset={() => setCodeDraft(savedCode)}
              syntaxError={syntaxError}
              validationIssues={validationIssues}
              historyCount={codeHistory.length}
              onRestorePrevious={() => {
                const previous = codeHistory[0];
                if (previous) {
                  setCodeDraft(previous);
                  setCodeHistory((prev) => prev.slice(1));
                }
              }}
            />
            <PreviewViewport
              activeScene={
                activePreview.scene &&
                selectedScene &&
                activePreview.scene.id === selectedScene.id &&
                liveSpecOverride
                  ? { ...activePreview.scene, sceneSpec: liveSpecOverride }
                  : (activePreview.scene ?? selectedScene)
              }
              sceneOffsetMs={activePreview.offsetMs}
              width={project.resolution.width}
              height={project.resolution.height}
              fps={project.fps}
              quality={project.settings.previewQuality}
              currentTimeMs={currentTimeMs}
              totalDurationMs={totalDurationMs}
              isPlaying={isPlaying}
              onTogglePlay={() => {
                if (totalDurationMs <= 0) return;
                if (currentTimeMs >= totalDurationMs) setCurrentTimeMs(0);
                setIsPlaying((prev) => !prev);
              }}
              onRestart={() => {
                setIsPlaying(false);
                setCurrentTimeMs(0);
              }}
              onSeek={(ms) => {
                setIsPlaying(false);
                setCurrentTimeMs(Math.max(0, Math.min(ms, totalDurationMs)));
              }}
              onCanvasReady={(canvas) => {
                previewCanvasRef.current = canvas;
              }}
            />
          </div>

          <TimelineShell
            scenes={scenes}
            selectedSceneId={selectedSceneId}
            totalDurationMs={totalDurationMs}
            currentTimeMs={currentTimeMs}
            onSelectScene={handleSelectScene}
            onSeek={(ms) => {
              setIsPlaying(false);
              setCurrentTimeMs(Math.max(0, Math.min(ms, totalDurationMs)));
            }}
            onReorderScene={(idx, dir) => void handleReorderScene(idx, dir)}
            onTrimScene={(id, delta) => void handleTrimScene(id, delta)}
            onDuplicateScene={(id) => void handleDuplicateScene(id)}
            onDeleteScene={(id) => void handleDeleteScene(id)}
          />
          <AudioStudioPanel currentTimeMs={currentTimeMs} isPlaying={isPlaying} />
        </div>
      </div>
    </div>
  );
}

export default function StudioPage() {
  return (
    <ProtectedRoute>
      <StudioWorkspaceContent />
    </ProtectedRoute>
  );
}
