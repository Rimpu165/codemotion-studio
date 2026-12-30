"use client";

import type { Asset } from "@codemotion/shared";
import { useCallback, useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { ApiClientError, apiRequest } from "@/lib/api";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ assets: Asset[] }>("/api/assets");
      setAssets(data.assets);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not load assets.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAssets();
  }, [loadAssets]);

  const handleDelete = async (id: string) => {
    try {
      await apiRequest<{ deletedAssetId: string }>(`/api/assets/${id}`, { method: "DELETE" });
      setAssets((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not delete asset.");
    }
  };

  return (
    <ProtectedRoute>
      <WorkspaceShell>
        <div className="space-y-6">
          <header>
            <p className="font-mono text-xs text-studio-accent">Storage</p>
            <h1 className="mt-1 text-2xl font-bold text-white">Asset Library</h1>
            <p className="mt-1 text-sm text-zinc-400">
              Uploaded images, audio tracks, and rendered MP4s (stored in S3-compatible object
              storage, never raw binaries in MongoDB).
            </p>
          </header>

          {error && (
            <p className="rounded-lg border border-red-500/40 bg-red-950/40 px-4 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          {loading ? (
            <p className="font-mono text-sm text-zinc-400">Loading assets…</p>
          ) : assets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-studio-border bg-studio-panel p-10 text-center">
              <p className="text-sm text-zinc-400">No assets registered yet.</p>
              <p className="mt-1 font-mono text-xs text-zinc-500">
                Configure S3_BUCKET &amp; S3_ENDPOINT in apps/api/.env for signed uploads.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {assets.map((asset) => (
                <div
                  key={asset.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-studio-border bg-studio-panel px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{asset.originalName}</p>
                    <p className="font-mono text-xs text-zinc-500">
                      {asset.type} • {asset.mimeType} • {formatBytes(asset.sizeBytes)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete(asset.id)}
                    className="rounded border border-studio-border px-2.5 py-1 text-xs text-zinc-400 hover:border-red-500/60 hover:text-red-300"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </WorkspaceShell>
    </ProtectedRoute>
  );
}
