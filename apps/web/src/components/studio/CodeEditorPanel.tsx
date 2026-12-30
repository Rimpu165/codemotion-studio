"use client";

import dynamic from "next/dynamic";
import type { SceneValidationIssue } from "@codemotion/scene-schema";
import type { Scene } from "@codemotion/shared";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-zinc-950 font-mono text-xs text-zinc-500">
      Loading Monaco Editor…
    </div>
  ),
});

interface CodeEditorPanelProps {
  scene: Scene | null;
  code: string;
  readOnly: boolean;
  onToggleReadOnly: () => void;
  onCodeChange: (value: string) => void;
  isDirty: boolean;
  saving: boolean;
  onSave: () => void;
  onReset: () => void;
  validationIssues?: SceneValidationIssue[];
  syntaxError?: string | null;
  historyCount?: number;
  onRestorePrevious?: () => void;
}

export function CodeEditorPanel({
  scene,
  code,
  readOnly,
  onToggleReadOnly,
  onCodeChange,
  isDirty,
  saving,
  onSave,
  onReset,
  validationIssues = [],
  syntaxError = null,
  historyCount = 0,
  onRestorePrevious,
}: CodeEditorPanelProps) {
  const hasErrors = Boolean(syntaxError) || validationIssues.length > 0;

  return (
    <section className="flex min-h-[280px] min-w-0 flex-1 flex-col border-b border-studio-border bg-zinc-950 lg:border-b-0 lg:border-r">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-studio-border bg-studio-panel px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold text-zinc-300">SceneSpec</span>
          {scene ? (
            <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-studio-accent">
              {scene.engineType} • v{scene.codeVersion}
            </span>
          ) : (
            <span className="font-mono text-[10px] text-zinc-500">no scene selected</span>
          )}
          {scene && !hasErrors && (
            <span className="rounded bg-emerald-950/60 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
              Live Sync
            </span>
          )}
          {hasErrors && (
            <span className="rounded bg-red-950/60 px-1.5 py-0.5 font-mono text-[10px] text-red-300">
              Invalid
            </span>
          )}
          {isDirty && (
            <span className="h-2 w-2 rounded-full bg-amber-400" title="Unsaved code changes" />
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {historyCount > 0 && onRestorePrevious && (
            <button
              type="button"
              onClick={onRestorePrevious}
              className="rounded border border-studio-border px-2 py-1 font-mono text-[10px] text-zinc-400 transition hover:text-zinc-200"
              title="Revert to previous saved snapshot"
            >
              Undo Save ({historyCount})
            </button>
          )}
          <button
            type="button"
            disabled={!scene}
            onClick={onToggleReadOnly}
            className="rounded border border-studio-border bg-zinc-950 px-2 py-1 font-mono text-[10px] text-zinc-300 transition hover:border-zinc-500 disabled:opacity-40"
          >
            {readOnly ? "Read-only" : "Editable"}
          </button>
          <button
            type="button"
            disabled={!isDirty || saving}
            onClick={onReset}
            className="rounded border border-studio-border px-2 py-1 text-[10px] text-zinc-400 transition hover:text-zinc-200 disabled:opacity-40"
          >
            Reset
          </button>
          <button
            type="button"
            disabled={!scene || !isDirty || saving || hasErrors}
            onClick={onSave}
            className="rounded bg-studio-accent px-2.5 py-1 text-[10px] font-semibold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-40"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      {hasErrors && (
        <div
          role="alert"
          className="max-h-24 shrink-0 overflow-y-auto border-b border-red-500/30 bg-red-950/50 px-3 py-1.5 font-mono text-[11px] text-red-200"
        >
          {syntaxError && <p>Syntax: {syntaxError}</p>}
          {validationIssues.slice(0, 4).map((issue, idx) => (
            <p key={idx}>
              {issue.path}: {issue.message}
            </p>
          ))}
        </div>
      )}

      <div className="min-h-0 flex-1">
        {!scene ? (
          <div className="flex h-full items-center justify-center p-6 text-center font-mono text-xs text-zinc-500">
            Select or create a scene to inspect its SceneSpec JSON.
          </div>
        ) : (
          <MonacoEditor
            height="100%"
            language="json"
            theme="vs-dark"
            value={code}
            onChange={(value) => onCodeChange(value ?? "")}
            options={{
              readOnly,
              minimap: { enabled: false },
              fontSize: 12,
              lineNumbers: "on",
              scrollBeyondLastLine: false,
              wordWrap: "on",
              automaticLayout: true,
              tabSize: 2,
              padding: { top: 12 },
            }}
          />
        )}
      </div>
    </section>
  );
}
