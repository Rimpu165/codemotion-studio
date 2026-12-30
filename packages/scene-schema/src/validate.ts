import { sceneSpecSchema, type SceneSpec } from "./schema";

export interface SceneValidationIssue {
  path: string;
  message: string;
}

export type SceneValidationResult =
  | { ok: true; spec: SceneSpec }
  | { ok: false; issues: SceneValidationIssue[] };

/**
 * Validates untrusted SceneSpec input (AI output, user JSON edits, API payloads).
 * Unknown engines, effects, and extra fields are strictly rejected.
 */
export function validateSceneSpec(input: unknown): SceneValidationResult {
  const parsed = sceneSpecSchema.safeParse(input);
  if (parsed.success) {
    return { ok: true, spec: parsed.data };
  }

  return {
    ok: false,
    issues: parsed.error.issues.map((issue) => ({
      path: issue.path.length > 0 ? issue.path.join(".") : "root",
      message: issue.message,
    })),
  };
}
