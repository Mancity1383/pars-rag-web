"use client";

import { useState, useEffect, useCallback, type ComponentProps } from "react";
import { apiClient } from "@/lib/api";
import { ProjectDocument } from "@/lib/types";
import toast from "react-hot-toast";
import { GenericStep } from "./document-details/GenericStep";
import { PartitioningStep } from "./document-details/PartitioningStep";
import { ChunkingStep } from "./document-details/ChunkingStep";
import { SummarisingStep } from "./document-details/SummarisingStep";
import { ChunksViewer } from "./document-details/ChunksViewer";
import { PipelineTabs } from "./document-details/PipelineTabs";
import { DetailInspector } from "./document-details/DetailInspector";
import { ModalHeader } from "./document-details/ModalHeader";
import { Modal } from "./document-details/Modal";

interface FileDetailsModalProps {
  document: ProjectDocument;
  onClose: () => void;
}

interface DisplayChunk {
  id: string;
  type: string[];
  content: string;
  original_content?: {
    text?: string;
    summary?: string;
    summary_status?: "generated" | "skipped" | "failed" | "manual_edit";
    tables?: string[];
    images?: string[];
  };
  page?: number;
  chunkIndex: number;
  chars: number;
  is_enabled: boolean;
  revision: number;
  section_path?: string;
  toc_path?: string[];
  auto_metadata?: Record<string, unknown>;
  generated_questions?: string[];
  generated_keywords?: string[];
}

interface ApiChunk {
  id: string;
  type: string[];
  content: string;
  original_content?: DisplayChunk["original_content"];
  page_number?: number;
  chunk_index: number;
  char_count: number;
  is_enabled?: boolean;
  revision?: number;
  section_path?: string;
  toc_path?: string[];
  auto_metadata?: Record<string, unknown>;
  generated_questions?: string[];
  generated_keywords?: string[];
}

interface ProcessingDetails {
  partitioning?: {
    elements_found?: ComponentProps<
      typeof PartitioningStep
    >["elementsFound"];
  };
  chunking?: ComponentProps<typeof ChunkingStep>["chunkingData"];
  summarising?: ComponentProps<typeof SummarisingStep>["summarisingData"];
  vectorization?: ComponentProps<typeof GenericStep>["progress"];
  error?: {
    stage?: string;
    message?: string;
    failed_at?: string;
  } | null;
}

const PIPELINE_STEPS = [
  {
    id: "uploading",
    name: "Local upload",
    description: "Saving the source in the configured local storage",
  },
  {
    id: "queued",
    name: "Queued",
    description: "File queued for processing",
  },
  {
    id: "partitioning",
    name: "Partitioning",
    description: "Processing and extracting text, images, and tables",
  },
  {
    id: "chunking",
    name: "Chunking",
    description: "Creating semantic chunks",
  },
  {
    id: "summarising",
    name: "Summarisation",
    description: "Enhancing content with AI summaries for images and tables",
  },
  {
    id: "vectorization",
    name: "Vectorization & Storage",
    description: "Generating embeddings and storing in vector database",
  },
  {
    id: "completed",
    name: "View Chunks",
    description: "View processed document chunks",
  },
];

