import { ALLOWED_EFFECT_TYPES, TRANSITION_PRESETS } from "@codemotion/scene-schema";
import { ENGINE_TYPES } from "@codemotion/shared";

/**
 * Strict allowlist fed to the AI model (T-067 / R-005).
 * Only capabilities listed here can be generated or rendered.
 */
export const CAPABILITY_CATALOGUE = {
  schemaVersion: 1,
  engines: ENGINE_TYPES,
  asciiPresets: ["lonely_figure", "heart", "couple_silhouette", "code_rain"] as const,
  threePresets: ["glowing_heart", "rose_petals", "galaxy", "abstract_rings"] as const,
  effects: ALLOWED_EFFECT_TYPES,
  transitions: TRANSITION_PRESETS,
  canvasObjectTypes: ["text", "rect", "circle", "line"] as const,
  composition: { width: 1080, height: 1920, fps: 30 },
};

export const UNSUPPORTED_HINT_WORDS = ["photorealistic", "anime", "4k", "real human", "movie clip"];
