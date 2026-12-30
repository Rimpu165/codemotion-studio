import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

async function run() {
  const { createDefaultSceneSpec } = require("../packages/shared/dist");
  const { validateSceneSpec } = require("../packages/scene-schema/dist");
  const { clampTimeMs, msToFrame, frameToMs, getTotalFrames, EngineRegistry, ScenePlayer } =
    require("../packages/animation-core/dist");
  const { rgbToLuminance, applyToneControls, brightnessToChar, generatePresetBrightness } =
    require("../packages/engine-ascii/dist");
  const { applyEasing, interpolateKeyframes, evaluateTransitionIn, getTypewriterText } =
    require("../packages/engine-canvas/dist");
  const { getThreeQualityBudget, computeOrbitCameraPosition, buildThreePreset } =
    require("../packages/engine-three/dist");
  const { createParticleSystem, generateShapeTargets, SAFE_SHADERS, selectQualityFallback } =
    require("../packages/effects/dist");
  const { buildFfmpegArgs } = require("../apps/renderer/dist/ffmpeg");
  const { hashPassword, verifyPassword, createSessionToken, parseCookieHeader } =
    require("../apps/api/dist/utils/auth");
  const { assertOwnership } = require("../apps/api/dist/middleware/auth");
  const { parseObjectId } = require("../apps/api/dist/utils/objectId");
  const { LocalScenePlanner } = require("../apps/api/dist/services/ai/provider");
  const { createApp } = require("../apps/api/dist/app");

  // 1. Scene schema allowlist & default factories
  for (const engine of ["ascii", "canvas2d", "three3d"]) {
    const res = validateSceneSpec(createDefaultSceneSpec(engine, 5000));
    assert.equal(res.ok, true, `default ${engine} spec must pass validation`);
  }
  assert.equal(validateSceneSpec({ engine: "js_eval", schemaVersion: 1 }).ok, false);
  assert.equal(
    validateSceneSpec({ ...createDefaultSceneSpec("ascii", 5000), evil: true }).ok,
    false,
  );

  // 2. Animation runtime & cleanup
  assert.equal(clampTimeMs(-1, 5000), 0);
  assert.equal(clampTimeMs(9999, 5000), 5000);
  assert.equal(msToFrame(1000, 30), 30);
  assert.equal(frameToMs(30, 30), 1000);
  assert.equal(getTotalFrames(5000, 30), 150);

  let disposed = 0;
  const reg = new EngineRegistry();
  reg.register("ascii", () => ({
    engineType: "ascii",
    initialize() {},
    update() {},
    render() {},
    resize() {},
    dispose() {
      disposed += 1;
    },
  }));
  const player = new ScenePlayer(reg);
  await player.load(createDefaultSceneSpec("ascii", 5000), {
    canvas: {},
    width: 540,
    height: 960,
    quality: "medium",
  });
  player.dispose();
  assert.equal(disposed, 1);

  // 3. Engines (ASCII, Canvas2D, Three.js, Effects)
  assert.equal(rgbToLuminance(0, 0, 0), 0);
  assert.ok(Math.abs(rgbToLuminance(255, 255, 255) - 1) < 1e-6);
  assert.equal(applyToneControls(0.01, { contrast: 1, threshold: 0.2, invert: false }), 0);
  assert.equal(brightnessToChar(1, " .:#@"), "@");
  assert.equal(
    generatePresetBrightness("lonely_figure", 15, 10, 30, 20, 1000, 30),
    generatePresetBrightness("lonely_figure", 15, 10, 30, 20, 1000, 30),
  );
  assert.equal(applyEasing(1, "easeOutCubic"), 1);
  assert.equal(interpolateKeyframes([{ timeMs: 0, value: 0 }, { timeMs: 1000, value: 100 }], 500), 50);
  assert.equal(evaluateTransitionIn("fade", 0).alpha, 0);
  assert.equal(getTypewriterText("code", 0.5), "co");
  assert.ok(getThreeQualityBudget("low").particleRatio < getThreeQualityBudget("high").particleRatio);
  assert.ok(Math.abs(computeOrbitCameraPosition(6, 0, 90, 1000).x - 6) < 1e-6);
  const heart = buildThreePreset("glowing_heart", "#F43F5E", 200, 12);
  heart.update(500);
  heart.disposables.forEach((d) => d.dispose());
  assert.equal(createParticleSystem({ count: 20, spread: 4, speed: 1, seed: 1 }).length, 20);
  assert.equal(generateShapeTargets("heart", 20).length, 20);
  assert.ok(SAFE_SHADERS.wave.fragmentShader.includes("uTime"));
  assert.equal(selectQualityFallback(12, "high"), "medium");

  // 4. FFmpeg safe array args (M14)
  const ffArgs = buildFfmpegArgs({
    framePattern: "frame_%05d.png",
    fps: 30,
    width: 1080,
    height: 1920,
    outputPath: "out.mp4",
    audioPath: "music.mp3",
  });
  assert.ok(Array.isArray(ffArgs) && ffArgs.includes("libx264") && ffArgs.includes("aac"));

  // 5. Auth crypto & ownership (M02/M17)
  const hash = await hashPassword("strongpass123");
  assert.equal(await verifyPassword("strongpass123", hash), true);
  assert.equal(await verifyPassword("wrong", hash), false);
  assert.ok(createSessionToken().rawToken.length >= 32);
  assert.equal(parseCookieHeader("cm_session=abc%3D1").cm_session, "abc=1");
  assert.throws(() => assertOwnership("ownerA", "ownerB"), { statusCode: 403 });
  assert.throws(() => parseObjectId("bad-id"), { statusCode: 400 });

  // 6. AI Planner (M10)
  const plan = await new LocalScenePlanner().plan({ prompt: "lonely ASCII git merge" });
  assert.equal(plan.shots.length, 2);

  // 7. API route security smoke checks
  const server = createApp().listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const guarded = [
      ["GET", "/api/auth/me"],
      ["GET", "/api/projects"],
      ["POST", "/api/ai/scene-plan"],
      ["GET", "/api/assets"],
      ["POST", "/api/projects/507f1f77bcf86cd799439011/render"],
      ["GET", "/api/projects/507f1f77bcf86cd799439011/exports"],
    ];
    for (const [method, path] of guarded) {
      const r = await fetch(base + path, { method });
      assert.equal(r.status, 401, `${method} ${path} must return 401 unauthenticated`);
    }
    const live = await fetch(base + "/api/health/live");
    assert.equal(live.status, 200);
    console.log("ALL_CODEMOTION_TESTS_PASSED", { guardedRoutes: guarded.length });
  } finally {
    server.close();
    process.exit(0);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
