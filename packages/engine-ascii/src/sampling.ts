export interface BrightnessSampleOptions {
  contrast: number;
  threshold: number;
  invert: boolean;
}

export interface GridDimensions {
  cols: number;
  rows: number;
}

export const DEFAULT_ASCII_RAMP = " .:-=+*#%@";

/**
 * Perceptual luminance (Rec. 709) normalized to [0, 1].
 */
export function rgbToLuminance(r: number, g: number, b: number): number {
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return Math.max(0, Math.min(1, lum));
}

export function applyToneControls(rawBrightness: number, options: BrightnessSampleOptions): number {
  const clamped = Math.max(0, Math.min(1, rawBrightness));
  const contrasted = (clamped - 0.5) * options.contrast + 0.5;
  const bounded = Math.max(0, Math.min(1, contrasted));
  const adjusted = options.invert ? 1 - bounded : bounded;

  if (adjusted < options.threshold) {
    return 0;
  }

  return adjusted;
}

export function brightnessToChar(brightness: number, ramp: string = DEFAULT_ASCII_RAMP): string {
  const safeRamp = ramp.length > 0 ? ramp : DEFAULT_ASCII_RAMP;
  const clamped = Math.max(0, Math.min(1, brightness));
  const index = Math.min(safeRamp.length - 1, Math.floor(clamped * safeRamp.length));
  return safeRamp[index] ?? " ";
}

/**
 * Samples an RGBA ImageData buffer onto a rows x cols brightness grid in [0, 1].
 */
export function sampleRgbaBufferToGrid(
  data: Uint8ClampedArray,
  sourceWidth: number,
  sourceHeight: number,
  grid: GridDimensions,
  options: BrightnessSampleOptions,
): Float32Array {
  const output = new Float32Array(grid.rows * grid.cols);
  if (sourceWidth <= 0 || sourceHeight <= 0 || grid.rows <= 0 || grid.cols <= 0) {
    return output;
  }

  const stepX = sourceWidth / grid.cols;
  const stepY = sourceHeight / grid.rows;

  for (let row = 0; row < grid.rows; row++) {
    const srcY = Math.min(sourceHeight - 1, Math.floor((row + 0.5) * stepY));
    for (let col = 0; col < grid.cols; col++) {
      const srcX = Math.min(sourceWidth - 1, Math.floor((col + 0.5) * stepX));
      const pixelIndex = (srcY * sourceWidth + srcX) * 4;
      const r = data[pixelIndex] ?? 0;
      const g = data[pixelIndex + 1] ?? 0;
      const b = data[pixelIndex + 2] ?? 0;
      const a = (data[pixelIndex + 3] ?? 255) / 255;

      const luminance = rgbToLuminance(r, g, b) * a;
      output[row * grid.cols + col] = applyToneControls(luminance, options);
    }
  }

  return output;
}

/**
 * Pure deterministic hash returning [0, 1) — guarantees repeatable preview & export renders.
 */
export function deterministicHash(a: number, b: number, c: number): number {
  let n = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
