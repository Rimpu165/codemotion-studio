"use client";

import type { Scene } from "@codemotion/shared";
import { useState } from "react";

type ZoomMode = "fit" | "50" | "75" | "100";

interface PreviewViewportProps {
  activeScene: Scene | null;
  width: number;
  height: number;
  fps: number;
  currentTimeMs: number;
  totalDurationMs: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSeek: (timeMs: number) => void;
}

function formatClock(ms: number): string {
  const safe = Math.max(0, ms);
  const totalSeconds = Math.floor(safe / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const tenths = Math.floor((safe % 1000) / 100);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenths}`;
}

export function PreviewViewport({
  activeScene,
  width,
  height,
  fps,
  currentTimeMs,
  totalDurationMs,
  isPlaying,
  onTogglePlay,
  onRestart,
  onSeek,
}: PreviewViewportProps) {
  const [zoom, setZoom] = useState<ZoomMode>("fit");
  const [showSafeArea, setShowSafeArea] = useState(true);

  const frameNumber = Math.floor((currentTimeMs / 1000) * fps);
  const totalFrames = Math.max(1, Math.floor((totalDurationMs / 1000) * fps));

  const frameHeightClass =
    zoom === "fit"
      ? "h-[360px]"
      : zoom === "50"
        ? "h-[260px]"
        : zoom === "75"
          ? "h-[340px]"
          : "h-[430px]";

  return (
    <section className="flex min-w-0 flex-1 flex-col bg-studio-bg">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-studio-border bg-studio-panel px-3 py-2">
        <span className="font-mono text-xs text-zinc-400">
          Preview • 9:16 ({width}×{height} @ {fps} FPS)
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowSafeArea((prev) => !prev)}
            className={`rounded border px-2 py-0.5 font-mono text-[10px] transition ${
              showSafeArea
                ? "border-studio-accent/60 bg-studio-accent/10 text-studio-accent"
                : "border-studio-border text-zinc-400"
            }`}
          >
            Safe Area
          </button>
          {(["fit", "50", "75", "100"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setZoom(mode)}
              className={`rounded border px-2 py-0.5 font-mono text-[10px] transition ${
                zoom === mode
                  ? "border-zinc-500 bg-zinc-800 text-white"
                  : "border-studio-border text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {mode === "fit" ? "Fit" : `${mode}%`}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-4">
        <div
          className={`relative aspect-[9/16] ${frameHeightClass} overflow-hidden rounded-xl border border-studio-border bg-black shadow-2xl`}
        >
          {showSafeArea && (
            <div className="pointer-events-none absolute inset-x-3 bottom-16 top-10 rounded border border-dashed border-amber-400/25" />
          )}

          <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center">
            {activeScene ? (
              <>
                <span className="rounded-full border border-studio-accent/40 bg-studio-accent/10 px-2.5 py-0.5 font-mono text-[10px] uppercase text-studio-accent">
                  engine:{activeScene.engineType}
                </span>
                <p className="font-mono text-xs text-zinc-300">
                  {formatClock(currentTimeMs)} • f{frameNumber}
                </p>
                <p className="max-w-[180px] text-[10px] text-zinc-500">
                  Live renderer runtime attaches in M05–M08.
                </p>
              </>
            ) : (
              <p className="font-mono text-xs text-zinc-600">No active scene</p>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-2 border-t border-studio-border bg-studio-panel px-4 py-2.5">
        <input
          type="range"
          min={0}
          max={Math.max(100, totalDurationMs)}
          step={50}
          value={Math.min(currentTimeMs, Math.max(100, totalDurationMs))}
          onChange={(e) => onSeek(Number(e.target.value))}
          disabled={totalDurationMs <= 0}
          aria-label="Timeline playback scrubber"
          className="h-1.5 w-full cursor-pointer accent-studio-accent disabled:opacity-40"
        />
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRestart}
              disabled={totalDurationMs <= 0}
              className="rounded border border-studio-border bg-zinc-950 px-2.5 py-1 font-mono text-xs text-zinc-300 hover:border-zinc-500 disabled:opacity-40"
              title="Restart"
            >
              ↺
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={totalDurationMs <= 0}
              className="rounded bg-studio-accent px-3 py-1 font-mono text-xs font-semibold text-zinc-950 hover:bg-amber-300 disabled:opacity-40"
            >
              {isPlaying ? "Pause" : "Play"}
            </button>
          </div>
          <p className="font-mono text-[11px] text-zinc-400">
            {formatClock(currentTimeMs)} / {formatClock(totalDurationMs)} • f{frameNumber}/
            {totalFrames}
          </p>
        </div>
      </div>
    </section>
  );
}
