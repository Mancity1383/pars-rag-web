"use client";

import React, { useState } from "react";
import {
  Search,
  Database,
  Sliders,
  Layers,
  Sparkles,
  CheckCircle2,
  Loader2,
  ChevronDown,
  ChevronUp,
  Cpu,
  FileCode,
  FileSearch,
  FolderCode,
  GitBranch,
  ListChecks,
  ShieldCheck,
  Zap,
} from "lucide-react";

export interface PipelineStageDetails extends Record<string, unknown> {
  component?: string;
  code_file?: string;
  checks?: string[];
  source_files?: string[];
  source_locations?: Array<{
    file?: string;
    page?: string | number | null;
    sheet?: string | null;
    section?: string | null;
  }>;
  rewrite_applied?: boolean;
  rewrite_reason?: string;
  rewrite_confidence?: number;
  history_message_count?: number;
  original_query?: string;
  effective_query?: string;
}

export interface PipelineStageEvent {
  stage: string;
  label: string;
  details?: PipelineStageDetails;
  timestamp?: string;
  elapsed_ms?: number;
  sequence?: number;
  run_id?: string;
  status?: "pending" | "running" | "completed" | "failed";
}

interface RAGPipelineTracerProps {
  stages: PipelineStageEvent[];
  activeStatus?: string;
  isComplete?: boolean;
}

const RAG_STAGE_MAP: Record<
  string,
  { title: string; icon: React.ElementType; color: string }
> = {
  normalization: {
    title: "نرمال‌سازی پرسش",
    icon: Search,
    color: "text-blue-400 border-blue-500/30 bg-blue-500/10",
  },
  request_initialization: {
    title: "آماده‌سازی اجرای RAG",
    icon: Cpu,
    color: "text-blue-400 border-blue-500/30 bg-blue-500/10",
  },
  text_to_sql: {
    title: "بررسی مسیر داده‌های جدولی",
    icon: FileCode,
    color: "text-indigo-400 border-indigo-500/30 bg-indigo-500/10",
  },
  relational_executed: {
    title: "اجرای امن پرس‌وجوی SQL",
    icon: Database,
    color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  },
  query_expansion: {
    title: "ساخت پرسش‌های مکمل",
    icon: Sparkles,
    color: "text-purple-400 border-purple-500/30 bg-purple-500/10",
  },
  retrieval: {
    title: "جست‌وجوی ترکیبی Vector + BM25",
    icon: Layers,
    color: "text-cyan-400 border-cyan-500/30 bg-cyan-500/10",
  },
  retrieval_completed: {
    title: "جمع‌آوری chunkهای کاندید",
    icon: CheckCircle2,
    color: "text-cyan-400 border-cyan-500/30 bg-cyan-500/10",
  },
  reranking: {
    title: "رتبه‌بندی مجدد با Cross-Encoder",
    icon: Sliders,
    color: "text-amber-400 border-amber-500/30 bg-amber-500/10",
  },
  quality_filter: {
    title: "حذف تکراری‌ها و کنترل کیفیت",
    icon: ShieldCheck,
    color: "text-rose-400 border-rose-500/30 bg-rose-500/10",
  },
  neighbor_expansion: {
    title: "افزودن chunkهای همسایه",
    icon: Cpu,
    color: "text-teal-400 border-teal-500/30 bg-teal-500/10",
  },
  contextual_query_rewrite: {
    title: "تحلیل تاریخچه گفتگو",
    icon: GitBranch,
    color: "text-purple-400 border-purple-500/30 bg-purple-500/10",
  },
  contextual_query_rewrite_completed: {
    title: "پرسش مستقل برای بازیابی",
    icon: Sparkles,
    color: "text-purple-400 border-purple-500/30 bg-purple-500/10",
  },
  context_group_expansion: {
    title: "اتصال تصویر/جدول به متن توضیحی",
    icon: GitBranch,
    color: "text-sky-400 border-sky-500/30 bg-sky-500/10",
  },
  context_building: {
    title: "ساخت context و citation دقیق",
    icon: Zap,
    color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  },
  llm_generation: {
    title: "تولید پاسخ مستند",
    icon: Sparkles,
    color: "text-violet-400 border-violet-500/30 bg-violet-500/10",
  },
  context_ready: {
    title: "آماده‌سازی نهایی منابع",
    icon: CheckCircle2,
    color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  },
  pipeline_complete: {
    title: "پایان موفق پردازش",
    icon: CheckCircle2,
    color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  },
  pipeline_failed: {
    title: "خطا در پردازش",
    icon: ShieldCheck,
    color: "text-red-400 border-red-500/30 bg-red-500/10",
  },
};

