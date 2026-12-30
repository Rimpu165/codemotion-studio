import type { SceneSpec } from "@codemotion/scene-schema";
import type { EngineType } from "@codemotion/shared";
import type { PreviewQuality } from "./time";

export interface RenderSurface {
  width: number;
  height: number;
  canvas: HTMLCanvasElement;
  quality: PreviewQuality;
}

/**
 * Deterministic renderer contract shared between Studio preview (M06–M08)
 * and background video export (M14).
 */
export interface SceneRenderer<TSpec extends SceneSpec = SceneSpec> {
  readonly engineType: EngineType;
  initialize(surface: RenderSurface, spec: TSpec): void | Promise<void>;
  update(timeMs: number, frame: number): void;
  render(): void;
  resize(width: number, height: number, quality: PreviewQuality): void;
  dispose(): void;
}

export type RendererFactory<TSpec extends SceneSpec = SceneSpec> = () => SceneRenderer<TSpec>;
