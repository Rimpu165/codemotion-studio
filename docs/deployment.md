# Deployment, Security & Release Guide (M17–M18)

## Local Full Stack with Docker

```bash
docker compose up --build
```

Services started:
- **MongoDB 7** (`localhost:27017`, persistent volume `mongo_data`)
- **API** (`http://localhost:4000`, `/api/health` readiness, `/api/health/live` liveness)
- **Renderer Worker** (Alpine container with **FFmpeg** pre-installed)

Run the web client locally alongside Docker:

```bash
npm run dev:web
```

## Production Topology

- **Web Client (`apps/web`)** → Vercel / Node host (`NEXT_PUBLIC_API_URL` pointing to HTTPS API)
- **API (`apps/api`)** → Containerized Node.js service (`Dockerfile.api`)
- **Render Worker (`apps/renderer`)** → Isolated CPU/memory-limited worker container with FFmpeg (`Dockerfile.renderer`)
- **Database** → MongoDB Atlas with automated daily backups & IP allowlist
- **Object Storage** → S3 / R2 bucket (private by default, signed URLs only)

## Security Gate Checklist

- [x] Zero `eval()` / `new Function()` on API or browser main origin
- [x] Strict Zod `.strict()` allowlist validation on `SceneSpec`
- [x] `crypto.scrypt` + per-user salt + `timingSafeEqual` password hashing
- [x] SHA-256 hashed opaque sessions in `HttpOnly; SameSite=Lax; Secure (prod)` cookies
- [x] Reusable `requireAuth` + `assertOwnership` across private routes
- [x] In-memory rate limiting on `/api/auth` & `/api/ai` (move to Redis for multi-replica prod)
- [x] Safe array-arg FFmpeg invocation (zero shell interpolation)
- [ ] Configure `MONGODB_URI`, `S3_*`, `AI_API_KEY` (optional), HTTPS domain, & monitoring alerts in production
- [ ] Run end-to-end smoke test against live MongoDB + S3 + FFmpeg worker before public launch
