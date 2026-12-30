"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  ALLOWED_AUDIO_MIME_TYPES,
  MAX_AUDIO_FILE_BYTES,
  computeFadeGain,
  detectBeatMarkers,
  extractWaveformPeaks,
  type AudioTrackConfig,
  type BeatReactiveTarget,
} from "@/lib/audio";

interface AudioStudioPanelProps {
  currentTimeMs: number;
  isPlaying: boolean;
}

export function AudioStudioPanel({ currentTimeMs, isPlaying }: AudioStudioPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [track, setTrack] = useState<AudioTrackConfig | null>(null);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (track?.objectUrl) {
        URL.revokeObjectURL(track.objectUrl);
      }
    };
  }, [track?.objectUrl]);

  // Keep audio element synced to Studio playback clock & fade envelope.
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !track) return;

    const trimDuration = Math.max(100, track.trimEndMs - track.trimStartMs);
    el.volume = computeFadeGain(
      currentTimeMs,
      trimDuration,
      track.volume,
      track.muted,
      track.fadeInMs,
      track.fadeOutMs,
    );

    const targetSec = (track.trimStartMs + currentTimeMs) / 1000;
    if (isPlaying && currentTimeMs < trimDuration) {
      if (Math.abs(el.currentTime - targetSec) > 0.25) {
        el.currentTime = Math.max(0, targetSec);
      }
      void el.play().catch(() => {
        // Browser autoplay policy may block until direct user interaction.
      });
    } else {
      el.pause();
      if (Math.abs(el.currentTime - targetSec) > 0.2) {
        el.currentTime = Math.max(0, targetSec);
      }
    }
  }, [currentTimeMs, isPlaying, track]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!rightsConfirmed) {
      setError("Confirm you own or have rights to use this audio track first.");
      e.target.value = "";
      return;
    }

    if (
      file.type &&
      !(ALLOWED_AUDIO_MIME_TYPES as readonly string[]).includes(file.type)
    ) {
      setError("Unsupported audio format. Use MP3, WAV, M4A/AAC, or OGG.");
      return;
    }

    if (file.size > MAX_AUDIO_FILE_BYTES) {
      setError("Audio file exceeds the 25 MB limit.");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    let durationMs = 15_000;
    let peaks = Array.from({ length: 80 }, () => 0.25);

    try {
      const arrayBuf = await file.arrayBuffer();
      const ctx = new AudioContext();
      const decoded = await ctx.decodeAudioData(arrayBuf);
      durationMs = Math.round(decoded.duration * 1000);
      peaks = extractWaveformPeaks(decoded.getChannelData(0), 80);
      await ctx.close();
    } catch {
      // Fall back to default metadata if Web Audio decoding fails on a codec.
    }

    if (track?.objectUrl) URL.revokeObjectURL(track.objectUrl);

    setTrack({
      fileName: file.name,
      objectUrl,
      durationMs,
      trimStartMs: 0,
      trimEndMs: Math.min(durationMs, 30_000),
      volume: 0.8,
      muted: false,
      fadeInMs: 400,
      fadeOutMs: 600,
      peaks,
      beatMarkersMs: detectBeatMarkers(peaks, durationMs),
      reactiveTarget: "scale",
    });
    setExpanded(true);
  };

  const handleAddBeatMarker = () => {
    if (!track) return;
    const marker = Math.round(track.trimStartMs + currentTimeMs);
    if (track.beatMarkersMs.includes(marker)) return;
    setTrack({
      ...track,
      beatMarkersMs: [...track.beatMarkersMs, marker].sort((a, b) => a - b),
    });
  };

  return (
    <section className="shrink-0 border-t border-studio-border bg-studio-panel px-4 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-200"
        >
          {expanded ? "▾" : "▸"} Audio Studio {track ? `• ${track.fileName}` : "(no track)"}
        </button>

        <div className="flex items-center gap-3 text-[10px]">
          <label className="flex items-center gap-1.5 text-zinc-400">
            <input
              type="checkbox"
              checked={rightsConfirmed}
              onChange={(e) => setRightsConfirmed(e.target.checked)}
              className="accent-studio-accent"
            />
            I have rights to this audio
          </label>
          <label className="cursor-pointer rounded border border-studio-border bg-zinc-950 px-2.5 py-1 font-mono text-zinc-200 hover:border-studio-accent">
            Upload Audio
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {error && <p className="mt-1.5 text-[11px] text-red-300">{error}</p>}

      {expanded && track && (
        <div className="mt-3 space-y-2 border-t border-studio-border/60 pt-2">
          <audio ref={audioRef} src={track.objectUrl} preload="metadata" />

          <div className="relative flex h-12 items-end gap-0.5 overflow-hidden rounded border border-studio-border bg-zinc-950 px-1 py-1">
            {track.peaks.map((peak, i) => {
              const barMs = (i / track.peaks.length) * track.durationMs;
              const inTrim = barMs >= track.trimStartMs && barMs <= track.trimEndMs;
              return (
                <div
                  key={i}
                  className={`flex-1 rounded-t ${inTrim ? "bg-studio-accent/80" : "bg-zinc-700/60"}`}
                  style={{ height: `${Math.max(8, peak * 100)}%` }}
                />
              );
            })}
            {track.beatMarkersMs.map((ms) => (
              <div
                key={ms}
                title={`Beat @ ${(ms / 1000).toFixed(1)}s`}
                className="pointer-events-none absolute inset-y-0 w-0.5 bg-cyan-400/75"
                style={{ left: `${(ms / Math.max(1, track.durationMs)) * 100}%` }}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 font-mono text-[10px] text-zinc-300">
            <button
              type="button"
              onClick={() => setTrack({ ...track, muted: !track.muted })}
              className="rounded border border-studio-border px-2 py-0.5"
            >
              {track.muted ? "Unmute" : "Mute"}
            </button>
            <label className="flex items-center gap-1.5">
              Vol
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={track.volume}
                onChange={(e) => setTrack({ ...track, volume: Number(e.target.value) })}
                className="w-16 accent-studio-accent"
              />
            </label>
            <label className="flex items-center gap-1">
              Start(s)
              <input
                type="number"
                min={0}
                max={Math.floor(track.trimEndMs / 1000)}
                value={Math.round(track.trimStartMs / 1000)}
                onChange={(e) =>
                  setTrack({ ...track, trimStartMs: Math.max(0, Number(e.target.value) * 1000) })
                }
                className="w-12 rounded border border-studio-border bg-zinc-950 px-1 py-0.5"
              />
            </label>
            <label className="flex items-center gap-1">
              End(s)
              <input
                type="number"
                min={1}
                max={Math.ceil(track.durationMs / 1000)}
                value={Math.round(track.trimEndMs / 1000)}
                onChange={(e) =>
                  setTrack({
                    ...track,
                    trimEndMs: Math.min(track.durationMs, Number(e.target.value) * 1000),
                  })
                }
                className="w-12 rounded border border-studio-border bg-zinc-950 px-1 py-0.5"
              />
            </label>
            <label className="flex items-center gap-1">
              React
              <select
                value={track.reactiveTarget}
                onChange={(e) =>
                  setTrack({ ...track, reactiveTarget: e.target.value as BeatReactiveTarget })
                }
                className="rounded border border-studio-border bg-zinc-950 px-1.5 py-0.5"
              >
                <option value="none">none</option>
                <option value="scale">scale</option>
                <option value="glow">glow</option>
                <option value="particles">particles</option>
                <option value="camera_shake">camera_shake</option>
              </select>
            </label>
            <button
              type="button"
              onClick={handleAddBeatMarker}
              className="rounded border border-cyan-500/40 bg-cyan-950/40 px-2 py-0.5 text-cyan-300"
            >
              + Mark Beat ({track.beatMarkersMs.length})
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
