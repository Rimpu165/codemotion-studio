"use client";

import { ENGINE_TYPES, type EngineType, type Scene } from "@codemotion/shared";

const MOOD_PRESETS = ["romantic", "sad", "dreamy", "cyber", "developer"] as const;

interface PromptScenePanelProps {
  prompt: string;
  onPromptChange: (value: string) => void;
  mood: string;
  onMoodChange: (value: string) => void;
  scenes: Scene[];
  selectedSceneId: string | null;
  onSelectScene: (sceneId: string) => void;
  newEngine: EngineType;
  onNewEngineChange: (engine: EngineType) => void;
  newDurationMs: number;
  onNewDurationMsChange: (ms: number) => void;
  onAddScene: () => void;
  addingScene: boolean;
  onGeneratePlan: () => void;
  generatingPlan: boolean;
}

const ENGINE_BADGE: Record<EngineType, string> = {
  ascii: "text-amber-300 bg-amber-950/50 border-amber-500/30",
  canvas2d: "text-cyan-300 bg-cyan-950/50 border-cyan-500/30",
  three3d: "text-violet-300 bg-violet-950/50 border-violet-500/30",
};

export function PromptScenePanel({
  prompt,
  onPromptChange,
  mood,
  onMoodChange,
  scenes,
  selectedSceneId,
  onSelectScene,
  newEngine,
  onNewEngineChange,
  newDurationMs,
  onNewDurationMsChange,
  onAddScene,
  addingScene,
  onGeneratePlan,
  generatingPlan,
}: PromptScenePanelProps) {
  return (
    <section className="flex w-full shrink-0 flex-col border-b border-studio-border bg-studio-panel lg:w-72 lg:border-b-0 lg:border-r">
      <div className="space-y-3 border-b border-studio-border p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Prompt &amp; Style
          </h2>
          <span className="rounded bg-emerald-950/60 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
            AI Ready
          </span>
        </div>
        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => onPromptChange(e.target.value)}
          placeholder="Describe a visual reel idea (e.g. lonely ASCII figure with glowing git merge text)..."
          className="w-full resize-none rounded-lg border border-studio-border bg-zinc-950 px-3 py-2 text-xs text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-studio-accent"
        />
        <div className="flex flex-wrap gap-1.5">
          {MOOD_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onMoodChange(preset)}
              className={`rounded-md border px-2 py-0.5 font-mono text-[10px] transition ${
                mood === preset
                  ? "border-studio-accent bg-studio-accent/15 text-studio-accent"
                  : "border-studio-border bg-zinc-950 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={generatingPlan || prompt.trim().length < 3}
          onClick={onGeneratePlan}
          className="w-full rounded-lg bg-studio-accent px-3 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {generatingPlan ? "Generating Plan…" : "Generate Scene Plan"}
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Scenes ({scenes.length})
        </h2>

        <div className="mt-3 flex items-center gap-1.5">
          <select
            value={newEngine}
            onChange={(e) => onNewEngineChange(e.target.value as EngineType)}
            className="flex-1 rounded-lg border border-studio-border bg-zinc-950 px-2 py-1.5 font-mono text-[11px] text-zinc-200 outline-none focus:border-studio-accent"
          >
            {ENGINE_TYPES.map((engine) => (
              <option key={engine} value={engine}>
                {engine}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={500}
            max={60000}
            step={500}
            value={newDurationMs}
            onChange={(e) => onNewDurationMsChange(Number(e.target.value) || 5000)}
            aria-label="New scene duration in milliseconds"
            className="w-16 rounded-lg border border-studio-border bg-zinc-950 px-2 py-1.5 font-mono text-[11px] text-zinc-200 outline-none focus:border-studio-accent"
          />
          <button
            type="button"
            disabled={addingScene}
            onClick={onAddScene}
            className="rounded-lg bg-studio-accent px-2.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-50"
          >
            +
          </button>
        </div>

        <div className="mt-3 flex-1 space-y-1.5 overflow-y-auto pr-1">
          {scenes.length === 0 ? (
            <div className="rounded-lg border border-dashed border-studio-border p-4 text-center text-xs text-zinc-500">
              Add your first scene above to start composing.
            </div>
          ) : (
            scenes.map((scene, index) => (
              <button
                key={scene.id}
                type="button"
                onClick={() => onSelectScene(scene.id)}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition ${
                  selectedSceneId === scene.id
                    ? "border-studio-accent bg-zinc-900"
                    : "border-studio-border/80 bg-zinc-950/70 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-zinc-500">#{index + 1}</span>
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                      ENGINE_BADGE[scene.engineType]
                    }`}
                  >
                    {scene.engineType}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-zinc-400">
                  {(scene.durationMs / 1000).toFixed(1)}s
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
