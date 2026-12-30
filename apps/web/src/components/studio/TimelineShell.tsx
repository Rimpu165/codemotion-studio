"use client";

import type { EngineType, Scene } from "@codemotion/shared";
import { useState } from "react";

interface TimelineShellProps {
  scenes: Scene[];
  selectedSceneId: string | null;
  totalDurationMs: number;
  currentTimeMs: number;
  onSelectScene: (sceneId: string) => void;
  onSeek: (timeMs: number) => void;
  onReorderScene?: (index: number, direction: -1 | 1) => void;
  onTrimScene?: (sceneId: string, deltaMs: number) => void;
  onDuplicateScene?: (sceneId: string) => void;
  onDeleteScene?: (sceneId: string) => void;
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
  onReorderScene,
  onTrimScene,
  onDuplicateScene,
  onDeleteScene,
}: TimelineShellProps) {
  const [zoom, setZoom] = useState(1);

  const safeTotal = Math.max(totalDurationMs, 1000);
  const playheadPct = Math.min(100, Math.max(0, (currentTimeMs / safeTotal) * 100));
  const tickCount = Math.min(12, Math.max(2, Math.ceil(safeTotal / 2000)));
  const selectedIndex = scenes.findIndex((s) => s.id === selectedSceneId);
  const selectedScene = selectedIndex >= 0 ? scenes[selectedIndex] : null;

  let cursorMs = 0;

  return (
    <section className="shrink-0 border-t border-studio-border bg-studio-panel px-4 py-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Timeline ({scenes.length})
          </h2>
          {selectedScene && (
            <div className="flex items-center gap-1">
              {onReorderScene && (
                <>
                  <button
                    type="button"
                    disabled={selectedIndex <= 0}
                    onClick={() => onReorderScene(selectedIndex, -1)}
                    className="rounded border border-studio-border px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 disabled:opacity-40"
                    title="Move scene left"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    disabled={selectedIndex >= scenes.length - 1}
                    onClick={() => onReorderScene(selectedIndex, 1)}
                    className="rounded border border-studio-border px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 disabled:opacity-40"
                    title="Move scene right"
                  >
                    →
                  </button>
                </>
              )}
              {onTrimScene && (
                <>
                  <button
                    type="button"
                    disabled={selectedScene.durationMs <= 1000}
                    onClick={() => onTrimScene(selectedScene.id, -500)}
                    className="rounded border border-studio-border px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 disabled:opacity-40"
                    title="Shorten scene by 0.5s"
                  >
                    -0.5s
                  </button>
                  <button
                    type="button"
                    disabled={selectedScene.durationMs >= 60_000}
                    onClick={() => onTrimScene(selectedScene.id, 500)}
                    className="rounded border border-studio-border px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 disabled:opacity-40"
                    title="Extend scene by 0.5s"
                  >
                    +0.5s
                  </button>
                </>
              )}
              {onDuplicateScene && (
                <button
                  type="button"
                  onClick={() => onDuplicateScene(selectedScene.id)}
                  className="rounded border border-studio-border px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 hover:border-zinc-500"
                >
                  Copy
                </button>
              )}
              {onDeleteScene && (
                <button
                  type="button"
                  onClick={() => onDeleteScene(selectedScene.id)}
                  className="rounded border border-studio-border px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 hover:border-red-500/60 hover:text-red-300"
                >
                  Del
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 font-mono text-[10px] text-zinc-500">
          <span>{(totalDurationMs / 1000).toFixed(1)}s total • snap 0.5s</span>
          <label className="flex items-center gap-1.5">
            <span>Zoom</span>
            <input
              type="range"
              min={1}
              max={3}
              step={0.5}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-16 accent-studio-accent"
            />
          </label>
        </div>
      </div>

      <div className="relative overflow-x-auto rounded-lg border border-studio-border bg-zinc-950 p-2">
        <div style={{ width: `${zoom * 100}%`, minWidth: "320px" }}>
          <div className="mb-1.5 flex justify-between font-mono text-[10px] text-zinc-600">
            {Array.from({ length: tickCount + 1 }, (_, i) => {
              const labelSec = ((safeTotal / tickCount) * i) / 1000;
              return <span key={i}>{labelSec.toFixed(1)}s</span>;
            })}
          </div>

          <div className="relative flex h-12 items-stretch gap-1">
            {scenes.length === 0 ? (
              <div className="flex flex-1 items-center justify-center rounded border border-dashed border-studio-border font-mono text-[11px] text-zinc-600">
                Empty timeline — add a scene or generate a plan in the left panel
              </div>
            ) : (
              scenes.map((scene, index) => {
                const startMs = cursorMs;
                cursorMs += scene.durationMs;
                const widthPct = Math.max(8, (scene.durationMs / safeTotal) * 100);
                const isSelected = scene.id === selectedSceneId;
                const overlayCount = Array.isArray(scene.sceneSpec.overlays)
                  ? scene.sceneSpec.overlays.length
                  : 0;

                return (
                  <button
                    key={scene.id}
                    type="button"
                    style={{ width: `${widthPct}%` }}
                    onClick={() => {
                      onSelectScene(scene.id);
                      onSeek(startMs);
                    }}
                    className={`flex min-w-[74px] flex-col justify-center overflow-hidden rounded border px-2 text-left transition ${
                      BLOCK_STYLE[scene.engineType]
                    } ${isSelected ? "ring-2 ring-studio-accent" : "opacity-85 hover:opacity-100"}`}
                  >
                    <span className="truncate font-mono text-[10px] font-semibold">
                      #{index + 1} {scene.engineType}
                    </span>
                    <span className="font-mono text-[9px] opacity-75">
                      {(scene.durationMs / 1000).toFixed(1)}s
                      {overlayCount > 0 ? ` • ${overlayCount} txt` : ""}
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
      </div>
    </section>
  );
}
