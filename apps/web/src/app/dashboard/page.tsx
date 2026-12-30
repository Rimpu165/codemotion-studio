"use client";

import { DEFAULT_COMPOSITION } from "@codemotion/shared";
import { useAuth } from "@/components/AuthProvider";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { WorkspaceShell } from "@/components/WorkspaceShell";

const STARTER_PREVIEW_CARDS = [
  {
    title: "ASCII Silhouette — git merge",
    engine: "ascii",
    meta: "9:16 • 30 FPS • Starter Blueprint",
  },
  {
    title: "Kinetic Typography — Dev Life",
    engine: "canvas2d",
    meta: "9:16 • 30 FPS • Starter Blueprint",
  },
  {
    title: "Glowing 3D Heart",
    engine: "three3d",
    meta: "9:16 • 30 FPS • Starter Blueprint",
  },
];

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <ProtectedRoute>
      <WorkspaceShell>
        <div className="space-y-8">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-studio-accent">Workspace</p>
              <h1 className="mt-1 text-2xl font-bold text-white">
                Welcome back{user?.name ? `, ${user.name}` : ""}
              </h1>
              <p className="mt-1 text-sm text-zinc-400">
                Vertical reel projects ({DEFAULT_COMPOSITION.width}×{DEFAULT_COMPOSITION.height},{" "}
                {DEFAULT_COMPOSITION.fps} FPS).
              </p>
            </div>
            <button
              type="button"
              disabled
              title="Project creation API arrives in M03"
              className="cursor-not-allowed rounded-lg border border-studio-border bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-500"
            >
              + New Reel (M03)
            </button>
          </header>

          <section
            id="projects"
            className="rounded-xl border border-dashed border-studio-border bg-studio-panel p-10 text-center"
          >
            <p className="font-mono text-xs uppercase tracking-wider text-zinc-500">
              Empty workspace
            </p>
            <h2 className="mt-2 text-lg font-semibold text-white">No reel projects yet</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-zinc-400">
              Authentication and user ownership are ready. Persistent project &amp; scene CRUD
              connects here in Milestone M03.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
              Upcoming Engine Blueprints (Preview Shell)
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {STARTER_PREVIEW_CARDS.map((card) => (
                <article
                  key={card.title}
                  className="flex flex-col justify-between rounded-xl border border-studio-border bg-studio-panel p-4"
                >
                  <div className="flex h-36 items-center justify-center rounded-lg border border-studio-border/60 bg-zinc-950 font-mono text-xs text-zinc-500">
                    engine:{card.engine}
                  </div>
                  <div className="mt-3">
                    <h3 className="text-sm font-semibold text-zinc-100">{card.title}</h3>
                    <p className="mt-1 font-mono text-xs text-zinc-500">{card.meta}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </WorkspaceShell>
    </ProtectedRoute>
  );
}
