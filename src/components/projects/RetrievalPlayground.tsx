"use client";

import { useEffect, useMemo, useState } from "react";
import { FlaskConical, Loader2, Plus, Trash2 } from "lucide-react";
import { apiClient } from "@/lib/api";
import {
  ProjectSettings,
  RagStrategy,
  RetrievalPlaygroundResult,
} from "@/lib/types";

interface PlaygroundConfig {
  name: string;
  rag_strategy: RagStrategy;
  chunks_per_search: number;
  final_context_size: number;
  similarity_threshold: number;
  number_of_queries: number;
  vector_weight: number;
  keyword_weight: number;
  cross_language_enabled: boolean;
  cross_language_targets: Array<"fa" | "en">;
  source_priority_enabled: boolean;
  metadata_filters: Record<string, unknown>;
  vector_backend: "local" | "oracle_exact" | "oracle_hnsw";
  keyword_backend: "local_bm25" | "oracle_text_hybrid";
}

const fromSettings = (settings: ProjectSettings, index: number): PlaygroundConfig => ({
  name: index === 0 ? "Current" : `Variant ${index}`,
  rag_strategy: settings.rag_strategy,
  chunks_per_search: settings.chunks_per_search,
  final_context_size: settings.final_context_size,
  similarity_threshold: settings.similarity_threshold,
  number_of_queries: settings.number_of_queries,
  vector_weight: settings.vector_weight,
  keyword_weight: settings.keyword_weight,
  cross_language_enabled: settings.cross_language_enabled ?? false,
  cross_language_targets: settings.cross_language_targets ?? [],
  source_priority_enabled: settings.source_priority_enabled ?? true,
  metadata_filters: settings.metadata_filters ?? {},
  vector_backend: "oracle_exact",
  keyword_backend: "local_bm25",
});

const score = (chunk: Record<string, unknown>) => {
  for (const key of ["_priority_adjusted_score", "_reranker_score", "_rrf_score", "similarity"]) {
    if (typeof chunk[key] === "number") return Number(chunk[key]).toFixed(4);
  }
  return "—";
};

