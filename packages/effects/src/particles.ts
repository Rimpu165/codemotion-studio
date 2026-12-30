export interface ParticlePoint {
  x: number;
  y: number;
  z: number;
}

export interface ParticleSeed extends ParticlePoint {
  vx: number;
  vy: number;
  vz: number;
  size: number;
}

export interface ParticleConfig {
  count: number;
  spread: number;
  speed: number;
  seed: number;
  minSize?: number;
  maxSize?: number;
}

export type MorphShape = "heart" | "circle" | "ring" | "grid";

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates deterministic initial particle states (T-059).
 */
export function createParticleSystem(config: ParticleConfig): ParticleSeed[] {
  const safeCount = Math.max(0, Math.min(10_000, Math.floor(config.count)));
  const minSize = config.minSize ?? 1.5;
  const maxSize = Math.max(minSize, config.maxSize ?? 4.5);
  const rng = seededRandom(config.seed);

  return Array.from({ length: safeCount }, () => ({
    x: (rng() - 0.5) * config.spread,
    y: (rng() - 0.5) * config.spread,
    z: (rng() - 0.5) * config.spread,
    vx: (rng() - 0.5) * config.speed,
    vy: (rng() - 0.5) * config.speed,
    vz: (rng() - 0.5) * config.speed,
    size: minSize + rng() * (maxSize - minSize),
  }));
}

/**
 * Evaluates a particle's deterministic wrapped position at timeMs.
 */
export function evaluateParticlesAtTime(
  particles: ParticleSeed[],
  timeMs: number,
  spread: number,
): ParticlePoint[] {
  const t = timeMs / 1000;
  const half = Math.max(0.001, spread / 2);

  const wrap = (val: number): number => {
    const range = half * 2;
    return ((((val + half) % range) + range) % range) - half;
  };

  return particles.map((p) => ({
    x: wrap(p.x + p.vx * t),
    y: wrap(p.y + p.vy * t),
    z: wrap(p.z + p.vz * t),
  }));
}

/**
 * Generates target coordinates for particle formation/morphing (T-060).
 */
export function generateShapeTargets(shape: MorphShape, count: number, radius = 1): ParticlePoint[] {
  const safeCount = Math.max(1, Math.min(10_000, Math.floor(count)));

  if (shape === "heart") {
    return Array.from({ length: safeCount }, (_, i) => {
      const t = (i / safeCount) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      return { x: (x / 16) * radius, y: (y / 16) * radius, z: 0 };
    });
  }

  if (shape === "circle") {
    return Array.from({ length: safeCount }, (_, i) => {
      const angle = (i / safeCount) * Math.PI * 2;
      const r = radius * Math.sqrt(((i * 0.6180339) % 1) || 0.1);
      return { x: Math.cos(angle) * r, y: Math.sin(angle) * r, z: 0 };
    });
  }

  if (shape === "ring") {
    return Array.from({ length: safeCount }, (_, i) => {
      const angle = (i / safeCount) * Math.PI * 2;
      return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, z: 0 };
    });
  }

  // grid
  const side = Math.ceil(Math.sqrt(safeCount));
  return Array.from({ length: safeCount }, (_, i) => {
    const row = Math.floor(i / side);
    const col = i % side;
    const denom = Math.max(1, side - 1);
    return {
      x: ((col / denom) * 2 - 1) * radius,
      y: ((row / denom) * 2 - 1) * radius,
      z: 0,
    };
  });
}

export function interpolateParticleMorph(
  from: ParticlePoint[],
  to: ParticlePoint[],
  progress: number,
): ParticlePoint[] {
  const t = Math.max(0, Math.min(1, progress));
  const eased = 1 - Math.pow(1 - t, 3);
  const length = Math.min(from.length, to.length);

  return Array.from({ length }, (_, i) => {
    const a = from[i]!;
    const b = to[i]!;
    return {
      x: a.x + (b.x - a.x) * eased,
      y: a.y + (b.y - a.y) * eased,
      z: a.z + (b.z - a.z) * eased,
    };
  });
}
