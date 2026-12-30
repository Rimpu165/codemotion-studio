# CodeMotion Studio

> "Describe an idea, see the code behind it, watch it come alive, add music, and export a reel."

CodeMotion Studio is a browser-based creative coding workspace that turns natural-language prompts into validated, inspectable `SceneSpec` compositions rendered with code-driven engines (ASCII, 2D Canvas, Three.js 3D) and exported as vertical `9:16` (`1080×1920`, `30 FPS`) MP4 reels.

## Current Milestone

- **M01 — Foundation & Architecture** (`T-001` through `T-009`)

## Prerequisites

- **Node.js** `>= 20.0.0` (tested on `v22.9.0`)
- **npm** `>= 10.0.0` (npm workspaces — no global pnpm/yarn required)
- **Git** `>= 2.40`
- **MongoDB** (local instance or MongoDB Atlas URI)

## Repository Layout

```text
.
├── apps/
│   ├── api/            # Node.js + Express + TypeScript + Mongoose API service
│   └── web/            # Next.js (App Router) + TypeScript + Tailwind CSS client
├── packages/
│   └── shared/         # Shared domain types, constants, and API envelopes
├── docs/
│   ├── architecture.md # Architecture principles & planned monorepo growth
│   └── api-spec.md     # API contract baseline
├── .env.example        # Environment variable template (never commit .env files)
├── eslint.config.mjs   # Flat ESLint configuration
├── tsconfig.base.json  # Shared strict TypeScript baseline
└── package.json        # Root npm workspaces & orchestration scripts
```

Planned upcoming workspace packages (created when their milestones start):
`apps/renderer` (M14), `packages/scene-schema` (M05), `packages/animation-core` (M05),
`packages/engine-ascii` (M06), `packages/engine-canvas` (M07), `packages/engine-three` (M08),
`packages/effects` (M09).

## Local Setup

1. **Install dependencies** (from repository root):

   ```bash
   npm install
   ```

2. **Configure environment variables**:

   - Copy `.env.example` values into `apps/api/.env` (set `MONGODB_URI` to your local MongoDB or Atlas cluster).
   - Optionally create `apps/web/.env.local` with `NEXT_PUBLIC_API_URL=http://localhost:4000`.

3. **Build shared package and start both apps**:

   ```bash
   npm run dev
   ```

   Or run individually:

   ```bash
   npm run build --workspace=@codemotion/shared
   npm run dev:api   # http://localhost:4000
   npm run dev:web   # http://localhost:3000
   ```

4. **Verify health endpoints**:

   - Liveness: `GET http://localhost:4000/api/health/live` → `200 OK`
   - Readiness (includes MongoDB status): `GET http://localhost:4000/api/health` → `200 OK` when connected, `503 DEGRADED` when disconnected.

## Quality Checks

```bash
npm run typecheck
npm run lint
npm run format:check
npm run build
```

## Git Branch Strategy

- `main` — stable, releasable baseline (every merge must pass `typecheck`, `lint`, and `build`).
- `feat/mXX-<short-name>` — milestone/task feature branches (e.g., `feat/m02-auth-workspace`).
- `fix/<short-name>` — targeted bug fixes.
- Use short, imperative commit messages prefixed with scope/type (e.g., `feat(api): add project CRUD endpoints`).

## Non-Negotiable Engineering Rules

1. Never execute unrestricted AI-generated JavaScript (`eval` / `new Function`) on the API server or main browser origin.
2. Preview and video export must share the same deterministic `SceneSpec` schema and time model.
3. Keep long-running FFmpeg/Remotion rendering in a separate worker process/container — never inside API HTTP handlers.
4. Store media binaries in S3-compatible object storage, not in MongoDB documents.
5. Never commit `.env` files or secrets.
