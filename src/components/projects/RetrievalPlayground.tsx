"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Clock3,
  FileSearch,
  FlaskConical,
  Image as ImageIcon,
  Layers3,
  Loader2,
  Plus,
  Table2,
  Trash2,
} from "lucide-react";

import { apiClient } from "@/lib/api";
import type {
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
  vector_backend: "local" | "oracle_exact" | "oracle_hnsw" | null;
  keyword_backend: "local_bm25" | "oracle_text_hybrid" | null;
}

const fromSettings = (settings: ProjectSettings, index: number): PlaygroundConfig => ({
  name: index === 0 ? "Current settings" : `Variant ${index}`,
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
  vector_backend: null,
  keyword_backend: "local_bm25",
});

function score(chunk: Record<string, unknown>): string {
  for (const key of [
    "_priority_adjusted_score",
    "_reranker_score",
    "_rrf_score",
    "similarity",
  ]) {
    if (typeof chunk[key] === "number") return Number(chunk[key]).toFixed(4);
  }
  return "—";
}

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-white/[0.09] bg-[#121a29] px-2.5 py-2 text-xs text-slate-200 outline-none transition focus:border-cyan-300/30";

export function RetrievalPlayground({
  projectId,
  settings,
}: {
  projectId: string;
  settings: ProjectSettings | null;
}) {
  const [query, setQuery] = useState("");
  const [configs, setConfigs] = useState<PlaygroundConfig[]>(() =>
    settings ? [fromSettings(settings, 0), fromSettings(settings, 1)] : [],
  );
  const [results, setResults] = useState<RetrievalPlaygroundResult[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const configIsValid = configs.every(
    (config) =>
      config.name.trim().length > 0 &&
      config.chunks_per_search >= 1 &&
      config.chunks_per_search <= 200 &&
      config.final_context_size >= 1 &&
      config.final_context_size <= 40 &&
      config.similarity_threshold >= -1 &&
      config.similarity_threshold <= 1 &&
      config.number_of_queries >= 1 &&
      config.number_of_queries <= 10 &&
      config.vector_weight >= 0 &&
      config.vector_weight <= 1 &&
      config.keyword_weight >= 0 &&
      config.keyword_weight <= 1 &&
      (!(
        config.rag_strategy === "basic" ||
        config.rag_strategy.includes("hybrid")
      ) || config.vector_weight + config.keyword_weight > 0),
  );
  const canRun = useMemo(
    () => query.trim().length > 0 && query.length <= 4000 && configs.length > 0 && configIsValid && !running,
    [query, configs.length, configIsValid, running],
  );

  useEffect(() => {
    if (settings && configs.length === 0) {
      setConfigs([fromSettings(settings, 0), fromSettings(settings, 1)]);
    }
  }, [settings, configs.length]);

  if (!settings) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-slate-500">
        <Loader2 size={16} className="mr-2 animate-spin" /> Loading settings…
      </div>
    );
  }

  const updateConfig = (index: number, patch: Partial<PlaygroundConfig>) => {
    setConfigs((current) =>
      current.map((config, currentIndex) =>
        currentIndex === index ? { ...config, ...patch } : config,
      ),
    );
  };

  const updateMetadataFilter = (index: number, key: string, value: string) => {
    const current = configs[index];
    if (!current) return;
    updateConfig(index, {
      metadata_filters: {
        ...current.metadata_filters,
        [key]: value ? [value] : [],
      },
    });
  };

  const run = async () => {
    if (!canRun) return;
    setRunning(true);
    setError(null);
    setResults([]);
    try {
      const response = await apiClient.post<RetrievalPlaygroundResult[]>(
        `/api/projects/${projectId}/retrieval-playground`,
        { query: query.trim(), configurations: configs },
      );
      setResults(Array.isArray(response.data) ? response.data : []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Retrieval comparison failed");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="custom-scrollbar h-full space-y-5 overflow-y-auto p-5 text-white">
      <div>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-300/15 bg-violet-300/[0.07] text-violet-200">
            <FlaskConical size={16} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-200">Retrieval Playground</h3>
            <p className="mt-0.5 text-[10px] text-slate-600">Compare up to three read-only retrieval runs.</p>
          </div>
        </div>
        <p className="mt-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3 text-[11px] leading-5 text-slate-500">
          The backend retrieves and reranks evidence without generating an answer or changing project settings.
        </p>
      </div>

      <label className="block text-xs text-slate-500">
        Evaluation query
        <textarea
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          rows={3}
          maxLength={4000}
          placeholder="Enter a Persian or English test query…"
          dir="auto"
          className="mt-1.5 w-full resize-y rounded-2xl border border-white/[0.09] bg-white/[0.035] p-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-700 focus:border-cyan-300/30"
        />
        <span className="mt-1 block text-right text-[10px] text-slate-700">{query.length} / 4000</span>
      </label>

      <div className="space-y-3">
        {configs.map((config, index) => {
          const isMultiQuery = config.rag_strategy.includes("multi-query");
          const isHybrid = config.rag_strategy === "basic" || config.rag_strategy.includes("hybrid");
          return (
            <section key={index} className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5">
              <div className="flex items-center gap-2 border-b border-white/[0.06] pb-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-cyan-300/[0.08] text-[10px] font-bold text-cyan-200">
                  {index + 1}
                </span>
                <input
                  value={config.name}
                  maxLength={80}
                  onChange={(event) => updateConfig(index, { name: event.target.value })}
                  className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-slate-200 outline-none"
                  aria-label={`Configuration ${index + 1} name`}
                />
                {configs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setConfigs((current) => current.filter((_, currentIndex) => currentIndex !== index))}
                    className="rounded-lg p-1.5 text-slate-600 transition hover:bg-rose-400/[0.08] hover:text-rose-300"
                    aria-label={`Remove ${config.name}`}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <label className="col-span-2 text-slate-500">
                  Strategy
                  <select
                    value={config.rag_strategy}
                    onChange={(event) => updateConfig(index, { rag_strategy: event.target.value as RagStrategy })}
                    className={fieldClass}
                  >
                    <option value="vector">Vector</option>
                    <option value="basic">Basic hybrid</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="multi-query-vector">Multi-query vector</option>
                    <option value="multi-query-hybrid">Multi-query hybrid</option>
                  </select>
                </label>
                <label className="text-slate-500">
                  Vector backend
                  <select
                    value={config.vector_backend ?? ""}
                    onChange={(event) => updateConfig(index, { vector_backend: (event.target.value || null) as PlaygroundConfig["vector_backend"] })}
                    className={fieldClass}
                  >
                    <option value="">Backend default</option>
                    <option value="oracle_exact">Oracle exact</option>
                    <option value="oracle_hnsw">Oracle HNSW</option>
                    <option value="local">Local baseline</option>
                  </select>
                </label>
                <label className="text-slate-500">
                  Keyword backend
                  <select
                    value={config.keyword_backend ?? ""}
                    onChange={(event) => updateConfig(index, { keyword_backend: (event.target.value || null) as PlaygroundConfig["keyword_backend"] })}
                    className={fieldClass}
                  >
                    <option value="">Backend default</option>
                    <option value="local_bm25">bm25s · default</option>
                    <option value="oracle_text_hybrid">Oracle Text</option>
                  </select>
                </label>
                <label className="text-slate-500">
                  Candidate chunks
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={config.chunks_per_search}
                    onChange={(event) => updateConfig(index, { chunks_per_search: Number(event.target.value) })}
                    className={fieldClass}
                  />
                </label>
                <label className="text-slate-500">
                  Final context
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={config.final_context_size}
                    onChange={(event) => updateConfig(index, { final_context_size: Number(event.target.value) })}
                    className={fieldClass}
                  />
                </label>
                <label className="text-slate-500">
                  Similarity threshold
                  <input
                    type="number"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={config.similarity_threshold}
                    onChange={(event) => updateConfig(index, { similarity_threshold: Number(event.target.value) })}
                    className={fieldClass}
                  />
                </label>
                {isMultiQuery && (
                  <label className="text-slate-500">
                    Query variations
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={config.number_of_queries}
                      onChange={(event) => updateConfig(index, { number_of_queries: Number(event.target.value) })}
                      className={fieldClass}
                    />
                  </label>
                )}
              </div>

              {isHybrid && (
                <div className="mt-3 rounded-xl border border-white/[0.06] bg-black/10 p-3">
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>Vector {config.vector_weight.toFixed(1)}</span>
                    <span>Keyword {config.keyword_weight.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.1}
                    value={config.vector_weight}
                    onChange={(event) => {
                      const vectorWeight = Number(event.target.value);
                      updateConfig(index, { vector_weight: vectorWeight, keyword_weight: 1 - vectorWeight });
                    }}
                    className="mt-2 w-full accent-cyan-400"
                    aria-label="Vector and keyword weight"
                  />
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                <span className="rounded-full border border-emerald-300/15 bg-emerald-300/[0.06] px-2.5 py-1 text-emerald-300">
                  Reranker always on
                </span>
                <label className="flex items-center gap-1.5 rounded-full border border-white/[0.07] px-2.5 py-1 text-slate-400">
                  <input
                    type="checkbox"
                    checked={config.cross_language_enabled}
                    onChange={(event) =>
                      updateConfig(index, {
                        cross_language_enabled: event.target.checked,
                        cross_language_targets: event.target.checked ? ["fa", "en"] : [],
                      })
                    }
                    className="accent-cyan-400"
                  />
                  Cross-language
                </label>
                <label className="flex items-center gap-1.5 rounded-full border border-white/[0.07] px-2.5 py-1 text-slate-400">
                  <input
                    type="checkbox"
                    checked={config.source_priority_enabled}
                    onChange={(event) => updateConfig(index, { source_priority_enabled: event.target.checked })}
                    className="accent-cyan-400"
                  />
                  Source priority
                </label>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <select
                  value={String((config.metadata_filters.languages as string[] | undefined)?.[0] ?? "")}
                  onChange={(event) => updateMetadataFilter(index, "languages", event.target.value)}
                  className={fieldClass.replace("mt-1.5 ", "")}
                  aria-label="Filter by language"
                >
                  <option value="">Any language</option>
                  <option value="fa">Persian</option>
                  <option value="en">English</option>
                  <option value="mixed">Mixed</option>
                </select>
                <select
                  value={String((config.metadata_filters.content_types as string[] | undefined)?.[0] ?? "")}
                  onChange={(event) => updateMetadataFilter(index, "content_types", event.target.value)}
                  className={fieldClass.replace("mt-1.5 ", "")}
                  aria-label="Filter by content type"
                >
                  <option value="">Any content</option>
                  <option value="text">Text</option>
                  <option value="table">Table</option>
                  <option value="image">Image</option>
                  <option value="code">Code</option>
                </select>
              </div>
              <input
                placeholder="TOC section prefix · optional"
                value={String(config.metadata_filters.section_prefix ?? "")}
                onChange={(event) =>
                  updateConfig(index, {
                    metadata_filters: {
                      ...config.metadata_filters,
                      section_prefix: event.target.value || null,
                    },
                  })
                }
                className={`${fieldClass.replace("mt-1.5 ", "")} mt-2`}
              />
            </section>
          );
        })}
      </div>

      <div className="flex gap-2">
        {configs.length < 3 && (
          <button
            type="button"
            onClick={() => setConfigs((current) => [...current, fromSettings(settings, current.length)])}
            className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] px-3 py-2 text-xs text-slate-400 transition hover:border-cyan-300/20 hover:text-cyan-200"
          >
            <Plus size={13} /> Add configuration
          </button>
        )}
        <button
          type="button"
          onClick={run}
          disabled={!canRun}
          className="ml-auto flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-300 to-indigo-300 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {running ? <Loader2 size={15} className="animate-spin" /> : <BarChart3 size={15} />}
          {running ? "Comparing…" : "Compare retrieval"}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-400/20 bg-rose-400/[0.07] p-3 text-xs leading-5 text-rose-200">
          {error}
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-3 border-t border-white/[0.07] pt-5">
          <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Comparison results</h4>
          {results.map((result, resultIndex) => (
            <section key={`${result.name}-${resultIndex}`} className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5">
              <div className="flex items-center justify-between gap-3">
                <strong className="truncate text-sm text-slate-200">{result.name}</strong>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-cyan-300/[0.07] px-2 py-1 text-[10px] text-cyan-200">
                  <Clock3 size={10} /> {result.debug.elapsed_ms.toFixed(0)} ms
                </span>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-1.5">
                {[
                  [FileSearch, result.citations?.length ?? 0, "Sources"],
                  [Layers3, result.texts?.length ?? 0, "Texts"],
                  [Table2, result.tables?.length ?? 0, "Tables"],
                  [ImageIcon, result.images?.length ?? 0, "Images"],
                ].map(([Icon, value, label]) => {
                  const MetricIcon = Icon as typeof FileSearch;
                  return (
                    <div key={String(label)} className="rounded-xl border border-white/[0.06] bg-black/10 p-2 text-center">
                      <MetricIcon size={12} className="mx-auto text-slate-500" />
                      <p className="mt-1 text-xs font-semibold text-slate-300">{String(value)}</p>
                      <p className="text-[9px] text-slate-700">{String(label)}</p>
                    </div>
                  );
                })}
              </div>

              {result.debug.queries && result.debug.queries.length > 0 && (
                <div className="mt-3 text-[10px] leading-4 text-slate-500" dir="auto">
                  Queries: {result.debug.queries.join(" · ")}
                </div>
              )}

              <div className="mt-3 space-y-2">
                {(result.debug.snapshots.final ?? []).map((chunk, rank) => (
                  <div key={`${chunk.id}-${rank}`} className="rounded-xl border border-white/[0.07] bg-black/10 p-2.5 text-xs">
                    <div className="flex justify-between gap-2 text-[10px] text-slate-600">
                      <span>#{rank + 1} · page {chunk.page_number ?? "—"}</span>
                      <span className="font-mono text-cyan-300">{score(chunk as unknown as Record<string, unknown>)}</span>
                    </div>
                    <p className="mt-1.5 line-clamp-3 leading-5 text-slate-300" dir="auto">{chunk.content}</p>
                    {chunk.section_path && <p className="mt-1 truncate text-[10px] text-indigo-300/60">{chunk.section_path}</p>}
                  </div>
                ))}
              </div>

              {(result.debug.snapshots.final ?? []).length === 0 && (
                <p className="mt-3 rounded-xl border border-dashed border-white/[0.08] p-3 text-center text-xs text-slate-600">
                  No chunks passed this configuration.
                </p>
              )}

              <details className="mt-3 text-[10px] text-slate-500">
                <summary className="cursor-pointer select-none hover:text-slate-300">Pipeline stages</summary>
                <ol className="mt-2 space-y-1 border-l border-white/[0.07] pl-3">
                  {result.debug.stages.map((stage, stageIndex) => (
                    <li key={`${stage.stage_id}-${stageIndex}`}>
                      {stage.label} · {stage.duration_ms ?? 0} ms
                    </li>
                  ))}
                </ol>
              </details>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
