"use client";

import React from "react";
import {
  CheckCircle2,
  Loader2,
  AlertCircle,
  FileText,
  Layers,
  Sparkles,
  Database,
  Cpu,
  Clock,
} from "lucide-react";
import { ProjectDocument } from "@/lib/types";

interface StageConfig {
  id: string;
  label: string;
  description: string;
  icon: React.ElementType;
}

const PREPROCESSING_STAGES: StageConfig[] = [
  {
    id: "uploading",
    label: "File Upload",
    description: "Uploading document file to secure storage",
    icon: FileText,
  },
  {
    id: "queued",
    label: "Queue & Init",
    description: "Scheduled for background processing worker",
    icon: Clock,
  },
  {
    id: "partitioning",
    label: "Content Extraction",
    description: "Parsing text layout, tables, OCR, visual elements",
    icon: Cpu,
  },
  {
    id: "chunking",
    label: "Structure-Aware Chunking",
    description: "Generating semantic AST & context-bound chunks",
    icon: Layers,
  },
  {
    id: "summarising",
    label: "Contextual Enrichment",
    description: "Extracting summaries, entities & visual surrogates",
    icon: Sparkles,
  },
  {
    id: "vectorization",
    label: "Vector & Relational Indexing",
    description: "Embedding into 1024-dim vector space & Oracle DB",
    icon: Database,
  },
];

interface ProcessingPipelineProps {
  document: ProjectDocument;
  compact?: boolean;
}

interface ProcessingPipelineDetails {
  partitioning?: {
    elements_found?: {
      text?: number;
      tables?: number;
      images?: number;
    };
  };
  chunking?: {
    total_chunks?: number;
    context_groups?: number;
    context_group_members?: number;
  };
  chunk_count?: number;
  error?: string | { message?: string } | null;
}

