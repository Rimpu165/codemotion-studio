# API Specification — CodeMotion Studio

## Conventions

- Base URL (local): `http://localhost:4000`
- Every response includes `x-request-id` for log correlation.
- Success envelope:

```json
{
  "success": true,
  "data": {},
  "requestId": "..."
}
```

- Error envelope:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": {},
    "requestId": "..."
  }
}
```

## Implemented (M01–M03)

| Method   | Endpoint                           | Purpose                                   | Status Codes                      |
| -------- | ---------------------------------- | ----------------------------------------- | --------------------------------- |
| `GET`    | `/api/health/live`                 | Process liveness probe                    | `200`                             |
| `GET`    | `/api/health`                      | Service + MongoDB readiness check         | `200` (ok), `503` (degraded)      |
| `POST`   | `/api/auth/register`               | Create account & start cookie session     | `201`, `400`, `409`               |
| `POST`   | `/api/auth/login`                  | Authenticate & start cookie session       | `200`, `400`, `401`               |
| `POST`   | `/api/auth/logout`                 | Revoke session & clear cookie             | `200`                             |
| `GET`    | `/api/auth/me`                     | Fetch current authenticated user          | `200`, `401`                      |
| `PATCH`  | `/api/auth/me`                     | Update profile display name               | `200`, `400`, `401`               |
| `POST`   | `/api/projects`                    | Create a project                          | `201`, `400`, `401`               |
| `GET`    | `/api/projects`                    | List current user's projects              | `200`, `401`                      |
| `GET`    | `/api/projects/:id`                | Get owned project and ordered scenes      | `200`, `400`, `401`, `403`, `404` |
| `PATCH`  | `/api/projects/:id`                | Update project metadata/settings          | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/projects/:id`                | Delete project and its scenes             | `200`, `400`, `401`, `403`, `404` |
| `POST`   | `/api/projects/:id/duplicate`      | Clone project and ordered scenes          | `201`, `400`, `401`, `403`, `404` |
| `POST`   | `/api/projects/:id/scenes`         | Add a scene and recalculate duration      | `201`, `400`, `401`, `403`, `404` |
| `POST`   | `/api/projects/:id/scenes/reorder` | Atomically reorder all project scenes     | `200`, `400`, `401`, `403`, `404` |
| `PATCH`  | `/api/scenes/:id`                  | Update scene & bump codeVersion if edited | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/scenes/:id`                  | Delete scene & re-index remaining scenes  | `200`, `400`, `401`, `403`, `404` |
| `POST`   | `/api/scenes/:id/duplicate`        | Duplicate scene directly after original   | `201`, `400`, `401`, `403`, `404` |
| `POST`   | `/api/ai/scene-plan`               | Convert prompt to validated SceneSpec     | `200`, `400`, `401`, `403`, `404` |

## Planned Endpoints (FRS §8)

| Milestone | Method | Endpoint                     | Purpose                              |
| --------- | ------ | ---------------------------- | ------------------------------------ |
| M16       | `POST` | `/api/assets/upload-url`     | Create controlled upload URL         |
| M16       | `GET`  | `/api/assets`                | List current user's assets              |
| M14       | `POST` | `/api/projects/:id/render`   | Queue background render job             |
| M14       | `GET`  | `/api/render-jobs/:id`       | Get render status/progress              |
| M15       | `POST` | `/api/render-jobs/:id/retry` | Retry eligible failed job               |
| M15       | `GET`  | `/api/projects/:id/exports`  | List completed exports                  |
