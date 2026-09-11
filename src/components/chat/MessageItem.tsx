"use client";

import { useState } from "react";
import { Bot, Check, Copy, User } from "lucide-react";
import { BidiText } from "./BidiText";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { Message } from "@/lib/types";

export function MessageItem({ message }: { message: Message }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";
  const dateObj = message.created_at ? new Date(message.created_at) : null;
  const isValidDate = dateObj && !isNaN(dateObj.getTime());
  const time = isValidDate
    ? dateObj.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className={`group flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`relative max-w-[94%] sm:max-w-[86%] ${isUser ? "sm:ml-12" : "sm:mr-12"}`}>
        {/* Avatar & Message Container */}
        <div className="flex items-start gap-3">
          {/* Avatar - Only show for assistant */}
          {!isUser && (
            <div className="mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl border border-cyan-300/15 bg-gradient-to-br from-cyan-300/[0.12] to-indigo-300/[0.1] shadow-lg shadow-cyan-950/20">
              <Bot size={14} className="text-cyan-200" />
            </div>
          )}

          {/* Message Bubble */}
          <div
            className={`rounded-2xl border p-4 shadow-lg transition-all sm:p-5 ${
              isUser
                ? "border-cyan-300/15 bg-gradient-to-br from-sky-500/90 to-indigo-500/90 text-white shadow-indigo-950/20"
                : "border-white/[0.08] bg-white/[0.035] text-gray-100 shadow-black/10 hover:border-cyan-300/15 hover:bg-white/[0.045]"
            }`}
          >
            {isUser ? (
              <div className="whitespace-pre-wrap leading-relaxed text-sm" dir="auto">
                <BidiText text={message.content} />
              </div>
            ) : (
              <MarkdownRenderer content={message.content} />
            )}
          </div>

          {/* User Avatar - Only show for user */}
          {isUser && (
            <div className="mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl border border-indigo-300/15 bg-indigo-300/[0.08]">
              <User size={14} className="text-indigo-200" />
            </div>
          )}
        </div>

        {/* Timestamp */}
        <div
          className={`flex items-center gap-2 mt-2 px-1 ${
            isUser ? "justify-end" : "justify-start ml-10"
          }`}
        >
          <span className="text-xs text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
            {time}
          </span>
          {!isUser && (
            <div className="w-1 h-1 bg-gray-400 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
          )}
          {!isUser && (
            <button
              type="button"
              onClick={() => void copyMessage()}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] text-slate-600 opacity-0 transition hover:bg-white/[0.05] hover:text-cyan-200 focus:opacity-100 group-hover:opacity-100"
              aria-label="Copy answer"
              title="Copy answer"
            >
              {copied ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
              {copied ? "Copied" : "Copy"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
