import { validateSceneSpec } from "@codemotion/scene-schema";
import {
  DEFAULT_COMPOSITION,
  type EngineType,
  type PlannedShot,
  type ScenePlanRequest,
  type ScenePlanResponse,
  type SceneSpecBase,
} from "@codemotion/shared";
import { config } from "../../config/env";
import { CAPABILITY_CATALOGUE, UNSUPPORTED_HINT_WORDS } from "./catalogue";

const MOOD_COLORS = {
  romantic: { bg: "#0d060a", primary: "#F43F5E", accent: "#FDE68A" },
  sad: { bg: "#05060a", primary: "#CBD5E1", accent: "#94A3B8" },
  dreamy: { bg: "#0b0720", primary: "#A78BFA", accent: "#67E8F9" },
  cyber: { bg: "#04070d", primary: "#22D3EE", accent: "#F43F5E" },
  developer: { bg: "#000000", primary: "#E4E4E7", accent: "#F4D35E" },
} as const;

export interface ScenePlanProvider {
  readonly name: string;
  readonly model: string;
  plan(input: ScenePlanRequest): Promise<ScenePlanResponse>;
}

function extractOverlayText(prompt: string): string {
  const quoted = prompt.match(/["']([^"']{2,40})["']/);
  if (quoted?.[1]) return quoted[1].trim();
  if (/git\s+merge/i.test(prompt)) return "git merge";
  if (/heart/i.test(prompt)) return "still beating";
  if (/galaxy|moon/i.test(prompt)) return "lost in orbit";
  if (/code|dev|bug/i.test(prompt)) return "while (alive)";
  return "code in motion";
}

function detectAsciiPreset(
  prompt: string,
): "lonely_figure" | "heart" | "couple_silhouette" | "code_rain" {
  if (/couple|two|together|merge/i.test(prompt)) return "couple_silhouette";
  if (/heart|love/i.test(prompt)) return "heart";
  if (/rain|matrix|code/i.test(prompt)) return "code_rain";
  return "lonely_figure";
}

function detectThreePreset(
  prompt: string,
): "glowing_heart" | "rose_petals" | "galaxy" | "abstract_rings" {
  if (/petal|rose/i.test(prompt)) return "rose_petals";
  if (/galaxy|star|space|moon/i.test(prompt)) return "galaxy";
  if (/ring|abstract|torus/i.test(prompt)) return "abstract_rings";
  return "glowing_heart";
}

function detectEngine(input: ScenePlanRequest): EngineType {
  if (input.preferredEngine) return input.preferredEngine;
  const p = input.prompt.toLowerCase();
  if (/ascii|terminal|character|silhouette|git/.test(p)) return "ascii";
  if (/3d|three|heart|petal|galaxy|ring|orbit/.test(p)) return "three3d";
  if (/typography|text|caption|typewriter|glitch|quote/.test(p)) return "canvas2d";
  if (input.mood === "romantic" || input.mood === "dreamy") return "three3d";
  if (input.mood === "cyber") return "canvas2d";
  return "ascii";
}

function detectUnsupportedWarnings(prompt: string): string[] {
  const lower = prompt.toLowerCase();
  const warnings: string[] = [];
  for (const word of UNSUPPORTED_HINT_WORDS) {
    if (lower.includes(word)) {
      warnings.push(
        `"${word}" is outside pure code-driven MVP engines; generated a supported stylized approximation.`,
      );
    }
  }
  return warnings;
}

/**
 * Deterministic, zero-key planner used in local dev and as a safe fallback
 * when an external LLM returns invalid JSON or unsupported features (T-066 / T-069).
 */
export class LocalScenePlanner implements ScenePlanProvider {
  public readonly name = "local-deterministic";
  public readonly model = "rule-planner-v1";

