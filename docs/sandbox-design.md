# Sandboxed Code Execution Design (M11 / T-078)

## Security Principle

CodeMotion Studio **never** runs arbitrary AI-generated or user-edited JavaScript using `eval()`, `new Function()`, or inside the API server / main web application origin.

## Current Safe Mode (MVP — M11)

- Monaco Editor displays and edits **validated `SceneSpec` JSON** plus a generated read-only TypeScript preview.
- Every keystroke passes through `validateSceneSpec()` (`@codemotion/scene-schema`) with strict `.strict()` Zod allowlists.
- Invalid JSON or disallowed fields show inline validation issues and **do not update or crash** the live 9:16 preview.
- Valid edits sync immediately to the active `ScenePlayer` instance in memory before saving.

## Future Executable Code Playground (Post-MVP Gate)

If free-form user JS/TS animation scripts are added later, they MUST run inside:

1. **Cross-origin sandboxed `<iframe sandbox="allow-scripts">`** (no `allow-same-origin`, no cookies, no `localStorage`, strict CSP `connect-src 'none'`).
2. **Dedicated Web Worker** communicating via structured `postMessage` frames only.
3. **Hard resource limits**: per-frame timeout watchdog (e.g., 50 ms), memory cap, and zero DOM/network/storage access.
4. **Server-side rendering**: never execute untrusted code inside the API process — only inside ephemeral, CPU/memory-capped container workers with no DB credentials.
