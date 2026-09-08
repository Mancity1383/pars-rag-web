"use client";

import { FileRejection, useDropzone } from "react-dropzone";
import {
  FileText,
  Settings,
  Plus,
  Upload,
  Globe,
  File,
  Presentation,
  Loader2,
  Trash2,
  Info,
  FlaskConical,
  Image as ImageIcon,
} from "lucide-react";
import { ProjectSettings, ProjectDocument } from "@/lib/types";
import { useState } from "react";
import toast from "react-hot-toast";
import { ProcessingPipeline } from "./ProcessingPipeline";
import { RetrievalPlayground } from "./RetrievalPlayground";

// Constants
const STRATEGY_OPTIONS = [
  {
    value: "vector",
    label: "Vector Search",
    description: "Semantic similarity matching",
  },
  {
    value: "hybrid",
    label: "Hybrid Search",
    description: "Semantic + keyword matching",
  },
  {
    value: "multi-query-vector",
    label: "Multi-Query Vector",
    description: "Multiple semantic queries",
  },
  {
    value: "multi-query-hybrid",
    label: "Multi-Query Hybrid",
    description: "Multiple hybrid queries",
  },
];

const IMAGE_OCR_OPTIONS: Array<{
  value: ProjectSettings["image_ocr_mode"];
  label: string;
  description: string;
}> = [
  {
    value: "auto",
    label: "Auto · adaptive fallback (recommended)",
    description: "PaddleOCR first; Tesseract runs only when the result is uncertain.",
  },
  {
    value: "best-quality",
    label: "Best quality · compare both",
    description: "Runs PaddleOCR and Tesseract and keeps the stronger accepted result.",
  },
  {
    value: "paddle",
    label: "PaddleOCR PP-OCRv5 only",
    description: "Uses PaddleOCR only, with no Tesseract fallback.",
  },
  {
    value: "tesseract",
    label: "Tesseract only",
    description: "Uses Tesseract only, with no PaddleOCR fallback.",
  },
  {
    value: "disabled",
    label: "OCR disabled",
    description: "Indexes only the filename caption and preserved image payload.",
  },
];

// Utility functions
const documentUtils = {
  formatFileSize: (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  },

  formatTimeAgo: (dateString: string) => {
    const diffInHours = Math.floor(
      (Date.now() - new Date(dateString).getTime()) / (1000 * 60 * 60)
    );
    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return diffInDays < 7
      ? `${diffInDays}d ago`
      : new Date(dateString).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
  },

  getIcon: (doc: ProjectDocument) => {
    if (doc.source_url) return <Globe size={14} className="text-gray-400" />;
    const type = doc.file_type.toLowerCase();
    if (type.includes("pdf"))
      return <FileText size={14} className="text-gray-400" />;
    if (type.includes("ppt") || type.includes("presentation"))
      return <Presentation size={14} className="text-gray-400" />;
    if (type.includes("word") || type.includes("document"))
      return <File size={14} className="text-gray-400" />;
    if (type.startsWith("image/"))
      return <ImageIcon size={14} className="text-gray-400" />;
    return <FileText size={14} className="text-gray-400" />;
  },

  getDisplayName: (doc: ProjectDocument) => {
    if (!doc.source_url) return doc.filename;
    try {
      const url = new URL(doc.source_url);
      return `${url.hostname}${url.pathname}`;
    } catch {
      return doc.source_url;
    }
  },

  getSize: (doc: ProjectDocument) =>
    doc.source_url ? "Website" : documentUtils.formatFileSize(doc.file_size),

};

// Reusable Components
const SliderField = ({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  disabled,
  info,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled: boolean;
  info?: string;
}) => (
  <div className="space-y-2">
    <div className="flex justify-between items-center">
      <label className="text-xs text-gray-400">{label}</label>
      <span className="text-xs text-gray-300 bg-[#252525] px-2 py-1 rounded">
        {value}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={onChange}
      disabled={disabled}
      className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer disabled:opacity-50 slider"
    />
    <div className="flex justify-between text-xs text-gray-500">
      <span>{min}</span>
      <span>{max}</span>
    </div>
    {info && <div className="text-xs text-gray-500 mt-1">{info}</div>}
  </div>
);

