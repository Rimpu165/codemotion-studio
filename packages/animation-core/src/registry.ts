import type { SceneSpec } from "@codemotion/scene-schema";
import type { EngineType } from "@codemotion/shared";
import type { RendererFactory, SceneRenderer } from "./types";

export class EngineRegistry {
  private readonly factories = new Map<EngineType, RendererFactory<SceneSpec>>();

  register<TSpec extends SceneSpec>(
    engineType: TSpec["engine"],
    factory: RendererFactory<TSpec>,
  ): this {
    this.factories.set(engineType, factory as unknown as RendererFactory<SceneSpec>);
    return this;
  }

  has(engineType: string): engineType is EngineType {
    return this.factories.has(engineType as EngineType);
  }

  listEngines(): EngineType[] {
    return Array.from(this.factories.keys());
  }

  create(engineType: EngineType): SceneRenderer<SceneSpec> {
    const factory = this.factories.get(engineType);
    if (!factory) {
      throw new Error(`No renderer registered for engine "${engineType}"`);
    }
    return factory();
  }
}
