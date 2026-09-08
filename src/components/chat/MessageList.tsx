import { useEffect, useRef, useState } from "react";
import { MessageItem } from "./MessageItem";
import { BidiText } from "./BidiText";
import { RAGPipelineTracer, PipelineStageEvent } from "./RAGPipelineTracer";
import { FileText, Search, ChevronDown, ChevronUp, Code, Database } from "lucide-react";

import { Citation, Message } from "@/lib/types";

interface MessageListProps {
  messages: Message[];
  isLoading: boolean;
  streamingMessage?: string;
  isStreaming?: boolean;
  agentStatus?: string;
  pipelineStages?: PipelineStageEvent[];
}

export function MessageList({
  messages = [],
  isLoading,
  streamingMessage = "",
  isStreaming = false,
  agentStatus = "",
  pipelineStages = [],
}: MessageListProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [expandedCitations, setExpandedCitations] = useState<Record<string, boolean>>({});

  const toggleCitation = (messageId: string) => {
    setExpandedCitations((prev) => ({
      ...prev,
      [messageId]: !prev[messageId],
    }));
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingMessage, pipelineStages]);

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#1a1a1a]">
      {messages.length === 0 && !isStreaming && !isLoading ? (
        <div className="flex items-center justify-center h-full">
          <div className="text-center text-gray-400 max-w-md mx-auto px-6">
            <div className="w-12 h-12 bg-[#252525] border border-gray-700 rounded-lg mx-auto mb-6 flex items-center justify-center">
              <FileText size={18} className="text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-200 mb-3">
              Start a conversation
            </h3>
            <p className="text-gray-400 leading-relaxed">
              Ask me anything about your documents and I&apos;ll help you find the
              answers.
            </p>
          </div>
        </div>
      ) : (
        <div className="max-w-4xl mx-auto px-6 py-8">
          <div className="space-y-8">
            {messages.map((message) => {
              const isExpanded = !!expandedCitations[message.id];
              const hasCitations =
                message.role === "assistant" &&
                message.citations &&
                message.citations.length > 0;

              return (
                <div key={message.id} className="group">
                  <MessageItem message={message} />

                  {/* Expandable Citations / RAG Sources UI */}
                  {hasCitations && (
                    <div className="mt-3 ml-10">
                      <div className="bg-[#202020] border border-gray-800 rounded-xl overflow-hidden transition-all duration-200">
                        {/* Toggle Header Button */}
                        <button
                          onClick={() => toggleCitation(message.id)}
                          className="w-full flex items-center justify-between p-3 px-4 bg-[#252525]/60 hover:bg-[#252525] transition-colors text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 bg-blue-500/10 border border-blue-500/20 rounded-md flex items-center justify-center">
                              <Search size={13} className="text-blue-400" />
                            </div>
                            <span className="text-xs font-semibold text-gray-200">
                              منابع و نقل‌قول‌های دقیق
                            </span>
                            <span className="text-xs bg-blue-400/10 text-blue-300 px-2 py-0.5 rounded-full border border-blue-400/20">
                              {message.citations!.length} منبع
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-200">
                            <span>{isExpanded ? "بستن جزئیات" : "مشاهده متن منابع"}</span>
                            {isExpanded ? (
                              <ChevronUp size={14} />
                            ) : (
                              <ChevronDown size={14} />
                            )}
                          </div>
                        </button>

                        {/* Collapsible Source List */}
                        {isExpanded && (
                          <div className="p-3 pt-2 space-y-3 border-t border-gray-800 bg-[#1c1c1c]">
                            {message.citations!.map((citation: Citation, citationIndex: number) => (
                              <div
                                key={citationIndex}
                                className="bg-[#252525] hover:bg-[#2a2a2a] rounded-xl p-3 border border-gray-700/60 transition-colors space-y-2"
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="flex-shrink-0 w-7 h-7 bg-blue-500/10 border border-blue-500/20 rounded-md flex items-center justify-center">
                                      <FileText size={13} className="text-blue-400" />
                                    </div>
                                    <div className="min-w-0" dir="auto">
                                      <p className="text-xs font-semibold text-gray-200 truncate">
                                        منبع {citationIndex + 1}: {citation.filename}
                                      </p>
                                      {citation.section && (
                                        <p className="text-[10px] text-blue-300 mt-0.5 truncate">
                                          بخش: {citation.section}
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  <span className="text-[10px] text-gray-400 bg-gray-800 px-2 py-0.5 rounded border border-gray-700">
                                    {citation.sheet
                                      ? `شیت ${citation.sheet}`
                                      : citation.page_end != null && String(citation.page_end) !== String(citation.page)
                                        ? `صفحات ${citation.page} تا ${citation.page_end}`
                                        : `صفحه ${citation.page}`}
                                  </span>
                                </div>


                                {(citation.row || citation.row_start || citation.matched_rows) && (
                                  <div className="flex flex-wrap gap-1.5 text-[10px] text-gray-400">
                                    {citation.row && <span className="bg-gray-800 px-2 py-1 rounded">ردیف {citation.row}</span>}
                                    {citation.row_start && <span className="bg-gray-800 px-2 py-1 rounded">از ردیف {citation.row_start}{citation.row_end ? ` تا ${citation.row_end}` : ""}</span>}
                                    {citation.matched_rows != null && <span className="bg-gray-800 px-2 py-1 rounded">{citation.matched_rows} ردیف منطبق</span>}
                                  </div>
                                )}

                                <div className="space-y-2">
                                  {(citation.excerpts?.length
                                    ? citation.excerpts
                                    : citation.content
                                      ? [{ content: citation.content, chunk_id: citation.chunk_id, section: citation.section }]
                                      : []
                                  ).map((excerpt, excerptIndex) => (
                                    <div key={excerpt.chunk_id || excerptIndex} className="bg-[#1e1e1e] rounded-lg border border-gray-800 overflow-hidden">
                                      <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-gray-800 text-[10px] text-gray-500 font-mono">
                                        <span>نقل‌قول {excerptIndex + 1}{excerpt.section ? ` · ${excerpt.section}` : ""}</span>
                                        <span title={excerpt.chunk_id}>chunk {excerpt.chunk_id?.slice(0, 8) || "—"}</span>
                                      </div>
                                      <div className="text-xs text-gray-300 p-2.5 leading-relaxed whitespace-pre-wrap max-h-56 overflow-y-auto" dir="auto">
                                        <BidiText text={excerpt.content} />
                                      </div>
                                    </div>
                                  ))}
                                  {!citation.content && !citation.excerpts?.length && (
                                    <p className="text-[11px] text-amber-300/80 bg-amber-500/5 border border-amber-500/20 rounded-lg p-2.5" dir="rtl">
                                      متن این citation در پیام قدیمی ذخیره نشده است؛ پاسخ‌های جدید متن دقیق chunk را نمایش می‌دهند.
                                    </p>
                                  )}
                                </div>

                                {/* Text-to-SQL Semantic Plan & Executed SQL */}
                                {citation.text_to_sql && (
                                  <div className="mt-2.5 p-3 bg-[#181818] rounded-xl border border-indigo-500/30 space-y-2.5 text-left dir-ltr">
                                    <div className="flex items-center justify-between border-b border-gray-800 pb-2">
                                      <span className="text-[11px] font-semibold text-indigo-300 flex items-center gap-1.5">
                                        <Code size={13} className="text-indigo-400" />
                                        Text-to-SQL Execution Plan
                                      </span>
                                      <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded border border-indigo-500/20 font-mono">
                                        {citation.text_to_sql.plan_source || "deterministic"}
                                      </span>
                                    </div>

                                    {/* Executed SQL Query */}
                                    {citation.text_to_sql.sql && (
                                      <div>
                                        <p className="text-[10px] font-medium text-gray-400 mb-1 flex items-center gap-1">
                                          <Database size={11} className="text-emerald-400" />
                                          Executed SQL Query on Oracle DB:
                                        </p>
                                        <pre className="text-xs text-emerald-400 bg-[#0d0d0d] p-2.5 rounded-lg border border-gray-800 overflow-x-auto font-mono text-left whitespace-pre-wrap">
                                          {citation.text_to_sql.sql}
                                        </pre>
                                      </div>
                                    )}

                                    {/* Semantic Plan JSON */}
                                    {citation.text_to_sql.plan != null && (
                                      <div>
                                        <p className="text-[10px] font-medium text-gray-400 mb-1 flex items-center gap-1">
                                          <Code size={11} className="text-blue-400" />
                                          Extracted Semantic Plan JSON:
                                        </p>
                                        <pre className="text-xs text-blue-300 bg-[#0d0d0d] p-2.5 rounded-lg border border-gray-800 overflow-x-auto font-mono text-left whitespace-pre-wrap max-h-56">
                                          {JSON.stringify(citation.text_to_sql.plan, null, 2)}
                                        </pre>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Live Streaming & RAG Pipeline Tracer Indicator */}
            {(isStreaming || isLoading || pipelineStages.length > 0) && (
              <div className="space-y-4 mt-4 ml-2 max-w-3xl">
                <RAGPipelineTracer
                  stages={pipelineStages}
                  activeStatus={agentStatus}
                  isComplete={!isLoading && !isStreaming}
                />

                {streamingMessage && (
                  <MessageItem
                    message={{
                      id: "streaming",
                      content: streamingMessage,
                      role: "assistant",
                      created_at: new Date().toISOString(),
                      chat_id: "",
                    }}
                  />
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>
      )}
    </div>
  );
}