export function RetrievalPlayground({
  projectId,
  settings,
}: {
  projectId: string;
  settings: ProjectSettings | null;
}) {
  const [query, setQuery] = useState("");
  const [configs, setConfigs] = useState<PlaygroundConfig[]>(() =>
    settings ? [fromSettings(settings, 0), fromSettings(settings, 1)] : []
  );
  const [results, setResults] = useState<RetrievalPlaygroundResult[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canRun = useMemo(() => query.trim() && configs.length > 0 && !running, [query, configs, running]);

  useEffect(() => {
    if (settings && configs.length === 0) {
      setConfigs([fromSettings(settings, 0), fromSettings(settings, 1)]);
    }
  }, [settings, configs.length]);

  if (!settings) return <div className="p-6 text-sm text-gray-400">Settings are loading.</div>;

  const updateConfig = (index: number, patch: Partial<PlaygroundConfig>) =>
    setConfigs((current) => current.map((config, i) => (i === index ? { ...config, ...patch } : config)));

  const run = async () => {
    if (!canRun) return;
    setRunning(true);
    setError(null);
    try {
      const response = await apiClient.post<RetrievalPlaygroundResult[]>(
        `/api/projects/${projectId}/retrieval-playground`,
        { query: query.trim(), configurations: configs },
      );
      setResults(response.data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Retrieval comparison failed");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto p-4 space-y-4 text-white">
      <div>
        <h3 className="text-sm font-medium flex items-center gap-2"><FlaskConical size={15} />Retrieval Playground</h3>
        <p className="text-xs text-gray-500 mt-1">Compare retrieval only; no answer generation or hidden config writes.</p>
      </div>
      <textarea value={query} onChange={(event) => setQuery(event.target.value)} rows={3}
        placeholder="Enter a Persian or English test query…"
        className="w-full rounded-lg border border-gray-700 bg-[#252525] p-3 text-sm outline-none focus:border-blue-500" />

      {configs.map((config, index) => (
        <div key={index} className="rounded-lg border border-gray-700 bg-[#202020] p-3 space-y-3">
          <div className="flex gap-2">
            <input value={config.name} onChange={(e) => updateConfig(index, { name: e.target.value })}
              className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none" />
            {configs.length > 1 && <button onClick={() => setConfigs(configs.filter((_, i) => i !== index))}><Trash2 size={14} /></button>}
          </div>
          <select value={config.rag_strategy} onChange={(e) => updateConfig(index, { rag_strategy: e.target.value as RagStrategy })}
            className="w-full rounded border border-gray-700 bg-[#252525] p-2 text-xs">
            <option value="vector">Vector</option><option value="hybrid">Hybrid</option>
            <option value="multi-query-vector">Multi-query vector</option><option value="multi-query-hybrid">Multi-query hybrid</option>
          </select>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label>Vector backend
              <select value={config.vector_backend} onChange={(e) => updateConfig(index, { vector_backend: e.target.value as PlaygroundConfig["vector_backend"] })}
                className="mt-1 w-full rounded border border-gray-700 bg-[#252525] p-2">
                <option value="oracle_exact">Oracle exact</option>
                <option value="oracle_hnsw">Oracle HNSW</option>
                <option value="local">Local baseline</option>
              </select>
            </label>
            <label>Keyword backend
              <select value={config.keyword_backend} onChange={(e) => updateConfig(index, { keyword_backend: e.target.value as PlaygroundConfig["keyword_backend"] })}
                className="mt-1 w-full rounded border border-gray-700 bg-[#252525] p-2">
                <option value="local_bm25">bm25s (default)</option>
                <option value="oracle_text_hybrid">Oracle Text hybrid</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label>Top K<input type="number" min={1} max={200} value={config.chunks_per_search} onChange={(e) => updateConfig(index, { chunks_per_search: Number(e.target.value) })} className="mt-1 w-full rounded border border-gray-700 bg-[#252525] p-2" /></label>
            <label>Final context<input type="number" min={1} max={40} value={config.final_context_size} onChange={(e) => updateConfig(index, { final_context_size: Number(e.target.value) })} className="mt-1 w-full rounded border border-gray-700 bg-[#252525] p-2" /></label>
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-gray-300">
            <span className="text-emerald-400">Rerank: always on</span>
            <label><input type="checkbox" checked={config.cross_language_enabled} onChange={(e) => updateConfig(index, { cross_language_enabled: e.target.checked, cross_language_targets: e.target.checked ? ["fa", "en"] : [] })} /> Cross-language</label>
            <label><input type="checkbox" checked={config.source_priority_enabled} onChange={(e) => updateConfig(index, { source_priority_enabled: e.target.checked })} /> Priority</label>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <select
              value={String((config.metadata_filters.languages as string[] | undefined)?.[0] ?? "")}
              onChange={(e) => updateConfig(index, { metadata_filters: { ...config.metadata_filters, languages: e.target.value ? [e.target.value] : [] } })}
              className="rounded border border-gray-700 bg-[#252525] p-2"
            >
              <option value="">Any language</option><option value="fa">Persian</option><option value="en">English</option><option value="mixed">Mixed</option>
            </select>
            <select
              value={String((config.metadata_filters.content_types as string[] | undefined)?.[0] ?? "")}
              onChange={(e) => updateConfig(index, { metadata_filters: { ...config.metadata_filters, content_types: e.target.value ? [e.target.value] : [] } })}
              className="rounded border border-gray-700 bg-[#252525] p-2"
            >
              <option value="">Any content</option><option value="text">Text</option><option value="table">Table</option><option value="image">Image</option><option value="code">Code</option>
            </select>
          </div>
          <input
            placeholder="TOC section prefix (optional)"
            value={String(config.metadata_filters.section_prefix ?? "")}
            onChange={(e) => updateConfig(index, { metadata_filters: { ...config.metadata_filters, section_prefix: e.target.value || null } })}
            className="w-full rounded border border-gray-700 bg-[#252525] p-2 text-xs"
          />
        </div>
      ))}
      {configs.length < 3 && <button onClick={() => setConfigs([...configs, fromSettings(settings, configs.length)])} className="text-xs text-blue-400 flex items-center gap-1"><Plus size={13} />Add configuration</button>}
      <button onClick={run} disabled={!canRun} className="w-full rounded-lg bg-blue-500 p-2.5 text-sm font-medium disabled:opacity-40 flex justify-center gap-2">
        {running && <Loader2 size={15} className="animate-spin" />}Compare configurations
      </button>
      {error && <div className="rounded border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">{error}</div>}

      {results.map((result) => (
        <div key={result.name} className="rounded-lg border border-gray-700 bg-[#202020] p-3 space-y-3">
          <div className="flex justify-between text-sm"><strong>{result.name}</strong><span className="text-blue-400">{result.debug.elapsed_ms} ms</span></div>
          {result.debug.queries && <div className="text-xs text-gray-400">Queries: {result.debug.queries.join(" · ")}</div>}
          <div className="space-y-2">
            {(result.debug.snapshots.final ?? []).map((chunk, rank) => (
              <div key={chunk.id} className="rounded border border-gray-700 p-2 text-xs">
                <div className="flex justify-between text-gray-400"><span>#{rank + 1} · p.{chunk.page_number ?? "—"}</span><span>{score(chunk as unknown as Record<string, unknown>)}</span></div>
                {Boolean((chunk as unknown as Record<string, unknown>)._retrieval_backend) && <div className="mt-1 text-[10px] text-blue-400">{String((chunk as unknown as Record<string, unknown>)._retrieval_backend)}</div>}
                <div className="mt-1 line-clamp-3 text-gray-200">{chunk.content}</div>
                {chunk.section_path && <div className="mt-1 text-gray-500">{chunk.section_path}</div>}
              </div>
            ))}
          </div>
          <details className="text-xs text-gray-400"><summary>Pipeline stages</summary>
            <ol className="mt-2 space-y-1">{result.debug.stages.map((stage) => <li key={`${stage.stage_id}-${stage.elapsed_ms}`}>{stage.label} — {stage.duration_ms ?? 0} ms <span className="text-gray-600">(started at {stage.elapsed_ms} ms)</span></li>)}</ol>
          </details>
        </div>
      ))}
    </div>
  );
}
