import {
  getNormalizedProgress,
  type PreviewQuality,
  type RenderSurface,
  type SceneRenderer,
} from "@codemotion/animation-core";
import type { Canvas2DObject, Canvas2DSceneSpec } from "@codemotion/scene-schema";
import { applyEasing, evaluateTransitionIn, getTypewriterText } from "./easing";

function pseudoNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

export class Canvas2DRenderer implements SceneRenderer<Canvas2DSceneSpec> {
  public readonly engineType = "canvas2d" as const;

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private spec: Canvas2DSceneSpec | null = null;
  private width = 1080;
  private height = 1920;
  private currentTimeMs = 0;
  private currentFrame = 0;

  initialize(surface: RenderSurface, spec: Canvas2DSceneSpec): void {
    this.canvas = surface.canvas;
    this.ctx = surface.canvas.getContext("2d");
    this.spec = spec;
    this.resize(surface.width, surface.height, surface.quality);
  }

  update(timeMs: number, frame: number): void {
    this.currentTimeMs = timeMs;
    this.currentFrame = frame;
  }

  resize(width: number, height: number, _quality: PreviewQuality): void {
    this.width = Math.max(64, Math.floor(width));
    this.height = Math.max(64, Math.floor(height));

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
    const unitScale = width / 1080;

    ctx.save();

    // Background (solid or linear gradient)
    if (spec.gradient) {
      const rad = (spec.gradient.angleDeg * Math.PI) / 180;
      const dx = Math.cos(rad) * (width / 2);
      const dy = Math.sin(rad) * (height / 2);
      const grad = ctx.createLinearGradient(
        width / 2 - dx,
        height / 2 - dy,
        width / 2 + dx,
        height / 2 + dy,
      );
      grad.addColorStop(0, spec.gradient.from);
      grad.addColorStop(1, spec.gradient.to);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = spec.background;
    }
    ctx.fillRect(0, 0, width, height);

    // Optional scene transition-in (first 600ms)
    const transProgress = getNormalizedProgress(this.currentTimeMs, 0, Math.min(600, spec.durationMs));
    const trans = evaluateTransitionIn(spec.transitionIn, transProgress);
    ctx.globalAlpha = trans.alpha;
    ctx.translate(width / 2 + trans.offsetXRatio * width, height / 2);
    ctx.scale(trans.scale, trans.scale);
    ctx.translate(-width / 2, -height / 2);

    // Draw scene objects in normalized [0..1] coordinates
    for (const obj of spec.objects) {
      this.renderObject(ctx, obj, width, height, unitScale, trans.alpha, spec.durationMs);
    }

    ctx.restore();
  }

  private renderObject(
    ctx: CanvasRenderingContext2D,
    obj: Canvas2DObject,
    width: number,
    height: number,
    unitScale: number,
    parentAlpha: number,
    sceneDurationMs: number,
  ): void {
    const objDuration = obj.durationMs ?? Math.max(100, sceneDurationMs - obj.startMs);
    if (this.currentTimeMs < obj.startMs || this.currentTimeMs > obj.startMs + objDuration) {
      return;
    }

    const rawProgress = getNormalizedProgress(this.currentTimeMs, obj.startMs, objDuration);
    const introProgress = Math.min(1, rawProgress * 3);
    const easedIntro = applyEasing(introProgress, obj.easing);

    ctx.save();
    const px = obj.x * width;
    let py = obj.y * height;
    let alpha = parentAlpha * obj.opacity;

    if (obj.textEffect === "slide") {
      py += (1 - easedIntro) * 80 * unitScale;
      alpha *= easedIntro;
    } else if (obj.textEffect === "reveal") {
      alpha *= easedIntro;
    }

    ctx.translate(px, py);
    ctx.rotate((obj.rotationDeg * Math.PI) / 180);
    ctx.scale(obj.scale, obj.scale);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = obj.color;
    ctx.strokeStyle = obj.color;

    if (obj.type === "rect") {
      const w = (obj.width ?? 220) * unitScale;
      const h = (obj.height ?? 12) * unitScale;
      ctx.fillRect(-w / 2, -h / 2, w, h);
    } else if (obj.type === "circle") {
      const r = (obj.radius ?? 90) * unitScale;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(2, 6 * unitScale);
      ctx.stroke();
    } else if (obj.type === "line") {
      const w = (obj.width ?? 360) * unitScale;
      ctx.lineWidth = Math.max(2, 4 * unitScale);
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0);
      ctx.lineTo(w / 2, 0);
      ctx.stroke();
    } else if (obj.type === "text" && obj.text) {
      const fontSize = Math.max(12, Math.round(obj.fontSize * unitScale));
      ctx.font = `700 ${fontSize}px ${obj.fontFamily}, ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const displayText =
        obj.textEffect === "typewriter"
          ? getTypewriterText(obj.text, Math.min(1, rawProgress * 1.4))
          : obj.text;

      if (obj.textEffect === "glitch") {
        const jitter = (pseudoNoise(this.currentFrame * 3.1) - 0.5) * 14 * unitScale;
        ctx.save();
        ctx.fillStyle = "#22d3ee";
        ctx.globalAlpha = alpha * 0.65;
        ctx.fillText(displayText, jitter, 0);
        ctx.fillStyle = "#f43f5e";
        ctx.fillText(displayText, -jitter, 0);
        ctx.restore();
      }

      ctx.fillText(displayText, 0, 0);
    }

    ctx.restore();
  }

  dispose(): void {
    this.ctx = null;
    this.canvas = null;
    this.spec = null;
  }
}

export function createCanvas2DRenderer(): Canvas2DRenderer {
  return new Canvas2DRenderer();
}
