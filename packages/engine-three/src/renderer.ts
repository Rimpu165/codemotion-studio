import type { PreviewQuality, RenderSurface, SceneRenderer } from "@codemotion/animation-core";
import type { Three3DSceneSpec } from "@codemotion/scene-schema";
import * as THREE from "three";
import { computeOrbitCameraPosition, getThreeQualityBudget } from "./math";
import { buildThreePreset, type BuiltPresetScene } from "./presets";

export class Three3DRenderer implements SceneRenderer<Three3DSceneSpec> {
  public readonly engineType = "three3d" as const;

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private preset: BuiltPresetScene | null = null;
  private spec: Three3DSceneSpec | null = null;
  private currentTimeMs = 0;

  initialize(surface: RenderSurface, spec: Three3DSceneSpec): void {
    let webgl: THREE.WebGLRenderer;
    try {
      webgl = new THREE.WebGLRenderer({
        canvas: surface.canvas,
        antialias: surface.quality !== "low",
        alpha: false,
        preserveDrawingBuffer: true,
      });
    } catch (err) {
      throw new Error(
        `WebGL unavailable in this browser/device: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const budget = getThreeQualityBudget(surface.quality);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(spec.background);

    const camera = new THREE.PerspectiveCamera(45, surface.width / Math.max(1, surface.height), 0.1, 100);
    camera.position.set(0, 1.2, spec.camera.distance);

    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
    keyLight.position.set(4, 6, 5);
    const rimLight = new THREE.PointLight(new THREE.Color(spec.primaryColor), 1.8, 18);
    rimLight.position.set(-4, -2, -3);
    scene.add(ambient, keyLight, rimLight);

    const scaledParticles = Math.round(spec.particleCount * budget.particleRatio);
    const builtPreset = buildThreePreset(
      spec.preset,
      spec.primaryColor,
      scaledParticles,
      budget.segments,
    );
    scene.add(builtPreset.group);

    this.renderer = webgl;
    this.scene = scene;
    this.camera = camera;
    this.preset = builtPreset;
    this.spec = spec;

    this.resize(surface.width, surface.height, surface.quality);
  }

  update(timeMs: number, _frame: number): void {
    this.currentTimeMs = timeMs;
    if (!this.preset || !this.camera || !this.spec) return;

    this.preset.update(timeMs);
    const pos = computeOrbitCameraPosition(
      this.spec.camera.distance,
      this.spec.camera.elevationDeg,
      this.spec.camera.orbitSpeedDegPerSec,
      timeMs,
    );
    this.camera.position.set(pos.x, pos.y, pos.z);
    this.camera.lookAt(0, 0, 0);
  }

  resize(width: number, height: number, quality: PreviewQuality): void {
    if (!this.renderer || !this.camera) return;

    const safeW = Math.max(64, Math.floor(width));
    const safeH = Math.max(64, Math.floor(height));
    const budget = getThreeQualityBudget(quality);

    this.renderer.setPixelRatio(Math.max(0.5, budget.dprScale));
    this.renderer.setSize(safeW, safeH, false);
    this.camera.aspect = safeW / safeH;
    this.camera.updateProjectionMatrix();
  }

  render(): void {
    if (!this.renderer || !this.scene || !this.camera) return;
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    if (this.preset) {
      for (const item of this.preset.disposables) {
        item.dispose();
      }
      this.preset = null;
    }

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }

    this.scene = null;
    this.camera = null;
    this.spec = null;
    this.currentTimeMs = 0;
  }
}

export function createThree3DRenderer(): Three3DRenderer {
  return new Three3DRenderer();
}
