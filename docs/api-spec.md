# API Specification — CodeMotion Studio (M01–M18)

## Conventions

- Base URL (local): `http://localhost:4000`
- Every response includes `x-request-id` for log correlation.
- Rate-limited groups: `/api/auth` (60/min), `/api/ai` (30/min).
- Standard envelopes:

```json
{ "success": true, "data": {}, "requestId": "..." }
```

```json
{ "success": false, "error": { "code": "ERROR_CODE", "message": "...", "requestId": "..." } }
```

## Endpoints

| Method   | Endpoint                         | Purpose                                   | Status Codes                       |
| -------- | -------------------------------- | ----------------------------------------- | ---------------------------------- |
| `GET`    | `/api/health/live`               | Process liveness probe                    | `200`                              |
| `GET`    | `/api/health`                    | Service + MongoDB readiness check         | `200` (ok), `503` (degraded)       |
| `POST`   | `/api/auth/register`             | Create account & start `HttpOnly` session | `201`, `400`, `409`, `429`         |
| `POST`   | `/api/auth/login`                | Sign in & start `HttpOnly` session        | `200`, `400`, `401`, `429`         |
| `POST`   | `/api/auth/logout`               | Revoke session & clear cookie             | `200`                              |
| `GET`    | `/api/auth/me`                   | Fetch current authenticated user          | `200`, `401`                       |
| `PATCH`  | `/api/auth/me`                   | Update profile display name               | `200`, `400`, `401`                |
| `POST`   | `/api/projects`                  | Create a project                          | `201`, `400`, `401`                |
| `GET`    | `/api/projects`                  | List current user's projects              | `200`, `401`                       |
| `GET`    | `/api/projects/:id`              | Get owned project and ordered scenes      | `200`, `400`, `401`, `403`, `404`  |
| `PATCH`  | `/api/projects/:id`              | Update project metadata/settings          | `200`, `400`, `401`, `403`, `404`  |
| `DELETE` | `/api/projects/:id`              | Delete project and its scenes             | `200`, `400`, `401`, `403`, `404`  |
| `POST`   | `/api/projects/:id/duplicate`    | Clone project and ordered scenes          | `201`, `400`, `401`, `403`, `404`  |
| `POST`   | `/api/projects/:id/scenes`       | Add a validated scene & update duration   | `201`, `400`, `401`, `403`, `404`  |
| `POST`   | `/api/projects/:id/scenes/reorder` | Atomically reorder all project scenes   | `200`, `400`, `401`, `403`, `404`  |
| `PATCH`  | `/api/scenes/:id`                | Update scene & bump `codeVersion`         | `200`, `400`, `401`, `403`, `404`  |
| `DELETE` | `/api/scenes/:id`                | Delete scene & re-index remaining         | `200`, `400`, `401`, `403`, `404`  |
| `POST`   | `/api/scenes/:id/duplicate`      | Duplicate scene directly after original   | `201`, `400`, `401`, `403`, `404`  |
| `POST`   | `/api/ai/scene-plan`             | Convert prompt to validated `SceneSpec`   | `200`, `400`, `401`, `403`, `404`, `429` |
| `POST`   | `/api/assets/upload-url`         | Register asset & return signed upload URL | `201`, `400`, `401`                |
| `GET`    | `/api/assets`                    | List current user's assets                | `200`, `401`                       |
| `DELETE` | `/api/assets/:id`                | Delete owned asset metadata               | `200`, `400`, `401`, `403`, `404`  |
| `POST`   | `/api/projects/:id/render`       | Queue background render job (`202`)       | `202`, `400`, `401`, `403`, `404`  |
| `GET`    | `/api/projects/:id/render-jobs`  | List render jobs for project              | `200`, `400`, `401`, `403`, `404`  |
| `GET`    | `/api/render-jobs/:id`           | Get render job status/progress            | `200`, `400`, `401`, `403`, `404`  |
| `POST`   | `/api/render-jobs/:id/retry`     | Retry eligible failed/cancelled job       | `202`, `400`, `401`, `403`, `404`  |
| `GET`    | `/api/projects/:id/exports`      | List completed exports for project        | `200`, `400`, `401`, `403`, `404`  |
