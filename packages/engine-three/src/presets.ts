import * as THREE from "three";
import { createSeededRandom } from "./math";

export interface BuiltPresetScene {
  group: THREE.Group;
  update: (timeMs: number) => void;
  disposables: Array<{ dispose: () => void }>;
}

function createHeartGeometry(segments: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.35);
  shape.bezierCurveTo(0, 0.65, -0.55, 0.95, -0.95, 0.55);
  shape.bezierCurveTo(-1.35, 0.15, -1.0, -0.5, 0, -1.15);
  shape.bezierCurveTo(1.0, -0.5, 1.35, 0.15, 0.95, 0.55);
  shape.bezierCurveTo(0.55, 0.95, 0, 0.65, 0, 0.35);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelSegments: Math.max(2, Math.floor(segments / 6)),
    steps: 1,
    bevelSize: 0.14,
    bevelThickness: 0.16,
    curveSegments: segments,
  });
  geometry.center();
  return geometry;
}

function createParticleCloud(
  count: number,
  spread: number,
  color: string,
  seed: number,
): { points: THREE.Points; geometry: THREE.BufferGeometry; material: THREE.PointsMaterial } {
  const rng = createSeededRandom(seed);
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const radius = spread * (0.45 + rng() * 0.55);
    positions[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
    positions[i * 3 + 1] = Math.cos(phi) * radius;
    positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: new THREE.Color(color),
    size: 0.06,
    transparent: true,
    opacity: 0.85,
  });

  return { points: new THREE.Points(geometry, material), geometry, material };
}

export function buildThreePreset(
  preset: "glowing_heart" | "rose_petals" | "galaxy" | "abstract_rings",
  primaryColor: string,
  particleCount: number,
  segments: number,
): BuiltPresetScene {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  if (preset === "glowing_heart") {
    const geo = createHeartGeometry(segments);
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(primaryColor),
      emissive: new THREE.Color(primaryColor),
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.35,
    });
    const heart = new THREE.Mesh(geo, mat);
    group.add(heart);
    disposables.push(geo, mat);

    const safeCount = Math.max(0, Math.min(particleCount, 3000));
    let cloudPoints: THREE.Points | null = null;
    if (safeCount > 0) {
      const cloud = createParticleCloud(safeCount, 3.2, "#fde68a", 42);
      group.add(cloud.points);
      cloudPoints = cloud.points;
      disposables.push(cloud.geometry, cloud.material);
    }

    return {
      group,
      disposables,
      update: (timeMs: number) => {
        const t = timeMs / 1000;
        const beat = 1 + Math.sin(t * 2.8) * 0.08;
        heart.scale.setScalar(beat);
        heart.rotation.y = t * 0.65;
        if (cloudPoints) {
          cloudPoints.rotation.y = -t * 0.18;
          cloudPoints.rotation.x = t * 0.08;
        }
      },
    };
  }

  if (preset === "rose_petals") {
    const rng = createSeededRandom(99);
    const count = Math.max(18, Math.min(180, Math.floor(particleCount / 4) || 48));
    const petalGeo = new THREE.PlaneGeometry(0.28, 0.42);
    const petalMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(primaryColor),
      emissive: new THREE.Color(primaryColor),
      emissiveIntensity: 0.18,
      roughness: 0.4,
      side: THREE.DoubleSide,
    });
    disposables.push(petalGeo, petalMat);

    const petals = Array.from({ length: count }, () => {
      const mesh = new THREE.Mesh(petalGeo, petalMat);
      const baseX = (rng() - 0.5) * 4.5;
      const baseY = (rng() - 0.5) * 7.5;
      const baseZ = (rng() - 0.5) * 4.0;
      const speed = 0.45 + rng() * 0.75;
      const phase = rng() * Math.PI * 2;
      group.add(mesh);
      return { mesh, baseX, baseY, baseZ, speed, phase };
    });

    return {
      group,
      disposables,
      update: (timeMs: number) => {
        const t = timeMs / 1000;
        for (const p of petals) {
          const wrappedY = ((((p.baseY - t * p.speed + 4) % 8) + 8) % 8) - 4;
          p.mesh.position.set(
            p.baseX + Math.sin(t * p.speed + p.phase) * 0.4,
            wrappedY,
            p.baseZ + Math.cos(t * 0.6 + p.phase) * 0.25,
          );
          p.mesh.rotation.set(t * p.speed + p.phase, t * 0.9 + p.phase, p.phase);
        }
      },
    };
  }

  if (preset === "galaxy") {
    const rng = createSeededRandom(1234);
    const count = Math.max(200, Math.min(particleCount || 1200, 6000));
    const positions = new Float32Array(count * 3);
    const arms = 4;

    for (let i = 0; i < count; i++) {
      const radius = Math.pow(rng(), 0.75) * 4.2;
      const armAngle = ((i % arms) / arms) * Math.PI * 2;
      const spinAngle = radius * 1.35;
      positions[i * 3] = Math.cos(armAngle + spinAngle) * radius + (rng() - 0.5) * 0.35;
      positions[i * 3 + 1] = (rng() - 0.5) * (0.28 + radius * 0.08);
      positions[i * 3 + 2] = Math.sin(armAngle + spinAngle) * radius + (rng() - 0.5) * 0.35;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: new THREE.Color(primaryColor),
      size: 0.055,
      transparent: true,
      opacity: 0.9,
    });
    const points = new THREE.Points(geo, mat);
    group.add(points);
    disposables.push(geo, mat);

    return {
      group,
      disposables,
      update: (timeMs: number) => {
        const t = timeMs / 1000;
        points.rotation.y = t * 0.32;
        points.rotation.x = 0.48 + Math.sin(t * 0.25) * 0.08;
      },
    };
  }

  // abstract_rings
  const ringMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(primaryColor),
    emissive: new THREE.Color(primaryColor),
    emissiveIntensity: 0.28,
    metalness: 0.65,
    roughness: 0.2,
  });
  disposables.push(ringMat);

  const rings = [0.85, 1.35, 1.85].map((radius, idx) => {
    const geo = new THREE.TorusGeometry(radius, 0.06, Math.max(8, Math.floor(segments / 2)), segments * 2);
    const mesh = new THREE.Mesh(geo, ringMat);
    mesh.rotation.x = idx * 0.7;
    group.add(mesh);
    disposables.push(geo);
    return mesh;
  });

  return {
    group,
    disposables,
    update: (timeMs: number) => {
      const t = timeMs / 1000;
      rings.forEach((ring, idx) => {
        ring.rotation.x = t * (0.4 + idx * 0.18) + idx * 0.7;
        ring.rotation.y = t * (0.55 - idx * 0.12);
      });
    },
  };
}
