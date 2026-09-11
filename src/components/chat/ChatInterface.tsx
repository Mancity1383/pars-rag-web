"use client";

import Link from "next/link";
import { ArrowLeft, Database, Download, MessageSquare, Plus, ShieldCheck, Sparkles } from "lucide-react";

import type { ChatWithMessages } from "@/lib/types";
import { ChatInput } from "./ChatInput";
import { ErrorDisplay } from "./ErrorDisplay";
import { MessageList } from "./MessageList";
import type { PipelineStageEvent } from "./RAGPipelineTracer";

interface ChatInterfaceProps {
  chat?: ChatWithMessages;
  projectId?: string;
  onSendMessage: (content: string) => Promise<void>;
  onStop?: () => void;
  isLoading: boolean;
  error: string | null;
  onDismissError: () => void;
  onCreateNewChat?: () => void;
  streamingMessage?: string;
  isStreaming?: boolean;
  agentStatus?: string;
  pipelineStages?: PipelineStageEvent[];
}

const CHAT_FEATURES = [
  { icon: Database, label: "Search documents, tables, and images" },
  { icon: ShieldCheck, label: "Verify claim-level citations" },
  { icon: Sparkles, label: "Ask naturally in Persian or English" },
];

function exportConversation(chat: ChatWithMessages) {
  const markdown = [
    `# ${chat.title || "Pars RAG conversation"}`,
    "",
    ...chat.messages.flatMap((message) => {
      const citations = (message.citations ?? []).flatMap((citation, index) => {
        const location = citation.sheet
          ? `sheet ${citation.sheet}`
          : citation.page != null
            ? `page ${citation.page}${citation.page_end != null && citation.page_end !== citation.page ? `–${citation.page_end}` : ""}`
            : "location not recorded";
        return [`- [${index + 1}] ${citation.filename} · ${location}`];
      });
      return [
        `## ${message.role === "user" ? "Question" : "Answer"}`,
        "",
        message.content,
        ...(citations.length > 0 ? ["", "### Sources", ...citations] : []),
        "",
      ];
    }),
  ].join("\n");
  const blob = new Blob([`\uFEFF${markdown}`], { type: "text/markdown;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = `${(chat.title || "pars-rag-chat").replace(/[\\/:*?"<>|]+/g, "-").trim() || "pars-rag-chat"}.md`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

export function ChatInterface({
  chat,
  projectId,
  onSendMessage,
  onStop,
  isLoading,
  error,
  onDismissError,
  onCreateNewChat,
  streamingMessage,
  isStreaming = false,
  agentStatus,
  pipelineStages = [],
}: ChatInterfaceProps) {
  return (
    <div className="h-full min-h-0 p-2 sm:p-4">
      <div className="glass-panel flex h-full flex-col overflow-hidden rounded-2xl text-white shadow-[0_28px_90px_rgba(0,0,0,0.28)]">
        {projectId && (
          <header className="sticky top-0 z-10 border-b border-white/[0.07] bg-[#10151d]/88 backdrop-blur-xl">
            <div className="mx-auto flex max-w-4xl items-center gap-3 px-3 py-3 sm:px-6 sm:py-4">
              <Link
                href={`/projects/${projectId}`}
                aria-label="Back to project"
                title="Back to project"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-slate-400 transition hover:border-cyan-300/25 hover:bg-cyan-300/10 hover:text-cyan-100"
              >
                <ArrowLeft size={16} />
              </Link>

              <div className="brand-mark flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                <MessageSquare size={16} className="text-slate-950" />
              </div>

              <div className="min-w-0 flex-1">
                <h1 className="truncate text-sm font-semibold text-slate-100">
                  {chat?.title || "New conversation"}
                </h1>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <ShieldCheck size={11} className="text-emerald-400" />
                  Citation-grounded project chat
                </p>
              </div>

              <div className="hidden items-center gap-2 rounded-full border border-emerald-300/10 bg-emerald-300/[0.06] px-2.5 py-1 text-[10px] font-medium text-emerald-200 sm:flex">
                <span className={`h-1.5 w-1.5 rounded-full ${isStreaming ? "animate-pulse bg-cyan-300" : "bg-emerald-400"}`} />
                {isStreaming ? "RAG running" : "Ready"}
              </div>
              {chat && chat.messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => exportConversation(chat)}
                  aria-label="Export conversation as Markdown"
                  title="Export conversation as Markdown"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-slate-500 transition hover:border-cyan-300/20 hover:text-cyan-200"
                >
                  <Download size={15} />
                </button>
              )}
            </div>
          </header>
        )}

        {error && <ErrorDisplay error={error} onDismiss={onDismissError} />}

        {chat ? (
          <>
            <MessageList
              messages={chat.messages}
              isLoading={isLoading}
              streamingMessage={streamingMessage}
              isStreaming={isStreaming}
              agentStatus={agentStatus}
              pipelineStages={pipelineStages}
              onSuggestedPrompt={onSendMessage}
            />
            <ChatInput
              onSendMessage={onSendMessage}
              onStop={onStop}
              disabled={isLoading && !isStreaming}
              isGenerating={isStreaming || isLoading}
            />
          </>
        ) : (
          <div className="soft-grid flex flex-1 items-center justify-center overflow-y-auto">
            <div className="mx-auto max-w-lg px-6 py-12 text-center">
              <div className="brand-mark mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl shadow-[0_18px_45px_rgba(34,211,238,0.18)]">
                <MessageSquare size={25} className="text-slate-950" />
              </div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">Grounded intelligence</p>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-100">Start with your knowledge</h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-400">
                Ask questions across Persian and English sources. Pars RAG retrieves evidence, builds a bounded context, and links answers back to their sources.
              </p>

              <div className="my-7 grid gap-2 text-left sm:grid-cols-3">
                {CHAT_FEATURES.map(({ icon: Icon, label }) => (
                  <div key={label} className="rounded-xl border border-white/[0.07] bg-white/[0.035] p-3 text-xs leading-5 text-slate-400">
                    <Icon size={15} className="mb-2 text-cyan-300" />
                    {label}
                  </div>
                ))}
              </div>

              {onCreateNewChat && (
                <button
                  onClick={onCreateNewChat}
                  disabled={isLoading}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-300 to-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-[0_14px_35px_rgba(34,211,238,0.18)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus size={16} />
                  Start conversation
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
