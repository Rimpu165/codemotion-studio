import { getNormalizedProgress, type PreviewQuality, type RenderSurface, type SceneRenderer } from "@codemotion/animation-core";
import type { AsciiSceneSpec, SceneEffect } from "@codemotion/scene-schema";
import { applyToneControls, brightnessToChar, deterministicHash } from "./sampling";
import { generatePresetBrightness } from "./presets";

function computeGlobalAlpha(effects: SceneEffect[], timeMs: number): number {
  let alpha = 1;
  for (const effect of effects) {
    if (effect.type === "fadeIn") {
      alpha *= getNormalizedProgress(timeMs, effect.startMs, effect.durationMs);
    } else if (effect.type === "fadeOut") {
      alpha *= 1 - getNormalizedProgress(timeMs, effect.startMs, effect.durationMs);
    }
  }
  return Math.max(0, Math.min(1, alpha));
}

function getActiveEffect(effects: SceneEffect[], type: SceneEffect["type"], timeMs: number): SceneEffect | null {
  for (const effect of effects) {
    if (effect.type === type && timeMs >= effect.startMs && timeMs <= effect.startMs + effect.durationMs) {
      return effect;
    }
  }
  return null;
}

export class AsciiRenderer implements SceneRenderer<AsciiSceneSpec> {
  public readonly engineType = "ascii" as const;

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private spec: AsciiSceneSpec | null = null;
  private width = 1080;
  private height = 1920;
  private quality: PreviewQuality = "medium";
  private currentTimeMs = 0;
  private currentFrame = 0;

  initialize(surface: RenderSurface, spec: AsciiSceneSpec): void {
    this.canvas = surface.canvas;
    this.ctx = surface.canvas.getContext("2d");
    this.spec = spec;
    this.resize(surface.width, surface.height, surface.quality);
  }

  update(timeMs: number, frame: number): void {
    this.currentTimeMs = timeMs;
    this.currentFrame = frame;
  }

  resize(width: number, height: number, quality: PreviewQuality): void {
    this.width = Math.max(64, Math.floor(width));
    this.height = Math.max(64, Math.floor(height));
    this.quality = quality;

    if (this.canvas) {
      this.canvas.width = this.width;
      this.canvas.height = this.height;
    }
  }

  render(): void {
    const ctx = this.ctx;
    const spec = this.spec;
    if (!ctx || !spec) return;

    const { width, height } = this;
    ctx.save();
    ctx.fillStyle = spec.background;
    ctx.fillRect(0, 0, width, height);

    const qualityFactor = this.quality === "low" ? 1.35 : this.quality === "medium" ? 1.0 : 0.85;
    const cellSize = Math.max(6, Math.round(spec.ascii.cellSize * qualityFactor * (width / 540)));
    const cols = Math.max(10, Math.floor(width / (cellSize * 0.65)));
    const rows = Math.max(10, Math.floor(height / cellSize));

    const globalAlpha = computeGlobalAlpha(spec.effects, this.currentTimeMs);
    const flicker = getActiveEffect(spec.effects, "flicker", this.currentTimeMs);
    const wave = getActiveEffect(spec.effects, "wave", this.currentTimeMs);
    const drift = getActiveEffect(spec.effects, "drift", this.currentTimeMs);
    const reveal = getActiveEffect(spec.effects, "reveal", this.currentTimeMs);

    const revealProgress = reveal
      ? getNormalizedProgress(this.currentTimeMs, reveal.startMs, reveal.durationMs)
      : 1;

    ctx.font = `${cellSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
    ctx.textBaseline = "top";
    ctx.textAlign = "left";

    const cellW = width / cols;
    const cellH = height / rows;
    const tSec = this.currentTimeMs / 1000;

    for (let row = 0; row < rows; row++) {
      const waveOffset = wave ? Math.sin(row * 0.35 + tSec * 4.2) * wave.intensity * 8 : 0;
      const driftOffset = drift ? Math.sin(tSec * 1.4) * drift.intensity * 10 : 0;

      for (let col = 0; col < cols; col++) {
        // Horizontal reveal sweep
        if (reveal && col / cols > revealProgress) continue;

        const raw = generatePresetBrightness(
          spec.ascii.preset,
          row,
          col,
          rows,
          cols,
          this.currentTimeMs,
          this.currentFrame,
        );
        const adjusted = applyToneControls(raw, {
          contrast: spec.ascii.contrast,
          threshold: spec.ascii.threshold,
          invert: spec.ascii.invert,
        });

        if (adjusted <= 0.01) continue;

        let cellAlpha = globalAlpha * Math.min(1, 0.3 + adjusted * 0.7);
        if (flicker) {
          const jitter = deterministicHash(row, col, Math.floor(this.currentFrame / 2));
          if (jitter < flicker.intensity * 0.45) {
            cellAlpha *= 0.25 + jitter;
          }
        }

        const char = brightnessToChar(adjusted, spec.ascii.characters);
        if (char === " ") continue;

        ctx.globalAlpha = cellAlpha;
        ctx.fillStyle = spec.ascii.color;
        ctx.fillText(char, col * cellW + waveOffset + driftOffset, row * cellH);
      }
    }

    // Render timed text overlays (e.g. "git merge")
    for (const overlay of spec.overlays) {
      if (this.currentTimeMs < overlay.startMs || this.currentTimeMs > overlay.startMs + overlay.durationMs) {
        continue;
      }

      const progress = getNormalizedProgress(this.currentTimeMs, overlay.startMs, overlay.durationMs);
      const fadeIn = Math.min(1, progress * 5);
      const fadeOut = Math.min(1, (1 - progress) * 5);
      const overlayAlpha = Math.max(0, Math.min(fadeIn, fadeOut));
      const scaledFont = Math.max(12, Math.round(overlay.style.fontSize * (width / 1080)));

      ctx.globalAlpha = overlayAlpha;
      ctx.font = `700 ${scaledFont}px ${overlay.style.fontFamily}, ui-monospace, monospace`;
      ctx.fillStyle = overlay.style.color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = overlay.style.color;
      ctx.shadowBlur = Math.round(scaledFont * 0.35);
      ctx.fillText(overlay.text, overlay.style.x * width, overlay.style.y * height);
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  dispose(): void {
    this.ctx = null;
    this.canvas = null;
    this.spec = null;
  }
}

export function createAsciiRenderer(): AsciiRenderer {
  return new AsciiRenderer();
}
