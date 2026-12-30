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
  if (engineType === "ascii") {
    return {
      schemaVersion: 1,
      engine: "ascii",
      durationMs,
      composition: { ...DEFAULT_COMPOSITION },
      background: "#000000",
      ascii: {
        characters: " .:-=+*#%@",
        contrast: 1.25,
        threshold: 0.05,
        cellSize: 10,
        invert: false,
        color: "#E4E4E7",
        preset: "lonely_figure",
      },
      overlays: [
        {
          type: "text",
          text: "git merge",
          startMs: Math.min(1200, Math.floor(durationMs * 0.2)),
          durationMs: Math.max(1000, Math.floor(durationMs * 0.55)),
          style: {
            color: "#F4D35E",
            fontSize: 84,
            fontFamily: "monospace",
            x: 0.5,
            y: 0.72,
          },
        },
      ],
      effects: [
        { type: "fadeIn", startMs: 0, durationMs: 800, intensity: 1 },
        { type: "flicker", startMs: 800, durationMs: Math.max(500, durationMs - 800), intensity: 0.25 },
      ],
    };
  }

  return {
    schemaVersion: 1,
    engine: engineType,
    durationMs,
    composition: { ...DEFAULT_COMPOSITION },
    background: "#000000",
  };
}
