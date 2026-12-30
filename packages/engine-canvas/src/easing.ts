import type { EasingPreset, TransitionPreset } from "@codemotion/scene-schema";

export interface NumericKeyframe {
  timeMs: number;
  value: number;
  easing?: EasingPreset;
}

export function applyEasing(t: number, preset: EasingPreset = "linear"): number {
  const x = Math.max(0, Math.min(1, t));
  switch (preset) {
    case "linear":
      return x;
    case "easeOutCubic":
      return 1 - Math.pow(1 - x, 3);
    case "easeInOutCubic":
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case "easeOutBack": {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    }
  }
}

export function interpolateKeyframes(keyframes: NumericKeyframe[], timeMs: number): number {
  if (keyframes.length === 0) return 0;
  const sorted = [...keyframes].sort((a, b) => a.timeMs - b.timeMs);
  const first = sorted[0]!;
  const last = sorted[sorted.length - 1]!;

  if (timeMs <= first.timeMs) return first.value;
  if (timeMs >= last.timeMs) return last.value;

  for (let i = 0; i < sorted.length - 1; i++) {
    const start = sorted[i]!;
    const end = sorted[i + 1]!;
    if (timeMs >= start.timeMs && timeMs <= end.timeMs) {
      const span = Math.max(1, end.timeMs - start.timeMs);
      const localT = (timeMs - start.timeMs) / span;
      const eased = applyEasing(localT, end.easing ?? start.easing ?? "linear");
      return start.value + (end.value - start.value) * eased;
    }
  }

  return last.value;
}

export interface TransitionTransform {
  alpha: number;
  offsetXRatio: number;
  scale: number;
}

/**
 * Computes deterministic transition-in transform for a scene opening (T-051).
 */
export function evaluateTransitionIn(
  preset: TransitionPreset,
  progress: number,
): TransitionTransform {
  const eased = applyEasing(progress, "easeOutCubic");
  switch (preset) {
    case "fade":
      return { alpha: eased, offsetXRatio: 0, scale: 1 };
    case "slideLeft":
      return { alpha: Math.min(1, eased * 1.2), offsetXRatio: (1 - eased) * 0.25, scale: 1 };
    case "zoomIn":
      return { alpha: eased, offsetXRatio: 0, scale: 0.85 + eased * 0.15 };
    case "none":
    default:
      return { alpha: 1, offsetXRatio: 0, scale: 1 };
  }
}

export function getTypewriterText(fullText: string, progress: number): string {
  const clamped = Math.max(0, Math.min(1, progress));
  const charCount = Math.floor(fullText.length * clamped);
  return fullText.slice(0, charCount);
}
