"use client";

import type { ApiSuccessResponse, HealthCheckData } from "@codemotion/shared";
import { useCallback, useEffect, useState } from "react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

type CheckState =
  | { status: "loading" }
  | { status: "ready"; payload: HealthCheckData }
  | { status: "unreachable"; message: string };

export function SystemHealthCard() {
  const [state, setState] = useState<CheckState>({ status: "loading" });

  const checkHealth = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const response = await fetch(`${API_BASE_URL}/api/health`, {
        cache: "no-store",
      });
      const json = (await response.json()) as ApiSuccessResponse<HealthCheckData>;

      if (json.success && json.data) {
        setState({ status: "ready", payload: json.data });
        return;
      }

      setState({
        status: "unreachable",
        message: `Unexpected response (HTTP ${response.status})`,
      });
    } catch (err) {
      setState({
        status: "unreachable",
        message: err instanceof Error ? err.message : "Could not reach API server",
      });
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  return (
    <div className="rounded-xl border border-studio-border bg-studio-panel p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            System Health
          </h2>
          <p className="mt-1 font-mono text-xs text-zinc-500">{API_BASE_URL}/api/health</p>
        </div>
        <button
          type="button"
          onClick={() => void checkHealth()}
          className="rounded-lg border border-studio-border bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-studio-accent hover:text-studio-accent"
        >
          Refresh
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-studio-border/80 bg-zinc-950/60 p-3">
          <p className="text-xs text-zinc-500">API Service</p>
          {state.status === "loading" && (
            <p className="mt-1 font-mono text-sm text-zinc-400">Checking…</p>
          )}
          {state.status === "ready" && (
            <p className="mt-1 font-mono text-sm text-emerald-400">
              {state.payload.status.toUpperCase()} ({state.payload.version})
            </p>
          )}
          {state.status === "unreachable" && (
            <p className="mt-1 font-mono text-sm text-amber-400">OFFLINE</p>
          )}
        </div>

        <div className="rounded-lg border border-studio-border/80 bg-zinc-950/60 p-3">
          <p className="text-xs text-zinc-500">MongoDB</p>
          {state.status === "loading" && (
            <p className="mt-1 font-mono text-sm text-zinc-400">Checking…</p>
          )}
          {state.status === "ready" && (
            <p
              className={`mt-1 font-mono text-sm ${
                state.payload.database.connected ? "text-emerald-400" : "text-amber-400"
              }`}
            >
              {state.payload.database.state.toUpperCase()}
            </p>
          )}
          {state.status === "unreachable" && (
            <p className="mt-1 font-mono text-sm text-zinc-500">UNKNOWN</p>
          )}
        </div>
      </div>

      {state.status === "unreachable" && (
        <p className="mt-3 text-xs text-zinc-400">
          Start the API with <code className="font-mono text-studio-accent">npm run dev:api</code>{" "}
          to connect ({state.message}).
        </p>
      )}
    </div>
  );
}
