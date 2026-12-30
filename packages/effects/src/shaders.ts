export const SHADER_EFFECT_NAMES = [
  "wave",
  "distortion",
  "dissolve",
  "scanline",
  "glitch",
] as const;

export type ShaderEffectName = (typeof SHADER_EFFECT_NAMES)[number];

export interface ShaderUniformParams {
  intensity: number;
  speed: number;
  timeSeconds: number;
}

export interface SafeShaderDefinition {
  name: ShaderEffectName;
  fragmentShader: string;
  defaultIntensity: number;
  defaultSpeed: number;
}

export function clampShaderUniforms(params: ShaderUniformParams): ShaderUniformParams {
  return {
    intensity: Math.max(0, Math.min(1, Number.isFinite(params.intensity) ? params.intensity : 0)),
    speed: Math.max(0, Math.min(10, Number.isFinite(params.speed) ? params.speed : 1)),
    timeSeconds: Math.max(0, Number.isFinite(params.timeSeconds) ? params.timeSeconds : 0),
  };
}

/**
 * Strict allowlist of pre-audited GLSL fragment shaders (T-062).
 * Never accept arbitrary user/AI-generated GLSL strings.
 */
export const SAFE_SHADERS: Readonly<Record<ShaderEffectName, SafeShaderDefinition>> = {
  wave: {
    name: "wave",
    defaultIntensity: 0.35,
    defaultSpeed: 1.5,
    fragmentShader: `
      uniform sampler2D uTexture;
      uniform float uTime;
      uniform float uIntensity;
      uniform float uSpeed;
      varying vec2 vUv;
      void main() {
        vec2 uv = vUv;
        uv.x += sin(uv.y * 18.0 + uTime * uSpeed) * 0.03 * uIntensity;
        gl_FragColor = texture2D(uTexture, uv);
      }
    `.trim(),
  },
  distortion: {
    name: "distortion",
    defaultIntensity: 0.25,
    defaultSpeed: 1.0,
    fragmentShader: `
      uniform sampler2D uTexture;
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        vec2 center = vUv - 0.5;
        float dist = length(center);
        vec2 uv = vUv + normalize(center) * sin(dist * 24.0 - uTime * 3.0) * 0.025 * uIntensity;
        gl_FragColor = texture2D(uTexture, uv);
      }
    `.trim(),
  },
  dissolve: {
    name: "dissolve",
    defaultIntensity: 0.5,
    defaultSpeed: 1.0,
    fragmentShader: `
      uniform sampler2D uTexture;
      uniform float uIntensity;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec4 col = texture2D(uTexture, vUv);
        float n = hash(floor(vUv * 120.0));
        if (n < uIntensity) discard;
        gl_FragColor = col;
      }
    `.trim(),
  },
  scanline: {
    name: "scanline",
    defaultIntensity: 0.3,
    defaultSpeed: 1.0,
    fragmentShader: `
      uniform sampler2D uTexture;
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        vec4 col = texture2D(uTexture, vUv);
        float line = sin(vUv.y * 420.0 + uTime * 8.0) * 0.5 + 0.5;
        col.rgb *= 1.0 - (line * 0.35 * uIntensity);
        gl_FragColor = col;
      }
    `.trim(),
  },
  glitch: {
    name: "glitch",
    defaultIntensity: 0.4,
    defaultSpeed: 2.0,
    fragmentShader: `
      uniform sampler2D uTexture;
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        float shift = sin(floor(vUv.y * 28.0) + floor(uTime * 12.0)) * 0.02 * uIntensity;
        float r = texture2D(uTexture, vUv + vec2(shift, 0.0)).r;
        float g = texture2D(uTexture, vUv).g;
        float b = texture2D(uTexture, vUv - vec2(shift, 0.0)).b;
        gl_FragColor = vec4(r, g, b, 1.0);
      }
    `.trim(),
  },
};

export function applyVignette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  intensity = 0.55,
): void {
  const safeIntensity = Math.max(0, Math.min(1, intensity));
  const outerRadius = Math.hypot(width, height) * 0.58;
  const grad = ctx.createRadialGradient(
    width / 2,
    height / 2,
    outerRadius * 0.35,
    width / 2,
    height / 2,
    outerRadius,
  );
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, `rgba(0,0,0,${safeIntensity.toFixed(3)})`);

  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

export function applyScanlines(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  spacingPx = 4,
  opacity = 0.14,
): void {
  const safeSpacing = Math.max(2, Math.floor(spacingPx));
  const safeOpacity = Math.max(0, Math.min(0.6, opacity));

  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${safeOpacity.toFixed(3)})`;
  for (let y = 0; y < height; y += safeSpacing) {
    ctx.fillRect(0, y, width, 1);
  }
  ctx.restore();
}
