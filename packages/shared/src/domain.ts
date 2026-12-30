export const ENGINE_TYPES = ["ascii", "canvas2d", "three3d"] as const;
export type EngineType = (typeof ENGINE_TYPES)[number];

export const PROJECT_STATUSES = ["draft", "in_progress", "rendering", "ready", "archived"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const ASPECT_RATIOS = ["9:16"] as const;
export type AspectRatio = (typeof ASPECT_RATIOS)[number];

export const ASSET_TYPES = ["image", "audio", "video", "thumbnail", "export"] as const;
export type AssetType = (typeof ASSET_TYPES)[number];

export const RENDER_JOB_STATUSES = [
  "queued",
  "processing",
  "completed",
  "failed",
  "cancelled",
] as const;
export type RenderJobStatus = (typeof RENDER_JOB_STATUSES)[number];

export const AUTH_PROVIDERS = ["local", "oauth"] as const;
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];

export interface CompositionConfig {
  width: number;
  height: number;
  fps: number;
}

export const DEFAULT_COMPOSITION: Readonly<CompositionConfig> = {
  width: 1080,
  height: 1920,
  fps: 30,
};

/**
 * Minimal versioned scene specification envelope.
 * Full per-engine validation schemas will live in packages/scene-schema (M05).
 */
export interface SceneSpecBase {
  schemaVersion: 1;
  engine: EngineType;
  durationMs: number;
  composition: CompositionConfig;
  background: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  authProvider: AuthProvider;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectSettings {
  previewQuality: "low" | "medium" | "high";
  lastOpenedSceneId?: string;
}

export interface Project {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  status: ProjectStatus;
  aspectRatio: AspectRatio;
  resolution: { width: number; height: number };
  fps: number;
  durationMs: number;
  settings: ProjectSettings;
  createdAt: string;
  updatedAt: string;
}

export interface Scene {
  id: string;
  projectId: string;
  order: number;
  engineType: EngineType;
  durationMs: number;
  sceneSpec: SceneSpecBase & Record<string, unknown>;
  codeSnapshot: string;
  codeVersion: number;
  thumbnailAssetId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Asset {
  id: string;
  ownerId: string;
  type: AssetType;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  originalName: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface RenderSettings {
  preset: "draft" | "final_1080x1920";
  width: number;
  height: number;
  fps: number;
}

export interface RenderJobError {
  code: string;
  message: string;
  details?: string;
}

export interface RenderJob {
  id: string;
  projectId: string;
  ownerId: string;
  status: RenderJobStatus;
  progress: number;
  settings: RenderSettings;
  outputAssetId?: string;
  error?: RenderJobError;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExportRecord {
  id: string;
  projectId: string;
  renderJobId: string;
  storageKey: string;
  width: number;
  height: number;
  fps: number;
  durationMs: number;
  fileSizeBytes: number;
  createdAt: string;
}