export function ProcessingPipeline({ document, compact = false }: ProcessingPipelineProps) {
  const currentStatus = (document.processing_status || "pending").toLowerCase();
  const details =
    (document.processing_details as ProcessingPipelineDetails | undefined) || {};
  const errorMessage =
    typeof details.error === "string"
      ? details.error
      : details.error?.message;

  const isFailed = currentStatus === "failed";
  const isCompleted = currentStatus === "completed";

  // Calculate current stage index
  const getStageIndex = (status: string) => {
    if (status === "completed") return PREPROCESSING_STAGES.length;
    if (status === "pending" || status === "queued") return 1;
    if (status === "processing") return 2;
    const idx = PREPROCESSING_STAGES.findIndex((s) => s.id === status);
    return idx >= 0 ? idx : 2;
  };

  const currentStageIdx = getStageIndex(currentStatus);
  const progressPercent = isCompleted
    ? 100
    : isFailed
    ? Math.max(10, Math.round((currentStageIdx / PREPROCESSING_STAGES.length) * 100))
    : Math.max(15, Math.round((currentStageIdx / PREPROCESSING_STAGES.length) * 100));

  if (compact) {
    return (
      <div className="space-y-2 py-1">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-300 flex items-center gap-1.5">
            {isFailed ? (
              <span className="text-red-400 flex items-center gap-1">
                <AlertCircle size={13} /> Processing Failed
              </span>
            ) : isCompleted ? (
              <span className="text-emerald-400 flex items-center gap-1">
                <CheckCircle2 size={13} /> Processed
              </span>
            ) : (
              <span className="text-blue-400 flex items-center gap-1">
                <Loader2 size={13} className="animate-spin" />
                {PREPROCESSING_STAGES[Math.min(currentStageIdx, PREPROCESSING_STAGES.length - 1)]?.label || "Processing"}...
              </span>
            )}
          </span>
          <span className="text-slate-400 font-mono">{progressPercent}%</span>
        </div>
        <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              isFailed
                ? "bg-red-500"
                : isCompleted
                ? "bg-emerald-500"
                : "bg-gradient-to-r from-blue-500 to-indigo-500 animate-pulse"
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-xl text-slate-100 space-y-4">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <Layers size={16} className="text-blue-400" /> Preprocessing Pipeline
          </h4>
          <p className="text-xs text-slate-400">
            Document extraction, chunking & vector indexing steps
          </p>
        </div>
        <div className="text-right">
          <span
            className={`text-xs px-2.5 py-1 rounded-full font-mono font-medium border ${
              isCompleted
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                : isFailed
                ? "bg-red-500/10 text-red-400 border-red-500/30"
                : "bg-blue-500/10 text-blue-400 border-blue-500/30"
            }`}
          >
            {progressPercent}% Complete
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-700 ${
            isFailed
              ? "bg-red-500"
              : isCompleted
              ? "bg-gradient-to-r from-emerald-500 to-teal-400"
              : "bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 animate-pulse"
          }`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Vertical Stepper */}
      <div className="space-y-3 pt-1">
        {PREPROCESSING_STAGES.map((stage, idx) => {
          const isDone = isCompleted || idx < currentStageIdx;
          const isCurrent = !isCompleted && !isFailed && idx === currentStageIdx;
          const StageIcon = stage.icon;

          return (
            <div key={stage.id} className="flex items-start gap-3 relative group">
              {/* Connector Line */}
              {idx < PREPROCESSING_STAGES.length - 1 && (
                <div
                  className={`absolute left-3.5 top-7 bottom-0 w-0.5 -ml-px ${
                    isDone ? "bg-emerald-500/40" : "bg-slate-800"
                  }`}
                />
              )}

              {/* Status Circle */}
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
                  isDone
                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/40 shadow-sm shadow-emerald-500/20"
                    : isCurrent
                    ? "bg-blue-500/20 text-blue-400 border border-blue-500/60 ring-2 ring-blue-500/20 animate-pulse"
                    : "bg-slate-800/80 text-slate-500 border border-slate-700/60"
                }`}
              >
                {isDone ? (
                  <CheckCircle2 size={15} />
                ) : isCurrent ? (
                  <Loader2 size={15} className="animate-spin text-blue-400" />
                ) : (
                  <StageIcon size={14} />
                )}
              </div>

              {/* Stage Content */}
              <div className="flex-1 min-w-0 pt-0.5">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-semibold ${
                      isDone
                        ? "text-slate-200"
                        : isCurrent
                        ? "text-blue-300"
                        : "text-slate-400"
                    }`}
                  >
                    {stage.label}
                  </span>
                  {isCurrent && (
                    <span className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded border border-blue-500/20 font-mono">
                      In Progress
                    </span>
                  )}
                  {isDone && (
                    <span className="text-[10px] text-emerald-400 font-mono">Done</span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                  {stage.description}
                </p>

                {/* Processing Metrics Badges */}
                {stage.id === "partitioning" && details.partitioning?.elements_found && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700 font-mono">
                      {details.partitioning.elements_found.text || 0} Text Elements
                    </span>
                    <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700 font-mono">
                      {details.partitioning.elements_found.tables || 0} Tables
                    </span>
                  </div>
                )}

                {stage.id === "chunking" &&
                  (details.chunking?.total_chunks || details.chunk_count) && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <span className="text-[10px] bg-indigo-500/10 text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/20 font-mono">
                      {details.chunking?.total_chunks || details.chunk_count} Chunks Generated
                    </span>
                    {!!details.chunking?.context_groups && (
                      <span className="text-[10px] bg-sky-500/10 text-sky-300 px-2 py-0.5 rounded border border-sky-500/20 font-mono">
                        {details.chunking.context_groups} Context Groups
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Error Banner */}
      {isFailed && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-300 flex items-start gap-2">
          <AlertCircle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Processing Failed</p>
            <p className="text-red-400/90 text-[11px]">
              {errorMessage || "An error occurred during document extraction or vectorization."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