const StatusAlert = ({
  type,
  message,
}: {
  type: "error" | "loading";
  message: string;
}) => (
  <div
    className={`border rounded-lg p-3 backdrop-blur-sm ${
      type === "error"
        ? "bg-red-500/5 border-red-500/10"
        : "bg-blue-500/5 border-blue-500/10"
    }`}
  >
    <div className="flex items-center gap-3">
      {type === "error" ? (
        <Info size={14} className="text-red-400 flex-shrink-0" />
      ) : (
        <div className="w-3 h-3 border border-blue-400 border-t-transparent rounded-full animate-spin flex-shrink-0"></div>
      )}
      <span
        className={`text-sm ${
          type === "error" ? "text-red-300" : "text-blue-300"
        }`}
      >
        {message}
      </span>
    </div>
  </div>
);

// Main Component
interface KnowledgeBaseSidebarProps {
  projectId: string;
  activeTab: "documents" | "playground" | "settings";
  onSetActiveTab: (tab: "documents" | "playground" | "settings") => void;
  projectDocuments: ProjectDocument[];
  onDocumentUpload: (docs: File[]) => Promise<void>;
  onDocumentDelete: (docId: string) => Promise<void>;
  onOpenDocument: (docId: string) => void;
  onUrlAdd: (url: string) => Promise<void>;
  projectSettings: ProjectSettings | null;
  settingsError: string | null;
  settingsLoading: boolean;
  onUpdateSettings: (updates: Partial<ProjectSettings>) => void;
  onApplySettings: () => void;
}

