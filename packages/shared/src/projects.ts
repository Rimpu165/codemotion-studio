import {
  DEFAULT_COMPOSITION,
  type AspectRatio,
  type EngineType,
  type Project,
  type ProjectSettings,
  type ProjectStatus,
  type Scene,
  type SceneSpecBase,
} from "./domain";

export interface CreateProjectRequest {
  title: string;
  description?: string;
  aspectRatio?: AspectRatio;
  fps?: number;
  width?: number;
  height?: number;
}

export interface UpdateProjectRequest {
  title?: string;
  description?: string;
  status?: ProjectStatus;
  fps?: number;
  settings?: Partial<ProjectSettings>;
}

export interface ProjectWithScenesResponse {
  project: Project;
  scenes: Scene[];
}

export interface CreateSceneRequest {
  engineType: EngineType;
  durationMs?: number;
  sceneSpec?: SceneSpecBase & Record<string, unknown>;
  codeSnapshot?: string;
}

export interface UpdateSceneRequest {
  engineType?: EngineType;
  durationMs?: number;
  sceneSpec?: SceneSpecBase & Record<string, unknown>;
  codeSnapshot?: string;
}

export interface ReorderScenesRequest {
  /** Complete list of scene IDs belonging to the project in their new order. */
  orderedSceneIds: string[];
}

export function createDefaultSceneSpec(
  engineType: EngineType,
  durationMs = 5000,
): SceneSpecBase & Record<string, unknown> {
  return {
    schemaVersion: 1,
    engine: engineType,
    durationMs,
    composition: { ...DEFAULT_COMPOSITION },
    background: "#000000",
  };
}
