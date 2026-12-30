# Architecture Baseline — CodeMotion Studio

## High-Level Flow

```text
Next.js Web Client (apps/web)
  ├─ Studio UI & Monaco Editor (M04 / M11)
  ├─ Deterministic Preview Runtime (M05–M09)
  └─ REST API Calls
        ▼
Node.js API Service (apps/api)
  ├─ Auth & Ownership Enforcement (M02)
  ├─ Projects / Scenes / Assets Metadata (MongoDB)
  ├─ AI Prompt-to-SceneSpec Adapter (M10 — allowlisted JSON only)
  └─ Render Job Queue Producer (M14)
        ▼
Background Render Worker (apps/renderer — M14)
  ├─ Same SceneSpec + Time Model as Preview
  └─ Remotion + FFmpeg -> S3-Compatible Object Storage (M16)
```

## Key Decisions (M01)

- **Package manager**: `npm workspaces` (zero extra global CLI dependency on Node 22 / Windows).
- **TypeScript baseline**: `strict: true` + `noUncheckedIndexedAccess: true` in `tsconfig.base.json`.
- **Single-source contracts**: `@codemotion/shared` defines domain types and API envelopes compiled to `dist/` and consumed by both `apps/api` and `apps/web`.
- **App factory pattern**: `apps/api/src/app.ts` builds the Express instance separately from `apps/api/src/server.ts` so integration tests (M17) can mount the app without binding a network port.
- **Health probes**:
  - `GET /api/health/live` confirms process liveness.
  - `GET /api/health` checks MongoDB readiness (`200` when connected, `503` when degraded).
- **Deferred packages**: Empty engine/renderer packages are intentionally omitted in M01 to avoid dead boilerplate; they will be introduced in the milestone that owns their implementation (`M05`–`M14`).
