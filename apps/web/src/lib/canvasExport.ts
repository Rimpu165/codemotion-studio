"use client";

export interface RecordedExport {
  blob: Blob;
  mimeType: string;
  extension: "mp4" | "webm";
}

export function pickSupportedVideoMimeType(): { mimeType: string; extension: "mp4" | "webm" } {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("MediaRecorder is not supported in this browser.");
  }

  const candidates: Array<{ mimeType: string; extension: "mp4" | "webm" }> = [
    { mimeType: "video/mp4;codecs=avc1", extension: "mp4" },
    { mimeType: "video/mp4", extension: "mp4" },
    { mimeType: "video/webm;codecs=vp9", extension: "webm" },
    { mimeType: "video/webm;codecs=vp8", extension: "webm" },
    { mimeType: "video/webm", extension: "webm" },
  ];

  for (const candidate of candidates) {
    if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
      return candidate;
    }
  }

  return { mimeType: "video/webm", extension: "webm" };
}

/**
 * Records a live HTMLCanvasElement for durationMs using MediaRecorder (₹0, zero server).
 */
export function recordCanvasVideo(
  canvas: HTMLCanvasElement,
  durationMs: number,
  fps = 30,
  onProgress?: (ratio: number) => void,
): Promise<RecordedExport> {
  return new Promise((resolve, reject) => {
    const safeDuration = Math.max(500, Math.min(30_000, durationMs));
    const safeFps = Math.max(10, Math.min(60, fps));

    let chosen: { mimeType: string; extension: "mp4" | "webm" };
    try {
      chosen = pickSupportedVideoMimeType();
    } catch (err) {
      reject(err instanceof Error ? err : new Error("Video recording unavailable"));
      return;
    }

    if (typeof canvas.captureStream !== "function") {
      reject(new Error("canvas.captureStream() is not supported in this browser."));
      return;
    }

    const stream = canvas.captureStream(safeFps);
    const chunks: BlobPart[] = [];
    let recorder: MediaRecorder;

    try {
      recorder = new MediaRecorder(stream, {
        mimeType: chosen.mimeType,
        videoBitsPerSecond: 4_000_000,
      });
    } catch {
      recorder = new MediaRecorder(stream);
      chosen = { mimeType: recorder.mimeType || "video/webm", extension: "webm" };
    }

    const startedAt = performance.now();
    const progressTimer = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;
      onProgress?.(Math.min(1, elapsed / safeDuration));
    }, 100);

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onerror = () => {
      window.clearInterval(progressTimer);
      stream.getTracks().forEach((t) => t.stop());
      reject(new Error("Recording failed during capture."));
    };

    recorder.onstop = () => {
      window.clearInterval(progressTimer);
      stream.getTracks().forEach((t) => t.stop());
      onProgress?.(1);
      const baseMime = chosen.mimeType.split(";")[0] || "video/webm";
      const blob = new Blob(chunks, { type: baseMime });
      resolve({ blob, mimeType: baseMime, extension: chosen.extension });
    };

    recorder.start(100);
    window.setTimeout(() => {
      if (recorder.state !== "inactive") {
        recorder.stop();
      }
    }, safeDuration);
  });
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