  async plan(input: ScenePlanRequest): Promise<ScenePlanResponse> {
    const totalMs = Math.max(3000, Math.min(30_000, input.durationMs ?? 12_000));
    const mood = input.mood ?? "developer";
    const colors = MOOD_COLORS[mood];
    const primaryEngine = detectEngine(input);
    const overlayText = extractOverlayText(input.prompt);
    const warnings = detectUnsupportedWarnings(input.prompt);

    const shot1Ms = Math.round(totalMs * 0.55);
    const shot2Ms = Math.max(2000, totalMs - shot1Ms);

    const rawShots: PlannedShot[] = [];

    if (primaryEngine === "ascii") {
      rawShots.push({
        title: "ASCII Opening",
        engineType: "ascii",
        durationMs: shot1Ms,
        sceneSpec: {
          schemaVersion: 1,
          engine: "ascii",
          durationMs: shot1Ms,
          composition: { ...DEFAULT_COMPOSITION },
          background: colors.bg,
          ascii: {
            characters: " .:-=+*#%@",
            contrast: 1.25,
            threshold: 0.05,
            cellSize: 10,
            invert: false,
            color: colors.primary,
            preset: detectAsciiPreset(input.prompt),
          },
          overlays: [
            {
              type: "text",
              text: overlayText,
              startMs: Math.round(shot1Ms * 0.2),
              durationMs: Math.round(shot1Ms * 0.65),
              style: {
                color: colors.accent,
                fontSize: 80,
                fontFamily: "monospace",
                x: 0.5,
                y: 0.72,
              },
            },
          ],
          effects: [
            { type: "fadeIn", startMs: 0, durationMs: 700, intensity: 1 },
            { type: "flicker", startMs: 700, durationMs: Math.max(500, shot1Ms - 700), intensity: 0.22 },
          ],
        },
      });
    } else if (primaryEngine === "three3d") {
      rawShots.push({
        title: "3D Hero Scene",
        engineType: "three3d",
        durationMs: shot1Ms,
        sceneSpec: {
          schemaVersion: 1,
          engine: "three3d",
          durationMs: shot1Ms,
          composition: { ...DEFAULT_COMPOSITION },
          background: colors.bg,
          preset: detectThreePreset(input.prompt),
          camera: {
            distance: 6,
            elevationDeg: 10,
            orbitSpeedDegPerSec: 22,
          },
          primaryColor: colors.primary,
          particleCount: 700,
        },
      });
    } else {
      rawShots.push({
        title: "Kinetic Typography",
        engineType: "canvas2d",
        durationMs: shot1Ms,
        sceneSpec: {
          schemaVersion: 1,
          engine: "canvas2d",
          durationMs: shot1Ms,
          composition: { ...DEFAULT_COMPOSITION },
          background: colors.bg,
          gradient: { from: colors.bg, to: "#18181b", angleDeg: 180 },
          transitionIn: "fade",
          objects: [
            {
              id: "main-text",
              type: "text",
              x: 0.5,
              y: 0.45,
              scale: 1,
              rotationDeg: 0,
              opacity: 1,
              color: colors.accent,
              text: overlayText,
              fontSize: 78,
              fontFamily: "monospace",
              textEffect: "typewriter",
              easing: "easeOutCubic",
              startMs: 150,
            },
          ],
        },
      });
    }

    // Add a cohesive closing kinetic typography shot
    rawShots.push({
      title: "Closing Caption",
      engineType: "canvas2d",
      durationMs: shot2Ms,
      sceneSpec: {
        schemaVersion: 1,
        engine: "canvas2d",
        durationMs: shot2Ms,
        composition: { ...DEFAULT_COMPOSITION },
        background: colors.bg,
        gradient: { from: colors.bg, to: "#0f172a", angleDeg: 180 },
        transitionIn: "slideLeft",
        objects: [
          {
            id: "closing-bar",
            type: "rect",
            x: 0.5,
            y: 0.42,
            scale: 1,
            rotationDeg: 0,
            opacity: 0.85,
            color: colors.accent,
            width: 200,
            height: 8,
            textEffect: "slide",
            easing: "easeOutBack",
            startMs: 0,
          },
          {
            id: "closing-text",
            type: "text",
            x: 0.5,
            y: 0.52,
            scale: 1,
            rotationDeg: 0,
            opacity: 1,
            color: colors.primary,
            text: overlayText,
            fontSize: 72,
            fontFamily: "monospace",
            textEffect: mood === "cyber" ? "glitch" : "reveal",
            easing: "easeOutCubic",
            startMs: 250,
          },
        ],
      },
    });

    const validatedShots: PlannedShot[] = [];
    for (const shot of rawShots) {
      const check = validateSceneSpec(shot.sceneSpec);
      if (check.ok) {
        validatedShots.push({
          ...shot,
          durationMs: check.spec.durationMs,
          sceneSpec: check.spec as unknown as SceneSpecBase & Record<string, unknown>,
        });
      }
    }

    return {
      prompt: input.prompt,
      provider: this.name,
      model: this.model,
      schemaVersion: 1,
      shots: validatedShots,
      warnings,
    };
  }
}

/**
 * Pluggable OpenAI-compatible JSON-mode provider (used when AI_API_KEY is configured).
 */
export class OpenAICompatibleProvider implements ScenePlanProvider {
  public readonly name = "openai-compatible";
  public readonly model: string;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fallback = new LocalScenePlanner();

