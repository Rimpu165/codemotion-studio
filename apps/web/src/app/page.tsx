import { DEFAULT_COMPOSITION, ENGINE_TYPES } from "@codemotion/shared";
import { HeaderAuthActions } from "@/components/HeaderAuthActions";
import { SystemHealthCard } from "@/components/SystemHealthCard";

const FOUNDATION_MODULES = [
  { id: "M01", label: "Foundation & Architecture", status: "Done" },
  { id: "M02", label: "Auth & User Workspace", status: "Active" },
  { id: "M03", label: "Project & Scene Management", status: "Next" },
  { id: "M04", label: "Creative Studio UI", status: "Queued" },
  { id: "M05", label: "Animation Runtime Foundation", status: "Queued" },
  { id: "M06", label: "ASCII Art Engine", status: "Queued" },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center gap-8 px-6 py-12">
      <header className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-studio-border bg-studio-panel px-3 py-1 font-mono text-xs text-studio-accent">
            <span className="h-2 w-2 rounded-full bg-studio-accent" />
            M02 • Auth &amp; Workspace
          </div>
          <HeaderAuthActions />
        </div>
        <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
          CodeMotion <span className="text-studio-accent">Studio</span>
        </h1>
        <p className="max-w-2xl text-base text-zinc-400">
          Describe an idea, see the code behind it, watch it come alive, add music, and export a
          vertical {DEFAULT_COMPOSITION.width}×{DEFAULT_COMPOSITION.height} reel at{" "}
          {DEFAULT_COMPOSITION.fps} FPS.
        </p>
        <div className="flex flex-wrap gap-2 font-mono text-xs text-zinc-300">
          {ENGINE_TYPES.map((engine) => (
            <span
              key={engine}
              className="rounded-md border border-studio-border bg-studio-panel px-2.5 py-1"
            >
              engine:{engine}
            </span>
          ))}
        </div>
      </header>

      <SystemHealthCard />

      <section className="rounded-xl border border-studio-border bg-studio-panel p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
          Early Delivery Sequence
        </h2>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {FOUNDATION_MODULES.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-lg border border-studio-border/70 bg-zinc-950/60 px-3 py-2 text-sm"
            >
              <span>
                <span className="mr-2 font-mono text-xs text-studio-accent">{item.id}</span>
                <span className="text-zinc-200">{item.label}</span>
              </span>
              <span className="font-mono text-xs text-zinc-500">{item.status}</span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