export function KnowledgeBaseSidebar({
  projectId,
  activeTab,
  onSetActiveTab,
  projectDocuments,
  onDocumentUpload,
  onDocumentDelete,
  onOpenDocument,
  onUrlAdd,
  projectSettings,
  settingsError,
  settingsLoading,
  onUpdateSettings,
  onApplySettings,
}: KnowledgeBaseSidebarProps) {
  const [urlInput, setUrlInput] = useState("");
  const [isAddingUrl, setIsAddingUrl] = useState(false);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDropAccepted: (files) => {
      const accepted = files.filter((file) => {
        const isImage = file.type.startsWith("image/");
        if (isImage && file.size > 25_000_000) {
          toast.error(`${file.name}: images must be 25 MB or smaller`);
          return false;
        }
        return true;
      });
      if (accepted.length > 0) void onDocumentUpload(accepted);
    },
    onDropRejected: (rejections: FileRejection[]) => {
      for (const rejection of rejections) {
        const reason = rejection.errors[0]?.message ?? "unsupported file";
        toast.error(`${rejection.file.name}: ${reason}`);
      }
    },
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        [".docx"],
      "application/msword": [".doc"],
      "application/vnd.openxmlformats-officedocument.presentationml.presentation":
        [".pptx"],
      "application/vnd.ms-powerpoint": [".ppt"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
        [".xlsx", ".xlsm", ".xltx", ".xltm"],
      "application/vnd.ms-excel": [".xls"],
      "text/csv": [".csv"],
      "text/tab-separated-values": [".tsv"],
      "text/plain": [".txt"],
      "text/markdown": [".md"],
      "text/html": [".html", ".htm"],
      "application/json": [".json"],
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/webp": [".webp"],
      "image/gif": [".gif"],
      "image/bmp": [".bmp"],
      "image/tiff": [".tif", ".tiff"],
    },
    maxSize: 100_000_000,
    multiple: true,
  });

  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim() || isAddingUrl) return;

    setIsAddingUrl(true);
    try {
      await onUrlAdd(urlInput.trim());
      setUrlInput("");
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "Failed to add website",
      );
    } finally {
      setIsAddingUrl(false);
    }
  };

  const getCandidateCount = () => {
    if (!projectSettings) return 0;
    const isMultiQuery = projectSettings.rag_strategy.includes("multi-query");
    return (
      projectSettings.chunks_per_search *
      (isMultiQuery ? projectSettings.number_of_queries : 1)
    );
  };

  const isMultiQuery = projectSettings?.rag_strategy?.includes("multi-query");
  const isHybrid = projectSettings?.rag_strategy?.includes("hybrid");
  const isEmbeddingLocked = projectDocuments.length > 0;

  return (
    <div className="w-80 max-lg:w-full max-lg:min-h-[70vh] bg-[#1a1a1a] border border-gray-700 h-full flex flex-col rounded-xl">
      {/* Header */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium text-gray-100 flex items-center gap-2">
            <div className="w-6 h-6 bg-blue-500/20 border border-blue-500/30 rounded-md flex items-center justify-center">
              <FileText size={14} className="text-blue-400" />
            </div>
            Knowledge Base
          </h2>
          <button
            onClick={() => onSetActiveTab("documents")}
            className="p-2 text-gray-400 hover:text-gray-300 hover:bg-[#2a2a2a] rounded-md transition-colors"
            title="Add documents"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-700 bg-[#1e1e1e]">
        {[
          {
            id: "documents",
            icon: FileText,
            label: "Documents",
            badge: projectDocuments.length,
          },
          {
            id: "playground",
            icon: FlaskConical,
            label: "Test",
          },
          {
            id: "settings",
            icon: Settings,
            label: "Settings",
            error: settingsError,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => onSetActiveTab(tab.id as "documents" | "playground" | "settings")}
            className={`flex-1 py-3 px-4 text-sm font-medium border-b-2 transition-all duration-200 flex items-center justify-center gap-2 ${
              activeTab === tab.id
                ? "border-blue-400 text-blue-400 bg-blue-500/5"
                : "border-transparent text-gray-400 hover:text-gray-300 hover:bg-[#2a2a2a]"
            }`}
          >
            <tab.icon size={14} />
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge > 0 && (
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${
                  activeTab === tab.id
                    ? "bg-blue-400/20 text-blue-300"
                    : "bg-gray-600 text-gray-400"
                }`}
              >
                {tab.badge}
              </span>
            )}
            {tab.error && (
              <div className="w-2 h-2 bg-red-400 rounded-full"></div>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === "documents" ? (
          <div className="p-6 space-y-8 bg-[#1a1a1a] text-white h-full overflow-y-auto custom-scrollbar">
            {/* Upload Section */}
            <section className="space-y-6">
              <h3 className="text-sm font-medium text-gray-200">Add Sources</h3>

              {/* File Upload */}
              <div
                {...getRootProps()}
                className={`border border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer ${
                  isDragActive
                    ? "border-gray-600 bg-[#252525]"
                    : "border-gray-700 hover:border-gray-600 bg-[#202020] hover:bg-[#252525]"
                }`}
              >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#252525] border border-gray-700 flex items-center justify-center">
                    <Upload className="h-5 w-5 text-gray-400" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-200 font-medium">
                      {isDragActive
                        ? "Drop files here"
                        : "Drop files or click to upload"}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {isDragActive
                        ? "Release to upload"
                        : "PDF, Office, text, HTML, JSON and images"}
                    </p>
                    {!isDragActive && (
                      <p className="text-[10px] text-gray-500 mt-1">
                        Documents up to 100 MB · images up to 25 MB
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* URL Input */}
              <div className="flex items-center gap-3">
                <div className="flex-1 border-t border-gray-800"></div>
                <span className="text-xs text-gray-500 px-2">OR</span>
                <div className="flex-1 border-t border-gray-800"></div>
              </div>

              <form onSubmit={handleUrlSubmit} className="space-y-3">
                <div className="relative">
                  <Globe
                    size={14}
                    className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    placeholder="Paste website URL"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    disabled={isAddingUrl}
                    className="w-full pl-10 pr-4 py-3 bg-[#252525] border border-gray-700 rounded-lg focus:outline-none focus:border-gray-600 disabled:opacity-50 text-sm text-gray-100 placeholder:text-gray-400 transition-colors"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!urlInput.trim() || isAddingUrl}
                  className="w-full px-4 py-3 bg-white hover:bg-gray-100 disabled:bg-gray-600 disabled:cursor-not-allowed text-black disabled:text-gray-400 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2"
                >
                  {isAddingUrl ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Adding website...
                    </>
                  ) : (
                    <>
                      <Plus size={14} />
                      Add website
                    </>
                  )}
                </button>
              </form>
            </section>

            <hr className="border-gray-800" />

            {/* Documents List */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-gray-200">Sources</h3>
                <span className="text-xs text-gray-400 bg-[#252525] px-2 py-1 rounded">
                  {projectDocuments.length}
                </span>
              </div>

              {projectDocuments.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-12 h-12 bg-[#252525] border border-gray-700 rounded-lg mx-auto mb-4 flex items-center justify-center">
                    <FileText size={18} className="text-gray-400" />
                  </div>
                  <p className="text-sm text-gray-400 mb-1">
                    No sources added yet
                  </p>
                  <p className="text-xs text-gray-500">
                    Upload files or add websites to get started
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {[...projectDocuments]
                    .sort(
                      (a, b) =>
                        new Date(b.created_at).getTime() -
                        new Date(a.created_at).getTime()
                    )
                    .map((doc) => (
                      <div
                        key={doc.id}
                        onClick={() => onOpenDocument(doc.id)}
                        className="group bg-[#202020] hover:bg-[#252525] border border-gray-800 hover:border-gray-700 rounded-lg p-3 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0 w-7 h-7 bg-[#252525] border border-gray-700 rounded-md flex items-center justify-center">
                            {documentUtils.getIcon(doc)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="text-sm font-medium text-gray-200 truncate group-hover:text-white transition-colors">
                                {documentUtils.getDisplayName(doc)}
                              </h4>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDocumentDelete(doc.id);
                                }}
                                className="p-1 text-gray-500 hover:text-gray-300 hover:bg-[#2a2a2a] rounded transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                                title="Delete source"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                            <div className="flex items-center justify-between mt-1">
                              <div className="flex items-center gap-2 text-xs text-gray-500">
                                <span>{documentUtils.getSize(doc)}</span>
                                <span>•</span>
                                <span>
                                  {documentUtils.formatTimeAgo(doc.created_at)}
                                </span>
                              </div>
                              {doc.processing_status &&
                                doc.processing_status !== "completed" && (
                                  <div className="mt-2.5 pt-2 border-t border-gray-800">
                                    <ProcessingPipeline document={doc} compact={true} />
                                  </div>
                                )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </section>
          </div>
        ) : activeTab === "playground" ? (
          <RetrievalPlayground projectId={projectId} settings={projectSettings} />
        ) : (
          <div className="p-6 space-y-8 bg-[#1a1a1a] text-white h-full overflow-y-auto custom-scrollbar">
            {/* Status Alerts */}
            {settingsError && (
              <StatusAlert type="error" message={settingsError} />
            )}
            {settingsLoading && (
              <StatusAlert type="loading" message="Applying settings..." />
            )}

            {projectSettings ? (
              <div
                className={`space-y-8 ${
                  settingsLoading ? "opacity-50 pointer-events-none" : ""
                }`}
              >
                {/* Embedding Model */}
                <section className="space-y-4">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-gray-200">
                      Embedding Model
                    </h3>
                    <div
                      className="w-3 h-3 bg-amber-500/20 border border-amber-500/20 rounded-full flex items-center justify-center"
                      title={
                        isEmbeddingLocked
                          ? "Locked (documents uploaded)"
                          : "Locked after first document upload"
                      }
                    >
                      <Info size={8} className="text-amber-400" />
                    </div>
                  </div>
                  <div className="w-full p-3 bg-[#252525] border border-gray-700 rounded-lg text-sm text-gray-100 break-all">
                    {projectSettings.embedding_model}
                  </div>
                  <p className="text-xs text-amber-400/60">
                    {isEmbeddingLocked
                      ? "Fixed for this index. Changing it requires re-indexing."
                      : "Configured by the backend environment."}
                  </p>
                </section>

                <hr className="border-gray-800" />

                {/* Search Strategy */}
                <section className="space-y-4">
                  <h3 className="text-sm font-medium text-gray-200">
                    Search Strategy
                  </h3>
                  <div className="space-y-2">
                    {STRATEGY_OPTIONS.map((strategy) => (
                      <label
                        key={strategy.value}
                        className={`block p-3 rounded-lg border cursor-pointer transition-colors ${
                          projectSettings.rag_strategy === strategy.value
                            ? "border-gray-600 bg-[#252525]"
                            : "border-gray-800 bg-[#202020] hover:border-gray-700"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="ragStrategy"
                            value={strategy.value}
                            checked={
                              projectSettings.rag_strategy === strategy.value
                            }
                            onChange={(e) =>
                              onUpdateSettings({
                                rag_strategy: e.target
                                  .value as ProjectSettings["rag_strategy"],
                              })
                            }
                            disabled={settingsLoading}
                            className="w-4 h-4 text-gray-400 bg-transparent border-gray-500 focus:ring-0"
                          />
                          <div className="flex-1">
                            <div className="text-sm font-medium text-gray-200">
                              {strategy.label}
                            </div>
                            <div className="text-xs text-gray-400 mt-0.5">
                              {strategy.description}
                            </div>
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                </section>

                <hr className="border-gray-800" />

                {/* Search Parameters */}
                <section className="space-y-5">
                  <h3 className="text-sm font-medium text-gray-200">
                    Search Parameters
                  </h3>

                  <SliderField
                    label="Chunks per Search"
                    value={projectSettings.chunks_per_search}
                    min={1}
                    max={200}
                    onChange={(e) =>
                      onUpdateSettings({
                        chunks_per_search: parseInt(e.target.value),
                      })
                    }
                    disabled={settingsLoading}
                  />

                  <SliderField
                    label="Final Context Size"
                    value={projectSettings.final_context_size}
                    min={1}
                    max={40}
                    onChange={(e) =>
                      onUpdateSettings({
                        final_context_size: parseInt(e.target.value),
                      })
                    }
                    disabled={settingsLoading}
                  />

                  <SliderField
                    label="Similarity Threshold"
                    value={projectSettings.similarity_threshold}
                    min={0.0}
                    max={1.0}
                    step={0.05}
                    onChange={(e) =>
                      onUpdateSettings({
                        similarity_threshold: parseFloat(e.target.value),
                      })
                    }
                    disabled={settingsLoading}
                  />

                  {isMultiQuery && (
                    <div className="pt-2 border-t border-gray-800">
                      <SliderField
                        label="Number of Queries"
                        value={projectSettings.number_of_queries}
                        min={1}
                        max={10}
                        onChange={(e) =>
                          onUpdateSettings({
                            number_of_queries: parseInt(e.target.value),
                          })
                        }
                        disabled={settingsLoading}
                      />
                    </div>
                  )}
                </section>

                {/* Hybrid Search Weights */}
                {isHybrid && (
                  <>
                    <hr className="border-gray-800" />
                    <section className="space-y-4">
                      <h3 className="text-sm font-medium text-gray-200">
                        Search Weights
                      </h3>
                      <SliderField
                        label="Vector Weight"
                        value={projectSettings.vector_weight}
                        min={0.1}
                        max={0.9}
                        step={0.1}
                        onChange={(e) => {
                          const vectorWeight = parseFloat(e.target.value);
                          onUpdateSettings({
                            vector_weight: vectorWeight,
                            keyword_weight: 1 - vectorWeight,
                          });
                        }}
                        disabled={settingsLoading}
                        info={`Keyword weight: ${projectSettings.keyword_weight.toFixed(
                          1
                        )} (auto-calculated)`}
                      />
                    </section>
                  </>
                )}

                <hr className="border-gray-800" />

                {/* Reranking */}
                <section className="space-y-4">
                  <h3 className="text-sm font-medium text-gray-200">
                    Reranking
                  </h3>
                  <p className="text-xs text-emerald-400">
                    Always enabled for retrieval quality
                  </p>
                  <div className="space-y-2">
                    <label className="text-xs text-gray-400">Configured model</label>
                    <div className="w-full p-2 bg-[#252525] border border-gray-700 rounded-lg text-sm text-gray-300">
                      {projectSettings.reranking_model}
                    </div>
                  </div>
                </section>

                <hr className="border-gray-800" />

                <section className="space-y-4">
                  <h3 className="text-sm font-medium text-gray-200">Image OCR</h3>
                  <select
                    value={projectSettings.image_ocr_mode ?? "auto"}
                    onChange={(event) =>
                      onUpdateSettings({
                        image_ocr_mode: event.target
                          .value as ProjectSettings["image_ocr_mode"],
                      })
                    }
                    disabled={settingsLoading}
                    className="w-full rounded-lg border border-gray-700 bg-[#252525] p-2 text-sm text-gray-100 disabled:opacity-50"
                  >
                    {IMAGE_OCR_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs leading-5 text-gray-400">
                    {
                      IMAGE_OCR_OPTIONS.find(
                        (option) =>
                          option.value ===
                          (projectSettings.image_ocr_mode ?? "auto"),
                      )?.description
                    }
                  </p>
                  <p className="text-xs text-gray-500">
                    Applied to newly uploaded or re-indexed standalone images.
                  </p>
                </section>

                <hr className="border-gray-800" />

                <section className="space-y-4">
                  <h3 className="text-sm font-medium text-gray-200">Retrieval Intelligence</h3>
                  {[
                    ["Cross-language retrieval", "cross_language_enabled"],
                    ["Bounded source priority", "source_priority_enabled"],
                    ["Auto questions & keywords", "auto_enrichment_enabled"],
                    ["TOC hierarchy", "toc_hierarchy_enabled"],
                    ["Context-aware follow-up questions", "history_query_rewrite_enabled"],
                  ].map(([label, key]) => (
                    <label key={key} className="flex items-center justify-between text-sm text-gray-300">
                      <span>{label}</span>
                      <input type="checkbox"
                        checked={Boolean(projectSettings[key as keyof ProjectSettings])}
                        onChange={(event) => onUpdateSettings({ [key]: event.target.checked } as Partial<ProjectSettings>)}
                        disabled={settingsLoading}
                      />
                    </label>
                  ))}
                  {projectSettings.cross_language_enabled && (
                    <label className="block text-xs text-gray-400">Target languages
                      <select multiple value={projectSettings.cross_language_targets ?? []}
                        onChange={(event) => onUpdateSettings({ cross_language_targets: Array.from(event.target.selectedOptions).map((option) => option.value as "fa" | "en") })}
                        className="mt-2 w-full rounded border border-gray-700 bg-[#252525] p-2">
                        <option value="fa">Persian</option><option value="en">English</option>
                      </select>
                    </label>
                  )}
                  {projectSettings.auto_enrichment_enabled && (
                    <div className="grid grid-cols-2 gap-3">
                      <SliderField label="Questions" value={projectSettings.auto_question_count ?? 3} min={0} max={5} onChange={(event) => onUpdateSettings({ auto_question_count: Number(event.target.value) })} disabled={settingsLoading} />
                      <SliderField label="Keywords" value={projectSettings.auto_keyword_count ?? 12} min={0} max={30} onChange={(event) => onUpdateSettings({ auto_keyword_count: Number(event.target.value) })} disabled={settingsLoading} />
                    </div>
                  )}
                  {projectSettings.history_query_rewrite_enabled && (
                    <div className="space-y-2 rounded-lg border border-purple-500/20 bg-purple-500/[0.05] p-3">
                      <SliderField
                        label="Recent chat messages"
                        value={projectSettings.history_query_rewrite_max_messages ?? 6}
                        min={1}
                        max={20}
                        onChange={(event) => onUpdateSettings({ history_query_rewrite_max_messages: Number(event.target.value) })}
                        disabled={settingsLoading}
                      />
                      <p className="text-xs leading-5 text-gray-400">
                        Resolves follow-up references with the LLM before retrieval. The original question is used automatically if rewriting is uncertain or fails.
                      </p>
                    </div>
                  )}
                  <p className="text-xs text-gray-500">Auto enrichment affects newly indexed chunks. Existing chunks require re-indexing.</p>
                </section>

                <hr className="border-gray-800" />

                {/* Retrieval size */}
                <section className="space-y-4">
                  <h3 className="text-sm font-medium text-gray-200">
                    Retrieval Size
                  </h3>
                  <div className="bg-[#252525] border border-gray-700 rounded-lg p-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="text-center">
                        <div className="text-lg font-medium text-gray-100">
                          ≤ {getCandidateCount()}
                        </div>
                        <div className="text-xs text-gray-400">
                          Candidates before fusion
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-medium text-gray-100">
                          {projectSettings.final_context_size}
                        </div>
                        <div className="text-xs text-gray-400">Final context chunks</div>
                      </div>
                    </div>
                    <p className="mt-3 text-[10px] text-gray-500">
                      Actual latency depends on the selected backends and is shown in the pipeline tracer.
                    </p>
                  </div>
                </section>

                {/* Apply Settings Button */}
                <button
                  onClick={onApplySettings}
                  disabled={settingsLoading}
                  className="w-full bg-white hover:bg-gray-100 disabled:bg-gray-600 disabled:text-gray-400 text-black py-3 px-4 rounded-lg transition-all duration-200 font-medium flex items-center justify-center gap-2"
                >
                  <Settings size={16} />
                  {settingsLoading ? "Applying..." : "Apply Settings"}
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="flex items-center gap-3 text-gray-400">
                  <div className="w-4 h-4 border-2 border-gray-600 border-t-gray-400 rounded-full animate-spin"></div>
                  Loading settings...
                </div>
              </div>
            )}

            <style jsx>{`
              .slider::-webkit-slider-thumb {
                appearance: none;
                height: 16px;
                width: 16px;
                background: #9ca3af;
                border-radius: 50%;
                cursor: pointer;
                border: none;
                transition: all 0.2s ease;
              }
              .slider::-webkit-slider-thumb:hover {
                background: #d1d5db;
                transform: scale(1.1);
              }
              .slider::-moz-range-thumb {
                height: 16px;
                width: 16px;
                background: #9ca3af;
                border-radius: 50%;
                cursor: pointer;
                border: none;
              }
            `}</style>
          </div>
        )}
      </div>
    </div>
  );
}
