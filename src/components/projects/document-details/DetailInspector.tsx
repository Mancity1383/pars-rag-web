import { useEffect, useState } from "react";
import { Eye, Loader2, Save } from "lucide-react";
import Image from "next/image";

interface OriginalContent {
  text?: string;
  summary?: string;
  summary_status?: "generated" | "skipped" | "failed" | "manual_edit";
  tables?: string[];
  images?: string[];
}

interface InspectedChunk {
  id?: string;
  type?: string[];
  content: string;
  original_content?: OriginalContent;
  is_enabled?: boolean;
  revision?: number;
  section_path?: string;
  toc_path?: string[];
  auto_metadata?: Record<string, unknown>;
  generated_questions?: string[];
  generated_keywords?: string[];
}

interface DetailInspectorProps {
  selectedChunk: InspectedChunk | null;
  isProcessingComplete: boolean;
  onSaveChunk: (
    chunkId: string,
    payload: { content?: string; is_enabled: boolean; auto_metadata: Record<string, unknown>; reason?: string }
  ) => Promise<void>;
}

export function DetailInspector({
  selectedChunk,
  isProcessingComplete,
  onSaveChunk,
}: DetailInspectorProps) {
  const [tabSelection, setTabSelection] = useState<{
    chunkId?: string;
    tab: "summary" | "original";
  }>({ tab: "summary" });
  const detailTab =
    tabSelection.chunkId === selectedChunk?.id ? tabSelection.tab : "summary";
  const setDetailTab = (tab: "summary" | "original") =>
    setTabSelection({ chunkId: selectedChunk?.id, tab });
  const [draftContent, setDraftContent] = useState("");
  const [draftEnabled, setDraftEnabled] = useState(true);
  const [draftMetadata, setDraftMetadata] = useState("{}");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setDraftContent(selectedChunk?.content ?? "");
    setDraftEnabled(selectedChunk?.is_enabled ?? true);
    setDraftMetadata(JSON.stringify(selectedChunk?.auto_metadata ?? {}, null, 2));
    setReason("");
    setSaveError(null);
  }, [selectedChunk?.id, selectedChunk?.content, selectedChunk?.is_enabled, selectedChunk?.auto_metadata]);

  const save = async () => {
    if (!selectedChunk?.id) return;
    setSaving(true);
    setSaveError(null);
    try {
      const metadata = JSON.parse(draftMetadata) as Record<string, unknown>;
      await onSaveChunk(selectedChunk.id, {
        ...(draftContent !== selectedChunk.content ? { content: draftContent } : {}),
        is_enabled: draftEnabled,
        auto_metadata: metadata,
        reason: reason || undefined,
      });
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Invalid metadata or save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-[40%] bg-[#1e1e1e] border-l border-gray-700 flex flex-col">
      <div className="p-4 border-b border-gray-700">
        <h4 className="font-medium text-gray-100">Detail Inspector</h4>
      </div>

      {selectedChunk ? (
        <div className="flex-1 overflow-y-auto">
          {/* Tab Buttons for all chunks */}
          {selectedChunk?.original_content && (
            <div className="p-4 border-b border-gray-700">
              <div className="flex gap-1">
                <button
                  onClick={() => setDetailTab("summary")}
                  className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                    detailTab === "summary"
                      ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                      : "text-gray-400 hover:text-gray-300 hover:bg-[#2a2a2a]"
                  }`}
                >
                  📄{" "}
                  {selectedChunk.original_content?.summary
                    ? "AI Summary / Index"
                    : "Indexed Content"}
                </button>
                <button
                  onClick={() => setDetailTab("original")}
                  className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                    detailTab === "original"
                      ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                      : "text-gray-400 hover:text-gray-300 hover:bg-[#2a2a2a]"
                  }`}
                >
                  📊 Original Content
                </button>
              </div>
            </div>
          )}

          {/* Content Area */}
          <div className="p-4">
            {detailTab === "summary" && (
              <div className="space-y-4">
                <div className="flex gap-2 flex-wrap">
                  {Array.isArray(selectedChunk.type) &&
                    selectedChunk.type.map((type: string) => (
                      <span
                        key={type}
                        className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                          type === "text"
                            ? "bg-green-500/20 text-green-400 border border-green-500/30"
                            : type === "image"
                            ? "bg-purple-500/20 text-purple-400 border border-purple-500/30"
                            : "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                        }`}
                      >
                        {type.toUpperCase()}
                      </span>
                    ))}
                </div>

                {(selectedChunk.section_path || selectedChunk.toc_path?.length) && (
                  <div className="rounded-lg border border-gray-700 bg-[#252525] p-3 text-xs text-gray-400">
                    <div className="text-gray-300">TOC hierarchy</div>
                    <div className="mt-1">{selectedChunk.toc_path?.join(" › ") || selectedChunk.section_path}</div>
                  </div>
                )}

                {(selectedChunk.generated_questions?.length || selectedChunk.generated_keywords?.length) ? (
                  <div className="space-y-2 rounded-lg border border-gray-700 bg-[#252525] p-3 text-xs">
                    {selectedChunk.generated_questions?.length ? <div><span className="text-gray-500">Quality-gated questions: </span><span className="text-gray-300">{selectedChunk.generated_questions.join(" · ")}</span></div> : null}
                    {selectedChunk.generated_keywords?.length ? <div><span className="text-gray-500">Grounded keywords: </span><span className="text-gray-300">{selectedChunk.generated_keywords.join(", ")}</span></div> : null}
                  </div>
                ) : null}

                <div>
                  <h5 className="text-sm font-medium text-gray-300 mb-2">
                    {selectedChunk.original_content?.summary
                      ? "AI Summary"
                      : selectedChunk.original_content?.summary_status ===
                        "failed"
                      ? "Indexed Content (AI enrichment failed; original indexed)"
                      : selectedChunk.original_content?.summary_status === "manual_edit"
                      ? "Manually edited indexed content"
                      : "Indexed Content (AI enrichment not needed)"}
                  </h5>
                  <div className="text-sm text-gray-400 bg-[#2a2a2a] p-3 rounded-lg border border-gray-600">
                    {selectedChunk.original_content?.summary ||
                      selectedChunk.content}
                  </div>
                </div>
              </div>
            )}

            {detailTab === "original" && (
              <div className="space-y-4">
                {/* Display original content */}
                {selectedChunk.original_content?.text && (
                  <div>
                    <h5 className="text-sm font-medium text-gray-300 mb-2">
                      Original Text
                    </h5>
                    <div className="text-sm text-gray-400 bg-[#2a2a2a] p-3 rounded-lg border border-gray-600 max-h-40 overflow-y-auto">
                      {selectedChunk.original_content.text}
                    </div>
                  </div>
                )}

                {/* Display tables */}
                {selectedChunk.original_content?.tables &&
                  selectedChunk.original_content.tables.length > 0 && (
                    <div>
                      <h5 className="text-sm font-medium text-gray-300 mb-2">
                        Tables ({selectedChunk.original_content.tables.length})
                      </h5>
                      {selectedChunk.original_content.tables.map(
                        (table: string, index: number) => (
                          <div
                            key={index}
                            className="bg-[#2a2a2a] border border-gray-600 rounded-lg p-4 overflow-auto max-h-96 mb-2 text-xs text-gray-300"
                            dangerouslySetInnerHTML={{
                              __html: table || "No table data available",
                            }}
                          />
                        )
                      )}
                    </div>
                  )}

                {/* Display images */}
                {selectedChunk.original_content?.images &&
                  selectedChunk.original_content.images.length > 0 && (
                    <div>
                      <h5 className="text-sm font-medium text-gray-300 mb-2">
                        Images ({selectedChunk.original_content.images.length})
                      </h5>
                      {selectedChunk.original_content.images.map(
                        (image: string, index: number) => (
                          <div
                            key={index}
                            className="bg-[#2a2a2a] border border-gray-600 rounded-lg p-4 mb-2"
                          >
                            <Image
                              src={
                                image.startsWith("data:image")
                                  ? image
                                  : `data:image/jpeg;base64,${image}`
                              }
                              alt={`Document image ${index + 1}`}
                              width={1200}
                              height={800}
                              unoptimized
                              className="max-w-full h-auto rounded object-contain"
                              style={{ maxHeight: "300px" }}
                            />
                          </div>
                        )
                      )}
                    </div>
                  )}
              </div>
            )}

            <div className="mt-6 space-y-3 border-t border-gray-700 pt-4">
              <div className="flex items-center justify-between">
                <h5 className="text-sm font-medium text-gray-200">Chunk editor</h5>
                <span className="text-xs text-gray-500">revision {selectedChunk.revision ?? 1}</span>
              </div>
              <label className="flex items-center gap-2 text-xs text-gray-300">
                <input type="checkbox" checked={draftEnabled} onChange={(event) => setDraftEnabled(event.target.checked)} />Searchable
              </label>
              <textarea value={draftContent} onChange={(event) => setDraftContent(event.target.value)} rows={8}
                className="w-full rounded-lg border border-gray-700 bg-[#252525] p-3 text-sm text-gray-200 outline-none focus:border-blue-500" />
              <div>
                <label className="text-xs text-gray-400">Auto metadata (JSON)</label>
                <textarea value={draftMetadata} onChange={(event) => setDraftMetadata(event.target.value)} rows={5}
                  className="mt-1 w-full rounded-lg border border-gray-700 bg-[#252525] p-2 font-mono text-xs text-gray-300 outline-none" />
              </div>
              <input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Edit reason (optional)"
                className="w-full rounded-lg border border-gray-700 bg-[#252525] p-2 text-xs text-gray-300 outline-none" />
              {saveError && <div className="text-xs text-red-400">{saveError}</div>}
              <button onClick={save} disabled={saving || !draftContent.trim()}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-500 p-2 text-sm font-medium disabled:opacity-50">
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}Save & partial re-index
              </button>
              <div className="text-xs text-gray-500">The source payload is preserved; only this chunk receives a new embedding.</div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center text-gray-500">
            <div className="w-12 h-12 bg-[#2a2a2a] border border-gray-600 rounded-lg mx-auto mb-3 flex items-center justify-center">
              <Eye size={24} className="text-gray-400" />
            </div>
            <p className="text-sm">
              {isProcessingComplete
                ? "Select a chunk to inspect details"
                : "Chunks will be available when processing completes"}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
