import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface FfmpegEncodeOptions {
  framePattern: string;
  fps: number;
  width: number;
  height: number;
  outputPath: string;
  audioPath?: string;
  audioVolume?: number;
}

/**
 * Builds an array-form FFmpeg CLI invocation (zero shell interpolation / injection risk).
 */
export function buildFfmpegArgs(options: FfmpegEncodeOptions): string[] {
  const args: string[] = [
    "-y",
    "-framerate",
    String(Math.max(1, Math.min(60, Math.round(options.fps)))),
    "-i",
    options.framePattern,
  ];

  if (options.audioPath) {
    args.push("-i", options.audioPath);
  }

  args.push(
    "-vf",
    `scale=${Math.round(options.width)}:${Math.round(options.height)}:flags=lanczos`,
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
  );

  if (options.audioPath) {
    const vol = Math.max(0, Math.min(1, options.audioVolume ?? 1));
    args.push("-filter:a", `volume=${vol.toFixed(2)}`, "-c:a", "aac", "-b:a", "192k", "-shortest");
  }

  args.push(options.outputPath);
  return args;
}

export async function isFfmpegAvailable(): Promise<boolean> {
  try {
    await execFileAsync("ffmpeg", ["-version"], { timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}

export async function cleanupTempDirectory(dirPath: string): Promise<void> {
  await fs.rm(dirPath, { recursive: true, force: true });
}