export function RAGPipelineTracer({
  stages = [],
  activeStatus = "",
  isComplete = false,
}: RAGPipelineTracerProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  const lastStage = stages.length > 0 ? stages[stages.length - 1] : null;
  const activeDetails = lastStage?.details;
  const startedAt = stages[0]?.elapsed_ms ?? 0;
  const elapsed = Math.max(0, (lastStage?.elapsed_ms ?? 0) - startedAt);

  return (
    <div className="bg-[#1e232d]/90 border border-slate-700/60 rounded-xl overflow-hidden shadow-lg transition-all text-slate-200">
      {/* Header Bar */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center justify-between p-3 px-4 bg-[#232936]/80 hover:bg-[#282f3e] transition-colors cursor-pointer select-none border-b border-slate-700/50"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 bg-blue-500/10 border border-blue-500/30 rounded-md flex items-center justify-center">
            {isComplete ? (
              <CheckCircle2 size={14} className="text-emerald-400" />
            ) : (
              <Loader2 size={14} className="animate-spin text-blue-400" />
            )}
          </div>
          <span className="text-xs font-semibold tracking-wide text-slate-200">
            مانیتور زنده‌ی RAG
          </span>
          <span className="text-[11px] bg-blue-500/10 text-blue-300 px-2 py-0.5 rounded-full border border-blue-500/20 font-mono">
            {stages.length} رویداد
          </span>
          {lastStage?.run_id && (
            <span className="hidden sm:inline text-[10px] text-slate-500 font-mono" title={lastStage.run_id}>
              اجرا {lastStage.run_id.slice(0, 8)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="truncate max-w-[200px] text-[11px]">
            {activeStatus || (lastStage ? lastStage.label : "Processing query...")}
          </span>
          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </div>
      </div>

      {/* Expanded Stages Body */}
      {isExpanded && (
        <div className="p-3.5 space-y-2.5 bg-[#181c24]/90">
          {lastStage && activeDetails && (
            <div className="rounded-xl border border-blue-500/25 bg-blue-500/[0.06] p-3.5" dir="rtl">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-blue-200">
                  {isComplete ? <CheckCircle2 size={14} /> : <Loader2 size={14} className="animate-spin" />}
                  <span>{isComplete ? "آخرین وضعیت اجرا" : "هم‌اکنون در حال اجرا"}</span>
                </div>
                {activeDetails.component && (
                  <span className="text-[10px] text-slate-400 bg-slate-900/60 border border-slate-700 rounded-md px-2 py-1">
                    {activeDetails.component}
                  </span>
                )}
              </div>

              {activeDetails.code_file && (
                <div className="flex items-start gap-2.5 rounded-lg bg-[#111722] border border-slate-700/70 p-2.5 mb-3" dir="ltr">
                  <FolderCode size={14} className="text-cyan-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-slate-500 mb-1">Executing code file</p>
                    <code className="text-[11px] text-cyan-200 break-all">{activeDetails.code_file}</code>
                  </div>
                </div>
              )}

              {!!activeDetails.checks?.length && (
                <div className="mb-3">
                  <p className="flex items-center gap-1.5 text-[10px] text-slate-400 mb-2">
                    <ListChecks size={13} className="text-emerald-400" />
                    بررسی‌های این مرحله
                  </p>
                  <div className="grid sm:grid-cols-2 gap-1.5">
                    {activeDetails.checks.map((check) => (
                      <div key={check} className="flex items-start gap-2 text-[10px] text-slate-300 bg-slate-900/45 rounded-md px-2.5 py-2">
                        {isComplete ? (
                          <CheckCircle2 size={12} className="text-emerald-400 mt-0.5 shrink-0" />
                        ) : (
                          <Loader2 size={12} className="text-blue-400 animate-spin mt-0.5 shrink-0" />
                        )}
                        <span>{check}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeDetails.effective_query && (
                <div className="mb-3 space-y-2 text-[10px]" dir="rtl">
                  <div className="flex flex-wrap items-center gap-2 text-slate-400">
                    <span className={activeDetails.rewrite_applied ? "text-purple-300" : "text-emerald-300"}>
                      {activeDetails.rewrite_applied ? "بازنویسی اعمال شد" : "پرسش اصلی حفظ شد"}
                    </span>
                    {typeof activeDetails.rewrite_confidence === "number" && (
                      <span>اطمینان {(activeDetails.rewrite_confidence * 100).toFixed(0)}٪</span>
                    )}
                    {typeof activeDetails.history_message_count === "number" && (
                      <span>{activeDetails.history_message_count} پیام تاریخچه</span>
                    )}
                  </div>
                  {activeDetails.rewrite_applied && activeDetails.original_query && (
                    <div className="rounded-md border border-slate-700 bg-slate-900/45 p-2.5">
                      <p className="mb-1 text-slate-500">پرسش اصلی</p>
                      <p className="text-slate-300" dir="auto">{activeDetails.original_query}</p>
                    </div>
                  )}
                  <div className="rounded-md border border-purple-500/20 bg-purple-500/[0.05] p-2.5">
                    <p className="mb-1 text-purple-300/70">پرسش استفاده‌شده برای بازیابی</p>
                    <p className="text-purple-100" dir="auto">{activeDetails.effective_query}</p>
                  </div>
                </div>
              )}

              {!!activeDetails.source_files?.length && (
                <div>
                  <p className="flex items-center gap-1.5 text-[10px] text-slate-400 mb-2">
                    <FileSearch size={13} className="text-amber-400" />
                    فایل‌های منبع استفاده‌شده
                  </p>
                  <div className="space-y-1.5">
                    {(activeDetails.source_locations?.length
                      ? activeDetails.source_locations
                      : activeDetails.source_files.map((file) => ({
                          file,
                          page: null,
                          sheet: null,
                          section: null,
                        }))
                    ).map((source, index) => (
                      <div key={`${source.file}-${index}`} className="flex items-center justify-between gap-3 text-[10px] bg-amber-500/[0.05] border border-amber-500/15 rounded-md px-2.5 py-2">
                        <span className="text-amber-100 truncate" dir="auto">{source.file}</span>
                        <span className="text-slate-500 shrink-0">
                          {source.sheet ? `شیت ${source.sheet}` : source.page ? `صفحه ${source.page}` : ""}
                          {source.section ? ` · ${source.section}` : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {stages.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-slate-400 py-1">
              <Loader2 size={14} className="animate-spin text-blue-400" />
              <span>{activeStatus || "Initializing RAG context retrieval..."}</span>
            </div>
          ) : (
            <div className="space-y-2 relative">
              {stages.map((event, idx) => {
                const stageMeta = RAG_STAGE_MAP[event.stage] || {
                  title: event.stage,
                  icon: Layers,
                  color: "text-slate-400 border-slate-700 bg-slate-800",
                };
                const IconComponent = stageMeta.icon;
                const isLatest = idx === stages.length - 1 && !isComplete;
                const stageDuration = idx === 0
                  ? event.elapsed_ms
                  : event.elapsed_ms != null && stages[idx - 1]?.elapsed_ms != null
                    ? event.elapsed_ms - stages[idx - 1].elapsed_ms!
                    : undefined;

                return (
                  <div
                    key={`${event.stage}-${idx}`}
                    className={`flex items-start gap-3 p-2.5 rounded-lg border transition-all ${
                      isLatest
                        ? "bg-[#232b3b] border-blue-500/40 shadow-sm"
                        : "bg-[#1d222c]/70 border-slate-800"
                    }`}
                  >
                    {/* Stage Icon */}
                    <div
                      className={`w-6 h-6 rounded-md border flex items-center justify-center flex-shrink-0 mt-0.5 ${stageMeta.color}`}
                    >
                      {isLatest ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <IconComponent size={12} />
                      )}
                    </div>

                    {/* Label & Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-200">
                          {stageMeta.title}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          Step {idx + 1}{stageDuration != null ? ` · ${Math.max(0, stageDuration).toFixed(0)} ms` : ""}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                        {event.label}
                      </p>

                      {event.details?.code_file && (
                        <div className="mt-2 flex items-center gap-1.5 text-[10px] font-mono text-cyan-300/90" dir="ltr">
                          <FileCode size={11} className="shrink-0" />
                          <span className="truncate" title={event.details.code_file}>{event.details.code_file}</span>
                        </div>
                      )}

                      {!!event.details?.checks?.length && (
                        <div className="mt-2 space-y-1" dir="rtl">
                          {event.details.checks.map((check) => (
                            <div key={check} className="flex items-start gap-1.5 text-[10px] text-slate-400">
                              {isLatest ? (
                                <Loader2 size={10} className="animate-spin text-blue-400 mt-0.5 shrink-0" />
                              ) : (
                                <CheckCircle2 size={10} className="text-emerald-500 mt-0.5 shrink-0" />
                              )}
                              <span>{check}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {!!event.details?.source_files?.length && (
                        <div className="mt-2 flex flex-wrap gap-1" dir="rtl">
                          {event.details.source_files.map((file) => (
                            <span key={file} className="inline-flex items-center gap-1 text-[10px] text-amber-200 bg-amber-500/[0.07] border border-amber-500/15 rounded px-1.5 py-0.5" title={file}>
                              <FileSearch size={9} />
                              {file}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Detail Metrics */}
                      {event.details && Object.keys(event.details).length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {Object.entries(event.details)
                            .filter(([key]) => !["component", "code_file", "checks", "source_files", "source_locations"].includes(key))
                            .map(([key, val]) => (
                            <span
                              key={key}
                              className="text-[10px] bg-slate-800/90 text-slate-300 px-2 py-0.5 rounded border border-slate-700/60 font-mono"
                            >
                              {key.replace(/_/g, " ")}:{" "}
                              <strong className="text-blue-300 font-normal">
                                {typeof val === "object" ? JSON.stringify(val) : String(val)}
                              </strong>
                            </span>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {stages.length > 0 && (
            <div className="flex items-center justify-between border-t border-slate-800 pt-2.5 mt-2 text-[10px] text-slate-400 font-mono">
              <span>{isComplete ? "پردازش کامل شد" : "پردازش فعال است"}</span>
              <span>{elapsed.toFixed(0)} ms</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
