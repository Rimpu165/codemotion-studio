"use client";

import type { EngineType, Scene } from "@codemotion/shared";

interface TimelineShellProps {
  scenes: Scene[];
  selectedSceneId: string | null;
  totalDurationMs: number;
  currentTimeMs: number;
  onSelectScene: (sceneId: string) => void;
  onSeek: (timeMs: number) => void;
}

const BLOCK_STYLE: Record<EngineType, string> = {
  ascii: "border-amber-500/40 bg-amber-950/50 text-amber-200",
  canvas2d: "border-cyan-500/40 bg-cyan-950/50 text-cyan-200",
  three3d: "border-violet-500/40 bg-violet-950/50 text-violet-200",
};

export function TimelineShell({
  scenes,
  selectedSceneId,
  totalDurationMs,
  currentTimeMs,
  onSelectScene,
  onSeek,
}: TimelineShellProps) {
  const safeTotal = Math.max(totalDurationMs, 1000);
  const playheadPct = Math.min(100, Math.max(0, (currentTimeMs / safeTotal) * 100));
  const tickCount = Math.min(10, Math.max(2, Math.ceil(safeTotal / 2000)));

  let cursorMs = 0;

  return (
    <section className="shrink-0 border-t border-studio-border bg-studio-panel px-4 py-3">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          Timeline Shell
        </h2>
        <span className="font-mono text-[10px] text-zinc-500">
          {(totalDurationMs / 1000).toFixed(1)}s total • sequencing &amp; transitions in M12
        </span>
      </div>

      <div className="relative overflow-x-auto rounded-lg border border-studio-border bg-zinc-950 p-2">
        <div className="mb-1.5 flex justify-between font-mono text-[10px] text-zinc-600">
          {Array.from({ length: tickCount + 1 }, (_, i) => {
            const labelSec = ((safeTotal / tickCount) * i) / 1000;
            return <span key={i}>{labelSec.toFixed(1)}s</span>;
          })}
        </div>

        <div className="relative flex h-12 min-w-[320px] items-stretch gap-1">
          {scenes.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded border border-dashed border-studio-border font-mono text-[11px] text-zinc-600">
              Empty timeline — add a scene in the left panel
            </div>
          ) : (
            scenes.map((scene, index) => {
              const startMs = cursorMs;
              cursorMs += scene.durationMs;
              const widthPct = Math.max(8, (scene.durationMs / safeTotal) * 100);
              const isSelected = scene.id === selectedSceneId;

              return (
                <button
                  key={scene.id}
                  type="button"
                  style={{ width: `${widthPct}%` }}
                  onClick={() => {
                    onSelectScene(scene.id);
                    onSeek(startMs);
                  }}
                  className={`flex min-w-[68px] flex-col justify-center overflow-hidden rounded border px-2 text-left transition ${
                    BLOCK_STYLE[scene.engineType]
                  } ${isSelected ? "ring-2 ring-studio-accent" : "opacity-85 hover:opacity-100"}`}
                >
                  <span className="truncate font-mono text-[10px] font-semibold">
                    #{index + 1} {scene.engineType}
                  </span>
                  <span className="font-mono text-[9px] opacity-75">
                    {(scene.durationMs / 1000).toFixed(1)}s
                  </span>
                </button>
              );
            })
          )}

          {totalDurationMs > 0 && (
            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-studio-accent"
              style={{ left: `${playheadPct}%` }}
            />
          )}
        </div>
      </div>
    </section>
  );
}
