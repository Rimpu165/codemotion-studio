# Authentication & Session Flow (M02 / T-010)

## Selected Approach

**Opaque Database-Backed Sessions + `HttpOnly` Cookies + `crypto.scrypt` Password Hashing**

Why this over stateless JWTs in `localStorage`?

- **XSS resistance**: Session tokens live in `HttpOnly` cookies, unreadable from browser JavaScript.
- **Instant revocation**: Logout and expiry delete/invalidate the session record server-side immediately.
- **DB breach defense**: Only the **SHA-256 hash** of each opaque 256-bit token is stored in MongoDB — leaking the `sessions` collection cannot impersonate active users.
- **Zero native-build risk**: Node's built-in `crypto.scrypt` + per-user random salt + `crypto.timingSafeEqual` works identically on Windows, macOS, and Linux containers.

## Cookie Settings

| Attribute  | Value                      | Purpose                                                 |
| ---------- | -------------------------- | ------------------------------------------------------- |
| `HttpOnly` | `true`                     | Blocks JS access (`document.cookie`)                    |
| `SameSite` | `Lax`                      | Protects state-changing calls from cross-site POST CSRF |
| `Secure`   | `true` in production       | Ensures TLS-only transmission                           |
| `Path`     | `/`                        | Sent across API routes                                  |
| `Max-Age`  | `SESSION_TTL_DAYS * 86400` | Matches MongoDB TTL expiry (`expiresAt`)                |

## Flows

1. **Sign up (`POST /api/auth/register`)**: Validate name/email/password → hash password (`scrypt`) → insert `users` doc (`409` on duplicate email) → create hashed `sessions` doc → set cookie → return safe `User` projection (never `passwordHash`).
2. **Sign in (`POST /api/auth/login`)**: Validate email/password → look up user → verify with `timingSafeEqual` (dummy `scrypt` when user missing to avoid timing leak) → create session → set cookie → return `User`.
3. **Current user (`GET /api/auth/me`)**: Read cookie → SHA-256 hash → find unexpired session → attach `req.auth` → return `User` (`401` if missing/expired).
4. **Update profile (`PATCH /api/auth/me`)**: Authenticated only → validate editable fields (`name`) → update and return `User`.
5. **Logout (`POST /api/auth/logout`)**: Delete session record by hashed token (if present) → clear cookie → `200 OK`.
6. **Ownership enforcement (`T-016`)**: Private endpoints call `requireAuth` and verify resource access via `assertOwnership(resource.ownerId, req.auth.userId)` (or scope queries directly with `{ ownerId: req.auth.userId }`).