  constructor(apiKey: string, model: string, baseUrl = "https://api.openai.com/v1") {
    this.apiKey = apiKey;
    this.model = model;
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  async plan(input: ScenePlanRequest): Promise<ScenePlanResponse> {
    const systemPrompt = [
      "You are the scene planner for CodeMotion Studio. Return ONLY valid JSON (no markdown) matching:",
      '{"shots":[{"title":"string","sceneSpec":{...}}]}',
      "Create 2 ordered shots whose durationMs sum close to the requested durationMs. Every composition MUST be {\"width\":1080,\"height\":1920,\"fps\":30}. Use ONLY these exact strict fields (NO extra keys):",
      'For engine "ascii": {"schemaVersion":1,"engine":"ascii","durationMs":5000,"composition":{"width":1080,"height":1920,"fps":30},"background":"#000000","ascii":{"characters":" .:-=+*#%@","contrast":1.2,"threshold":0.05,"cellSize":10,"invert":false,"color":"#E4E4E7","preset":"lonely_figure"},"overlays":[{"type":"text","text":"git merge","startMs":1000,"durationMs":3000,"style":{"color":"#F4D35E","fontSize":80,"fontFamily":"monospace","x":0.5,"y":0.72}}],"effects":[{"type":"fadeIn","startMs":0,"durationMs":700,"intensity":1}]}',
      'For engine "canvas2d": {"schemaVersion":1,"engine":"canvas2d","durationMs":5000,"composition":{"width":1080,"height":1920,"fps":30},"background":"#09090b","gradient":{"from":"#09090b","to":"#1e1b4b","angleDeg":180},"transitionIn":"fade","objects":[{"id":"t1","type":"text","x":0.5,"y":0.5,"scale":1,"rotationDeg":0,"opacity":1,"color":"#F4D35E","text":"hello","fontSize":76,"fontFamily":"monospace","textEffect":"typewriter","easing":"easeOutCubic","startMs":150}]}',
      'For engine "three3d": {"schemaVersion":1,"engine":"three3d","durationMs":5000,"composition":{"width":1080,"height":1920,"fps":30},"background":"#05050a","preset":"glowing_heart","camera":{"distance":6,"elevationDeg":10,"orbitSpeedDegPerSec":22},"primaryColor":"#F43F5E","particleCount":700}',
      `Allowed capabilities: ${JSON.stringify(CAPABILITY_CATALOGUE)}.`,
      "Never return executable JavaScript, HTML, or unknown keys.",
    ].join("\n");

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        response_format: { type: "json_object" },
        temperature: 0.4,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: JSON.stringify(input) },
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });

    if (!response.ok) {
      const fb = await this.fallback.plan(input);
      fb.warnings.push(`External AI request failed (HTTP ${response.status}); used local planner.`);
      return fb;
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = payload.choices?.[0]?.message?.content;
    if (!rawContent) {
      const fb = await this.fallback.plan(input);
      fb.warnings.push("External AI returned an empty response; used local planner.");
      return fb;
    }

    try {
      const parsed = JSON.parse(rawContent) as {
        shots?: Array<{ title?: string; sceneSpec?: unknown }>;
      };
      const validShots: PlannedShot[] = [];
      const warnings = detectUnsupportedWarnings(input.prompt);

      for (const item of parsed.shots ?? []) {
        const result = validateSceneSpec(item.sceneSpec);
        if (result.ok) {
          validShots.push({
            title: (item.title ?? "Generated Scene").slice(0, 80),
            engineType: result.spec.engine,
            durationMs: result.spec.durationMs,
            sceneSpec: result.spec as unknown as SceneSpecBase & Record<string, unknown>,
          });
        } else {
          warnings.push(`Rejected invalid AI shot: ${result.issues[0]?.message ?? "schema mismatch"}`);
        }
      }

      if (validShots.length === 0) {
        const fb = await this.fallback.plan(input);
        fb.warnings.push("AI output did not match strict SceneSpec schema; used local planner.");
        return fb;
      }

      return {
        prompt: input.prompt,
        provider: this.name,
        model: this.model,
        schemaVersion: 1,
        shots: validShots,
        warnings,
      };
    } catch {
      const fb = await this.fallback.plan(input);
      fb.warnings.push("Could not parse AI JSON output; used local planner.");
      return fb;
    }
  }
}

export function getScenePlanProvider(): ScenePlanProvider {
  if (config.aiProvider === "openai_compatible" && config.aiApiKey) {
    return new OpenAICompatibleProvider(config.aiApiKey, config.aiModel, config.aiBaseUrl);
  }
  return new LocalScenePlanner();
}
