import type { EngineType, SceneSpecBase } from "./domain";

export interface ScenePlanRequest {
  prompt: string;
  mood?: "romantic" | "sad" | "dreamy" | "cyber" | "developer";
  preferredEngine?: EngineType;
  durationMs?: number;
  projectId?: string;
}

export interface PlannedShot {
  title: string;
  engineType: EngineType;
  durationMs: number;
  sceneSpec: SceneSpecBase & Record<string, unknown>;
}

export interface ScenePlanResponse {
  prompt: string;
  provider: string;
  model: string;
  schemaVersion: 1;
  shots: PlannedShot[];
  warnings: string[];
}
