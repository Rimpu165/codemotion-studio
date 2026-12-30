import { validateSceneSpec, type SceneSpec } from "@codemotion/scene-schema";
import type { EngineRegistry } from "./registry";
import { clampTimeMs, frameToMs, msToFrame, type PreviewQuality } from "./time";
import type { RenderSurface, SceneRenderer } from "./types";

export interface ScenePlayerState {
  currentTimeMs: number;
  currentFrame: number;
  durationMs: number;
  fps: number;
  engineType: SceneSpec["engine"] | null;
}

/**
 * Coordinates a single active SceneRenderer with deterministic frame/time seeking
 * and guaranteed cleanup on engine switches or unmount.
 */
export class ScenePlayer {
  private renderer: SceneRenderer<SceneSpec> | null = null;
  private activeSpec: SceneSpec | null = null;
  private activeSurface: RenderSurface | null = null;
  private currentTimeMs = 0;
  private currentFrame = 0;

  constructor(private readonly registry: EngineRegistry) {}

  async load(rawSpec: unknown, surface: RenderSurface): Promise<SceneSpec> {
    const validation = validateSceneSpec(rawSpec);
    if (!validation.ok) {
      const summary = validation.issues.map((i) => `${i.path}: ${i.message}`).join("; ");
      throw new Error(`Invalid SceneSpec: ${summary}`);
    }

    const spec = validation.spec;
    this.dispose();

    const renderer = this.registry.create(spec.engine);
    await renderer.initialize(surface, spec);

    this.renderer = renderer;
    this.activeSpec = spec;
    this.activeSurface = { ...surface };
    this.currentTimeMs = 0;
    this.currentFrame = 0;

    this.renderer.update(0, 0);
    this.renderer.render();
    return spec;
  }

  seekToTime(timeMs: number): void {
    if (!this.renderer || !this.activeSpec) return;

    const clamped = clampTimeMs(timeMs, this.activeSpec.durationMs);
    const frame = msToFrame(clamped, this.activeSpec.composition.fps);
    this.currentTimeMs = clamped;
    this.currentFrame = frame;

    this.renderer.update(clamped, frame);
    this.renderer.render();
  }

  seekToFrame(frame: number): void {
    if (!this.activeSpec) return;
    this.seekToTime(frameToMs(frame, this.activeSpec.composition.fps));
  }

  /**
   * Fixed-timestamp hook used by headless frame export (M14).
   */
  renderAtFrame(frame: number): { timeMs: number; frame: number } {
    this.seekToFrame(frame);
    return { timeMs: this.currentTimeMs, frame: this.currentFrame };
  }

  resize(width: number, height: number, quality?: PreviewQuality): void {
    if (!this.renderer || !this.activeSurface) return;
    const nextQuality = quality ?? this.activeSurface.quality;
    this.activeSurface = { ...this.activeSurface, width, height, quality: nextQuality };
    this.renderer.resize(width, height, nextQuality);
    this.renderer.render();
  }

  getState(): ScenePlayerState {
    return {
      currentTimeMs: this.currentTimeMs,
      currentFrame: this.currentFrame,
      durationMs: this.activeSpec?.durationMs ?? 0,
      fps: this.activeSpec?.composition.fps ?? 30,
      engineType: this.activeSpec?.engine ?? null,
    };
  }

  dispose(): void {
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    this.activeSpec = null;
    this.activeSurface = null;
    this.currentTimeMs = 0;
    this.currentFrame = 0;
  }
}