export function FileDetailsModal({ document, onClose }: FileDetailsModalProps) {
  const [activeTab, setActiveTab] = useState<string>("uploading");

  const [selectedChunk, setSelectedChunk] = useState<DisplayChunk | null>(null);
  const [chunks, setChunks] = useState<DisplayChunk[]>([]);
  const [chunksLoading, setChunksLoading] = useState(false);
  const [sourcePriority, setSourcePriority] = useState(document.source_priority ?? 0);
  const [savingPriority, setSavingPriority] = useState(false);

  const currentStatus = document.processing_status || "uploading";
  const isProcessingComplete = currentStatus === "completed";
  const processingDetails =
    document?.processing_details as ProcessingDetails | undefined;
  const processingError = processingDetails?.error;
  const isProcessingFailed = currentStatus === "failed";
  const requestedFailedStage = processingError?.stage;
  const failedStage: string =
    requestedFailedStage &&
    PIPELINE_STEPS.some((step) => step.id === requestedFailedStage)
      ? requestedFailedStage
      : "vectorization";
  const currentStep = PIPELINE_STEPS.find((s) => s.id === activeTab);

  const getStepStatus = (stepId: string) => {
    const effectiveStatus = isProcessingFailed ? failedStage : currentStatus;
    const currentPos = PIPELINE_STEPS.findIndex(
      (step) => step.id === effectiveStatus
    );
    const stepPos = PIPELINE_STEPS.findIndex((step) => step.id === stepId);

    if (stepPos < currentPos) return "completed";
    if (stepPos === currentPos) {
      return isProcessingFailed ? "failed" : "processing";
    }
    return "pending";
  };

  // Load chunks when document processing is complete
  const loadChunks = useCallback(async () => {
    if (!document?.project_id || !document?.id) return;

    try {
      setChunksLoading(true);
      const result = await apiClient.get<ApiChunk[]>(
        `/api/projects/${document.project_id}/files/${document.id}/chunks`,
      );

      const chunks = (result.data as ApiChunk[]).map((chunk) => ({
        id: chunk.id,
        type: chunk.type,
        content: chunk.content,
        original_content: chunk.original_content,
        page: chunk.page_number,
        chunkIndex: chunk.chunk_index,
        chars: chunk.char_count,
        is_enabled: chunk.is_enabled ?? true,
        revision: chunk.revision ?? 1,
        section_path: chunk.section_path,
        toc_path: chunk.toc_path,
        auto_metadata: chunk.auto_metadata,
        generated_questions: chunk.generated_questions,
        generated_keywords: chunk.generated_keywords,
      }));

      setChunks(chunks);
    } catch (reason) {
      setChunks([]);
      toast.error(
        reason instanceof Error ? reason.message : "Failed to load chunks",
      );
    } finally {
      setChunksLoading(false);
    }
  }, [document.id, document.project_id]);

  useEffect(() => {
    if (isProcessingComplete) {
      loadChunks();
    }
  }, [isProcessingComplete, loadChunks]);

  useEffect(() => {
    setActiveTab(isProcessingFailed ? failedStage : currentStatus);
    setSelectedChunk(null);
    setChunks([]);
  }, [document.id, currentStatus, failedStage, isProcessingFailed]);

  const saveChunk = async (chunkId: string, payload: { content?: string; is_enabled: boolean; auto_metadata: Record<string, unknown>; reason?: string }) => {
    const response = await apiClient.patch<ApiChunk>(
      `/api/projects/${document.project_id}/files/${document.id}/chunks/${chunkId}`,
      payload,
    );
    const updated = response.data as ApiChunk;
    const display: DisplayChunk = {
      ...selectedChunk!,
      content: updated.content ?? selectedChunk!.content,
      chars: updated.char_count,
      is_enabled: updated.is_enabled ?? true,
      revision: updated.revision ?? 1,
      auto_metadata: updated.auto_metadata,
      original_content: updated.original_content ?? selectedChunk!.original_content,
      generated_questions: updated.generated_questions ?? [],
      generated_keywords: updated.generated_keywords ?? [],
    };
    setChunks((current) => current.map((chunk) => chunk.id === chunkId ? display : chunk));
    setSelectedChunk(display);
    toast.success("Chunk saved");
  };

  const savePriority = async () => {
    setSavingPriority(true);
    try {
      await apiClient.patch<ProjectDocument>(
        `/api/projects/${document.project_id}/files/${document.id}/retrieval-metadata`,
        { source_priority: sourcePriority },
      );
      toast.success("Source priority saved");
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "Failed to save source priority",
      );
    } finally {
      setSavingPriority(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <ModalHeader document={document} onClose={onClose} />

      <PipelineTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
        tabs={PIPELINE_STEPS.map((step) => ({
          id: step.id,
          name: step.name,
          enabled:
            step.id === "completed"
              ? isProcessingComplete
              : getStepStatus(step.id) !== "pending",
          icon: <div></div>,
        }))}
      />

      {isProcessingComplete && (
        <div className="flex items-center gap-3 border-b border-gray-700 bg-[#1e1e1e] px-4 py-2 text-xs text-gray-400">
          <span>Source priority</span>
          <input type="range" min={-1} max={1} step={0.1} value={sourcePriority} onChange={(event) => setSourcePriority(Number(event.target.value))} className="w-32" />
          <span className="w-8 text-gray-200">{sourcePriority.toFixed(1)}</span>
          <button onClick={savePriority} disabled={savingPriority} className="rounded bg-blue-500/20 px-2 py-1 text-blue-300 disabled:opacity-50">{savingPriority ? "Saving…" : "Save"}</button>
          <span className="text-gray-600">bounded to ±15% after relevance scoring</span>
        </div>
      )}

      <div className="flex-1 flex overflow-hidden">
        {/* Main Content */}
        <div className="flex-1 overflow-y-auto bg-[#1a1a1a]">
          {/* Show Chunks Viewer if completed */}
          {activeTab === "completed" && isProcessingComplete && (
            <ChunksViewer
              chunks={chunks}
              chunksLoading={chunksLoading}
              selectedChunk={selectedChunk}
              onSelectChunk={setSelectedChunk}
            />
          )}

          {/* Show Partitioning Step */}
          {activeTab === "partitioning" && (
            <PartitioningStep
              status={getStepStatus("partitioning")}
              elementsFound={processingDetails?.partitioning?.elements_found}
            />
          )}

          {/* Show Chunking Step */}
          {activeTab === "chunking" && (
            <ChunkingStep
              status={getStepStatus("chunking")}
              chunkingData={processingDetails?.chunking}
              chunks={chunks}
              partitioningData={processingDetails?.partitioning}
            />
          )}

          {/* Show Summarising Step */}
          {activeTab === "summarising" && (
            <SummarisingStep
              status={getStepStatus("summarising")}
              summarisingData={processingDetails?.summarising}
            />
          )}

          {/* Show Generic Steps for other steps */}
          {!["completed", "partitioning", "chunking", "summarising"].includes(
            activeTab
          ) && (
            <GenericStep
              stepName={currentStep?.name || "Processing"}
              description={currentStep?.description || "Processing step"}
              status={getStepStatus(activeTab)}
              errorMessage={
                isProcessingFailed && activeTab === failedStage
                  ? processingError?.message
                  : undefined
              }
              progress={
                activeTab === "vectorization"
                  ? processingDetails?.vectorization
                  : undefined
              }
            />
          )}
        </div>

        {/* Detail Inspector */}
        <DetailInspector
          selectedChunk={selectedChunk}
          isProcessingComplete={isProcessingComplete}
          onSaveChunk={saveChunk}
        />
      </div>
    </Modal>
  );
}
