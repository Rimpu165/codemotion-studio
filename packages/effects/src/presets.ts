import type { PreviewQuality } from "@codemotion/animation-core";
import type { EngineType } from "@codemotion/shared";
import type { ShaderEffectName } from "./shaders";

export const MOOD_NAMES = ["romantic", "sad", "dreamy", "cyber", "developer"] as const;
export type MoodName = (typeof MOOD_NAMES)[number];

export interface MoodPreset {
  name: MoodName;
  background: string;
  primaryColor: string;
  accentColor: string;
  recommendedEngine: EngineType;
  shaderEffects: ShaderEffectName[];
  vignetteIntensity: number;
}

export const MOOD_PRESETS: Readonly<Record<MoodName, MoodPreset>> = {
  romantic: {
    name: "romantic",
    background: "#0d060a",
    primaryColor: "#F43F5E",
    accentColor: "#FDE68A",
    recommendedEngine: "three3d",
    shaderEffects: ["wave"],
    vignetteIntensity: 0.5,
  },
  sad: {
    name: "sad",
    background: "#05060a",
    primaryColor: "#CBD5E1",
    accentColor: "#94A3B8",
    recommendedEngine: "ascii",
    shaderEffects: ["scanline"],
    vignetteIntensity: 0.65,
  },
  dreamy: {
    name: "dreamy",
    background: "#0b0720",
    primaryColor: "#A78BFA",
    accentColor: "#67E8F9",
    recommendedEngine: "three3d",
    shaderEffects: ["distortion", "wave"],
    vignetteIntensity: 0.4,
  },
  cyber: {
    name: "cyber",
    background: "#04070d",
    primaryColor: "#22D3EE",
    accentColor: "#F43F5E",
    recommendedEngine: "canvas2d",
    shaderEffects: ["glitch", "scanline"],
    vignetteIntensity: 0.55,
  },
  developer: {
    name: "developer",
    background: "#000000",
    primaryColor: "#E4E4E7",
    accentColor: "#F4D35E",
    recommendedEngine: "ascii",
    shaderEffects: ["scanline"],
    vignetteIntensity: 0.45,
  },
};

/**
 * Automatic GPU quality fallback helper (T-064 / R-003).
 * Steps down quality when measured FPS drops below threshold.
 */
export function selectQualityFallback(
  measuredFps: number,
  currentQuality: PreviewQuality,
  minHealthyFps = 22,
): PreviewQuality {
  if (!Number.isFinite(measuredFps) || measuredFps >= minHealthyFps) {
    return currentQuality;
  }

  if (currentQuality === "high") return "medium";
  if (currentQuality === "medium") return "low";
  return "low";
}
