export const ALLOWED_AUDIO_MIME_TYPES = [
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/aac",
  "audio/ogg",
] as const;

export const MAX_AUDIO_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

export type BeatReactiveTarget = "none" | "scale" | "glow" | "particles" | "camera_shake";

export interface AudioTrackConfig {
  fileName: string;
  objectUrl: string;
  durationMs: number;
  trimStartMs: number;
  trimEndMs: number;
  volume: number;
  muted: boolean;
  fadeInMs: number;
  fadeOutMs: number;
  peaks: number[];
  beatMarkersMs: number[];
  reactiveTarget: BeatReactiveTarget;
}

/**
 * Downsamples decoded PCM channel data into normalized waveform peaks [0, 1].
 */
export function extractWaveformPeaks(samples: Float32Array, barCount = 80): number[] {
  const safeBars = Math.max(8, Math.min(240, barCount));
  if (samples.length === 0) return Array.from({ length: safeBars }, () => 0);

  const blockSize = Math.max(1, Math.floor(samples.length / safeBars));
  const peaks: number[] = [];
  let maxPeak = 0.001;

  for (let i = 0; i < safeBars; i++) {
    const start = i * blockSize;
    const end = Math.min(samples.length, start + blockSize);
    let peak = 0;
    for (let j = start; j < end; j++) {
      const value = Math.abs(samples[j] ?? 0);
      if (value > peak) peak = value;
    }
    peaks.push(peak);
    if (peak > maxPeak) maxPeak = peak;
  }

  return peaks.map((p) => Number((p / maxPeak).toFixed(3)));
}

/**
 * Simple deterministic amplitude-threshold beat marker detector (manual override always supported).
 */
export function detectBeatMarkers(
  peaks: number[],
  durationMs: number,
  sensitivity = 0.72,
): number[] {
  if (peaks.length < 3 || durationMs <= 0) return [];
  const threshold = Math.max(0.2, Math.min(0.95, sensitivity));
  const minGapMs = 280;
  const markers: number[] = [];

  for (let i = 1; i < peaks.length - 1; i++) {
    const prev = peaks[i - 1] ?? 0;
    const curr = peaks[i] ?? 0;
    const next = peaks[i + 1] ?? 0;
    if (curr >= threshold && curr >= prev && curr > next) {
      const timeMs = Math.round((i / peaks.length) * durationMs);
      const lastMarker = markers[markers.length - 1] ?? -minGapMs;
      if (timeMs - lastMarker >= minGapMs) {
        markers.push(timeMs);
      }
    }
  }

  return markers;
}

export function computeFadeGain(
  localTimeMs: number,
  trimDurationMs: number,
  volume: number,
  muted: boolean,
  fadeInMs: number,
  fadeOutMs: number,
): number {
  if (muted || trimDurationMs <= 0 || localTimeMs < 0 || localTimeMs > trimDurationMs) {
    return 0;
  }
  const safeVol = Math.max(0, Math.min(1, volume));
  const inFactor = fadeInMs > 0 ? Math.min(1, localTimeMs / fadeInMs) : 1;
  const outFactor = fadeOutMs > 0 ? Math.min(1, (trimDurationMs - localTimeMs) / fadeOutMs) : 1;
  return safeVol * Math.min(inFactor, outFactor);
}
