import { z } from "zod";

const hexColorSchema = z
  .string()
  .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/, "Must be a valid hex color");

export const compositionSchema = z
  .object({
    width: z.number().int().min(100).max(4096),
    height: z.number().int().min(100).max(4096),
    fps: z.number().int().min(1).max(60),
  })
  .strict();

export const ALLOWED_EFFECT_TYPES = [
  "fadeIn",
  "fadeOut",
  "flicker",
  "wave",
  "drift",
  "reveal",
  "glow",
  "glitch",
] as const;

export const effectSchema = z
  .object({
    type: z.enum(ALLOWED_EFFECT_TYPES),
    startMs: z.number().int().min(0),
    durationMs: z.number().int().min(50).max(120_000),
    intensity: z.number().min(0).max(1).default(0.5),
  })
  .strict();

export const textOverlaySchema = z
  .object({
    type: z.literal("text"),
    text: z.string().min(1).max(200),
    startMs: z.number().int().min(0),
    durationMs: z.number().int().min(50).max(120_000),
    style: z
      .object({
        color: hexColorSchema.default("#F4D35E"),
        fontSize: z.number().min(12).max(240).default(64),
        fontFamily: z.string().min(1).max(80).default("monospace"),
        x: z.number().min(0).max(1).default(0.5),
        y: z.number().min(0).max(1).default(0.5),
      })
      .strict()
      .default({}),
  })
  .strict();

const baseFields = {
  schemaVersion: z.literal(1),
  durationMs: z.number().int().min(100).max(120_000),
  composition: compositionSchema,
  background: hexColorSchema.default("#000000"),
  overlays: z.array(textOverlaySchema).max(32).default([]),
  effects: z.array(effectSchema).max(24).default([]),
};

export const asciiConfigSchema = z
  .object({
    characters: z.string().min(2).max(64).default(" .:-=+*#%@"),
    contrast: z.number().min(0.2).max(4).default(1.2),
    threshold: z.number().min(0).max(1).default(0.05),
    cellSize: z.number().int().min(4).max(48).default(12),
    invert: z.boolean().default(false),
    color: hexColorSchema.default("#E4E4E7"),
    preset: z
      .enum(["heart", "lonely_figure", "couple_silhouette", "code_rain", "custom_image"])
      .default("lonely_figure"),
  })
  .strict();

export const asciiSourceSchema = z
  .discriminatedUnion("type", [
    z.object({ type: z.literal("preset"), preset: z.string().min(1).max(64) }).strict(),
    z.object({ type: z.literal("imageAsset"), assetId: z.string().min(1).max(128) }).strict(),
  ])
  .optional();

export const asciiSceneSpecSchema = z
  .object({
    ...baseFields,
    engine: z.literal("ascii"),
    source: asciiSourceSchema,
    ascii: asciiConfigSchema.default({}),
  })
  .strict();

export const EASING_PRESETS = [
  "linear",
  "easeOutCubic",
  "easeInOutCubic",
  "easeOutBack",
] as const;

export const TEXT_EFFECT_TYPES = ["none", "typewriter", "reveal", "glitch", "slide"] as const;

export const TRANSITION_PRESETS = ["none", "fade", "slideLeft", "zoomIn"] as const;

export const canvas2dShapeSchema = z
  .object({
    id: z.string().min(1).max(64),
    type: z.enum(["text", "rect", "circle", "line"]),
    x: z.number().min(-2).max(2).default(0.5),
    y: z.number().min(-2).max(2).default(0.5),
    scale: z.number().min(0.01).max(20).default(1),
    rotationDeg: z.number().min(-3600).max(3600).default(0),
    opacity: z.number().min(0).max(1).default(1),
    color: hexColorSchema.default("#FFFFFF"),
    text: z.string().max(200).optional(),
    fontSize: z.number().min(12).max(240).default(56),
    fontFamily: z.string().min(1).max(80).default("monospace"),
    textEffect: z.enum(TEXT_EFFECT_TYPES).default("none"),
    easing: z.enum(EASING_PRESETS).default("easeOutCubic"),
    startMs: z.number().int().min(0).default(0),
    durationMs: z.number().int().min(50).max(120_000).optional(),
    width: z.number().min(0).max(4096).optional(),
    height: z.number().min(0).max(4096).optional(),
    radius: z.number().min(0).max(2048).optional(),
  })
  .strict();

export const canvas2dSceneSpecSchema = z
  .object({
    ...baseFields,
    engine: z.literal("canvas2d"),
    gradient: z
      .object({
        from: hexColorSchema,
        to: hexColorSchema,
        angleDeg: z.number().min(0).max(360).default(180),
      })
      .strict()
      .optional(),
    transitionIn: z.enum(TRANSITION_PRESETS).default("none"),
    objects: z.array(canvas2dShapeSchema).max(64).default([]),
  })
  .strict();

export const three3dSceneSpecSchema = z
  .object({
    ...baseFields,
    engine: z.literal("three3d"),
    preset: z.enum(["glowing_heart", "rose_petals", "galaxy", "abstract_rings"]).default("glowing_heart"),
    camera: z
      .object({
        distance: z.number().min(1).max(50).default(6),
        elevationDeg: z.number().min(-89).max(89).default(12),
        orbitSpeedDegPerSec: z.number().min(-360).max(360).default(18),
      })
      .strict()
      .default({}),
    primaryColor: hexColorSchema.default("#F43F5E"),
    particleCount: z.number().int().min(0).max(10_000).default(600),
  })
  .strict();

export const sceneSpecSchema = z.discriminatedUnion("engine", [
  asciiSceneSpecSchema,
  canvas2dSceneSpecSchema,
  three3dSceneSpecSchema,
]);

export type AsciiSceneSpec = z.infer<typeof asciiSceneSpecSchema>;
export type Canvas2DSceneSpec = z.infer<typeof canvas2dSceneSpecSchema>;
export type Three3DSceneSpec = z.infer<typeof three3dSceneSpecSchema>;
export type SceneSpec = z.infer<typeof sceneSpecSchema>;
export type SceneEffect = z.infer<typeof effectSchema>;
export type TextOverlay = z.infer<typeof textOverlaySchema>;
export type EffectType = (typeof ALLOWED_EFFECT_TYPES)[number];
export type EasingPreset = (typeof EASING_PRESETS)[number];
export type TextEffectType = (typeof TEXT_EFFECT_TYPES)[number];
export type TransitionPreset = (typeof TRANSITION_PRESETS)[number];
export type Canvas2DObject = z.infer<typeof canvas2dShapeSchema>;
