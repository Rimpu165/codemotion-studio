import { deterministicHash } from "./sampling";

export type AsciiPresetName =
  | "heart"
  | "lonely_figure"
  | "couple_silhouette"
  | "code_rain"
  | "custom_image";

function evaluateHeart(nx: number, ny: number, pulse: number): number {
  const x = (nx - 0.5) * (2.6 / pulse);
  const y = (0.46 - ny) * (3.1 / pulse);
  const equation = Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y;
  if (equation <= 0) {
    const rimGlow = Math.max(0.35, 1 + equation * 0.4);
    return Math.min(1, rimGlow);
  }
  // Soft outer aura
  return equation < 0.35 ? (0.35 - equation) * 0.9 : 0;
}

function evaluatePersonSilhouette(
  nx: number,
  ny: number,
  centerX: number,
  headY: number,
  shoulderY: number,
  scale: number,
): number {
  // Head circle
  const hdx = (nx - centerX) / (0.068 * scale);
  const hdy = (ny - headY) / (0.052 * scale);
  if (hdx * hdx + hdy * hdy <= 1) return 0.92;

  // Shoulders & torso taper
  const torsoTop = shoulderY;
  const torsoBottom = shoulderY + 0.3 * scale;
  if (ny >= torsoTop && ny <= torsoBottom) {
    const t = (ny - torsoTop) / (torsoBottom - torsoTop);
    const halfWidth = (0.115 * (1 - t * 0.38) + Math.sin(t * Math.PI) * 0.025) * scale;
    const dist = Math.abs(nx - centerX);
    if (dist <= halfWidth) {
      return 0.72 + (1 - dist / halfWidth) * 0.25;
    }
  }

  // Legs
  const legsBottom = torsoBottom + 0.2 * scale;
  if (ny > torsoBottom && ny <= legsBottom) {
    const leftLeg = Math.abs(nx - (centerX - 0.036 * scale)) < 0.024 * scale;
    const rightLeg = Math.abs(nx - (centerX + 0.036 * scale)) < 0.024 * scale;
    if (leftLeg || rightLeg) return 0.75;
  }

  return 0;
}

/**
 * Generates deterministic procedural brightness [0, 1] for built-in starter presets.
 */
export function generatePresetBrightness(
  preset: AsciiPresetName,
  row: number,
  col: number,
  rows: number,
  cols: number,
  timeMs: number,
  frame: number,
): number {
  const nx = (col + 0.5) / Math.max(1, cols);
  const ny = (row + 0.5) / Math.max(1, rows);
  const tSec = timeMs / 1000;

  if (preset === "heart") {
    const pulse = 1 + Math.sin(tSec * 2.8) * 0.07;
    return evaluateHeart(nx, ny, pulse);
  }

  if (preset === "couple_silhouette") {
    const sway = Math.sin(tSec * 1.1) * 0.015;
    const left = evaluatePersonSilhouette(nx, ny, 0.38 + sway, 0.34, 0.4, 0.96);
    const right = evaluatePersonSilhouette(nx, ny, 0.62 - sway, 0.36, 0.42, 0.92);
    const groundGlow = ny > 0.85 ? Math.max(0, 0.35 - Math.abs(nx - 0.5) * 0.7) : 0;
    const spark =
      deterministicHash(row, col, Math.floor(frame / 4)) > 0.985 && ny < 0.42 ? 0.65 : 0;
    return Math.min(1, Math.max(left, right, groundGlow, spark));
  }

  if (preset === "code_rain") {
    const speed = 0.25 + deterministicHash(col, 1, 7) * 0.55;
    const phase = deterministicHash(col, 2, 13);
    const head = (phase + tSec * speed) % 1.3;
    const dist = head - ny;
    if (dist >= 0 && dist < 0.32) {
      const trail = 1 - dist / 0.32;
      const shimmer = 0.65 + deterministicHash(row, col, Math.floor(frame / 2)) * 0.35;
      return trail * shimmer;
    }
    return 0;
  }

  // Default: lonely_figure standing under soft drifting rain & horizon glow.
  const figure = evaluatePersonSilhouette(nx, ny, 0.5, 0.34, 0.4, 1.0);
  const horizonDist = Math.abs(ny - 0.84);
  const horizon = horizonDist < 0.06 ? (0.06 - horizonDist) * 4.5 : 0;
  const rainSpeed = 0.45 + deterministicHash(col, 9, 3) * 0.35;
  const rainY = (deterministicHash(col, 4, 11) + tSec * rainSpeed) % 1;
  const rainDrop = Math.abs(ny - rainY) < 0.025 && deterministicHash(col, 5, 2) > 0.62 ? 0.32 : 0;
  return Math.min(1, Math.max(figure, horizon * 0.45, rainDrop));
}
