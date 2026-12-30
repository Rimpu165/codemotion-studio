import type { PreviewQuality } from "@codemotion/animation-core";

export interface QualityBudget {
  dprScale: number;
  particleRatio: number;
  segments: number;
}

/**
 * Computes deterministic GPU quality budgets so lower-end devices stay responsive (T-058 / R-003).
 */
export function getThreeQualityBudget(quality: PreviewQuality): QualityBudget {
  switch (quality) {
    case "low":
      return { dprScale: 0.5, particleRatio: 0.4, segments: 12 };
    case "medium":
      return { dprScale: 0.75, particleRatio: 0.75, segments: 24 };
    case "high":
      return { dprScale: 1, particleRatio: 1, segments: 36 };
  }
}

/**
 * Pure seeded PRNG (Mulberry32) so particle/petal coordinates match between preview and export.
 */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface CameraOrbitState {
  x: number;
  y: number;
  z: number;
}

/**
 * Deterministic spherical camera orbit at timeMs.
 */
export function computeOrbitCameraPosition(
  distance: number,
  elevationDeg: number,
  orbitSpeedDegPerSec: number,
  timeMs: number,
): CameraOrbitState {
  const azimuthRad = ((orbitSpeedDegPerSec * (timeMs / 1000)) * Math.PI) / 180;
  const elevationRad = (elevationDeg * Math.PI) / 180;
  const horiz = Math.cos(elevationRad) * distance;
  return {
    x: Math.sin(azimuthRad) * horiz,
    y: Math.sin(elevationRad) * distance,
    z: Math.cos(azimuthRad) * horiz,
  };
}
