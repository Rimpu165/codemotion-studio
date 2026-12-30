"use client";

import type { Asset, AssetType } from "@codemotion/shared";
import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { ApiClientError, apiRequest } from "@/lib/api";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function inferAssetType(mimeType: string): AssetType {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("audio/")) return "audio";
  return "video";
}

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    setError(null);
    setNotice(null);

    try {
      const mimeType = file.type || "application/octet-stream";
      const res = await apiRequest<{
        asset: Asset;
        uploadUrl: string | null;
        storageConfigured: boolean;
      }>("/api/assets/upload-url", {
        method: "POST",
        body: {
          type: inferAssetType(mimeType),
          mimeType,
          sizeBytes: file.size,
          originalName: file.name,
        },
      });

      if (!res.storageConfigured || !res.uploadUrl) {
        setError("S3 object storage is not configured on the API server.");
        return;
      }

      const uploadResp = await fetch(res.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": mimeType },
        body: file,
      });

      if (!uploadResp.ok) {
        throw new Error(`Storage upload failed (HTTP ${uploadResp.status})`);
      }

      setAssets((prev) => [res.asset, ...prev]);
      setNotice(`Uploaded "${file.name}" to Supabase S3 storage.`);
    } catch (err) {
      setError(
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : "Could not upload asset.",
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (asset: Asset) => {
    setError(null);
    try {
      const data = await apiRequest<{ downloadUrl: string }>(
        `/api/assets/${asset.id}/download-url`,
      );
      window.open(data.downloadUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not generate download URL.");
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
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
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-studio-accent">Storage</p>
              <h1 className="mt-1 text-2xl font-bold text-white">Asset Library</h1>
              <p className="mt-1 text-sm text-zinc-400">
                Direct presigned uploads to private S3-compatible object storage (max 25 MB).
              </p>
            </div>
            <label className="cursor-pointer rounded-lg bg-studio-accent px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-amber-300">
              {uploading ? "Uploading…" : "+ Upload Asset"}
              <input
                type="file"
                disabled={uploading}
                accept="image/*,audio/*,video/mp4,video/webm"
                onChange={(e) => void handleUpload(e)}
                className="hidden"
              />
            </label>
          </header>

          {error && (
            <p className="rounded-lg border border-red-500/40 bg-red-950/40 px-4 py-2 text-xs text-red-300">
              {error}
            </p>
          )}
          {notice && (
            <p className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-2 text-xs text-emerald-300">
              {notice}
            </p>
          )}

          {loading ? (
            <p className="font-mono text-sm text-zinc-400">Loading assets…</p>
          ) : assets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-studio-border bg-studio-panel p-10 text-center">
              <p className="text-sm text-zinc-400">No assets uploaded yet.</p>
              <p className="mt-1 font-mono text-xs text-zinc-500">
                Upload an image, audio track, or MP4/WebM reel above.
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
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleDownload(asset)}
                      className="rounded border border-studio-border px-2.5 py-1 text-xs text-zinc-200 hover:border-studio-accent hover:text-studio-accent"
                    >
                      Download
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(asset.id)}
                      className="rounded border border-studio-border px-2.5 py-1 text-xs text-zinc-400 hover:border-red-500/60 hover:text-red-300"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </WorkspaceShell>
    </ProtectedRoute>
  );
}
