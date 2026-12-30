export type PreviewQuality = "low" | "medium" | "high";

export function clampTimeMs(timeMs: number, durationMs: number): number {
  if (!Number.isFinite(timeMs) || durationMs <= 0) return 0;
  return Math.max(0, Math.min(timeMs, durationMs));
}

export function msToFrame(timeMs: number, fps: number): number {
  if (!Number.isFinite(timeMs) || !Number.isFinite(fps) || fps <= 0) return 0;
  return Math.max(0, Math.floor((timeMs / 1000) * fps));
}

export function frameToMs(frame: number, fps: number): number {
  if (!Number.isFinite(frame) || !Number.isFinite(fps) || fps <= 0) return 0;
  return Math.max(0, Math.round((frame / fps) * 1000));
}

export function getTotalFrames(durationMs: number, fps: number): number {
  if (!Number.isFinite(durationMs) || durationMs <= 0 || fps <= 0) return 0;
  return Math.max(1, Math.ceil((durationMs / 1000) * fps));
}

export function getNormalizedProgress(timeMs: number, startMs: number, durationMs: number): number {
  if (durationMs <= 0) return timeMs >= startMs ? 1 : 0;
  if (timeMs <= startMs) return 0;
  if (timeMs >= startMs + durationMs) return 1;
  return (timeMs - startMs) / durationMs;
}

export function getQualityScale(quality: PreviewQuality): number {
  switch (quality) {
    case "low":
      return 0.5;
    case "medium":
      return 0.75;
    case "high":
      return 1;
  }
}

export function formatTimecode(timeMs: number): string {
  const safe = Math.max(0, Math.floor(timeMs));
  const totalSeconds = Math.floor(safe / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const tenths = Math.floor((safe % 1000) / 100);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenths}`;
}
