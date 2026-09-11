"use client";

import { useState } from "react";
import { Loader2, Send, Square } from "lucide-react";

interface ChatInputProps {
  onSendMessage: (message: string) => Promise<void>;
  onStop?: () => void;
  disabled?: boolean;
  isGenerating?: boolean;
}

const MAX_MESSAGE_LENGTH = 20_000;

export function ChatInput({
  onSendMessage,
  onStop,
  disabled,
  isGenerating = false,
}: ChatInputProps) {
  const [message, setMessage] = useState("");

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const content = message.trim();
    if (!content || disabled || isGenerating) return;
    await onSendMessage(content);
    setMessage("");
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void handleSubmit(event);
    }
  };

  return (
    <div className="border-t border-white/[0.07] bg-[#10151d]/95 px-3 py-3 backdrop-blur-xl sm:px-6 sm:py-4">
      <div className="mx-auto max-w-4xl">
        <form onSubmit={handleSubmit}>
          <div className="group relative flex items-end overflow-hidden rounded-2xl border border-white/[0.09] bg-white/[0.045] shadow-[0_16px_55px_rgba(0,0,0,0.22)] transition focus-within:border-cyan-400/35 focus-within:bg-white/[0.06]">
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about your documents, tables, or data…"
              disabled={disabled || isGenerating}
              maxLength={MAX_MESSAGE_LENGTH}
              aria-label="Message"
              rows={1}
              className="min-h-[54px] max-h-36 flex-1 resize-none overflow-y-auto border-0 bg-transparent px-4 py-4 text-sm leading-6 text-slate-100 outline-none placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-55 sm:px-5"
              onInput={(event) => {
                const target = event.target as HTMLTextAreaElement;
                target.style.height = "auto";
                target.style.height = `${Math.min(target.scrollHeight, 144)}px`;
              }}
            />

            <div className="p-2.5">
              {isGenerating ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label="Stop generating"
                  title="Stop generating"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-300/15 bg-rose-400/10 text-rose-200 transition hover:bg-rose-400/20"
                >
                  <Square size={13} fill="currentColor" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={disabled || !message.trim()}
                  aria-label="Send message"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-300 to-sky-500 text-slate-950 shadow-[0_8px_24px_rgba(34,211,238,0.2)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-500 disabled:shadow-none"
                >
                  {disabled ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                </button>
              )}
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between gap-3 px-1 text-[11px] text-slate-600">
            <p className="hidden sm:block">
              <kbd className="rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-slate-500">Enter</kbd>
              {" "}to send · {" "}
              <kbd className="rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-slate-500">Shift + Enter</kbd>
              {" "}for a new line
            </p>
            <p className="ml-auto tabular-nums">
              {message.length > 0
                ? `${message.length.toLocaleString()} / ${MAX_MESSAGE_LENGTH.toLocaleString()}`
                : "Answers are grounded in indexed sources"}
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
