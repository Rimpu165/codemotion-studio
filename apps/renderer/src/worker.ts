import { getTotalFrames } from "@codemotion/animation-core";
import { isFfmpegAvailable } from "./ffmpeg";

export interface RenderCompositionSummary {
  totalFrames: number;
  estimatedSeconds: number;
  ffmpegAvailable: boolean;
}

export async function inspectWorkerReadiness(
  durationMs: number,
  fps: number,
): Promise<RenderCompositionSummary> {
  const totalFrames = getTotalFrames(durationMs, fps);
  const ffmpegAvailable = await isFfmpegAvailable();
  return {
    totalFrames,
    estimatedSeconds: Math.max(1, Math.round(totalFrames / Math.max(1, fps))),
    ffmpegAvailable,
  };
}

async function main(): Promise<void> {
  const ffmpegReady = await isFfmpegAvailable();
  console.warn(
    `[codemotion-renderer] Worker booted. FFmpeg available: ${ffmpegReady}. ` +
      "Connect RENDER_QUEUE_URL / Mongo worker loop in container deployment (M18).",
  );
}

if (require.main === module) {
  void main();
}
