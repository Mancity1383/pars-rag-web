"use client";

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  FileStack,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import type { Chat, Project } from "@/lib/types";

interface ConversationsListProps {
  project: Project;
  conversations: Chat[];
  documentCount: number;
  error: string | null;
  loading: boolean;
  onCreateNewChat: () => void;
  onChatClick: (chatId: string) => void;
  onDeleteChat: (chatId: string) => void;
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function ConversationsList({
  project,
  conversations,
  documentCount,
  error,
  loading,
  onCreateNewChat,
  onChatClick,
  onDeleteChat,
}: ConversationsListProps) {
  const [search, setSearch] = useState("");
  const [oldestFirst, setOldestFirst] = useState(false);

  const visibleConversations = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase();
    return [...conversations]
      .filter((chat) => !needle || chat.title.toLocaleLowerCase().includes(needle))
      .sort((left, right) => {
        const delta = new Date(right.created_at).getTime() - new Date(left.created_at).getTime();
        return oldestFirst ? -delta : delta;
      });
  }, [conversations, oldestFirst, search]);

  return (
    <section className="glass-panel flex min-h-[520px] min-w-0 flex-1 flex-col overflow-hidden rounded-[26px]">
      <div className="relative overflow-hidden border-b border-white/[0.07] px-5 py-6 sm:px-7">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="relative">
          <Link
            href="/projects"
            className="mb-5 inline-flex items-center gap-2 text-xs font-medium text-slate-500 transition hover:text-cyan-300"
          >
            <ArrowLeft size={13} /> All workspaces
          </Link>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 max-w-2xl">
              <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-300/70">
                <ShieldCheck size={12} /> Grounded knowledge workspace
              </div>
              <h1 className="truncate text-2xl font-semibold tracking-[-0.025em] text-slate-50" dir="auto">
                {project.name}
              </h1>
              <p className="mt-2 line-clamp-2 max-w-xl text-sm leading-6 text-slate-500" dir="auto">
                {project.description || "Ask verifiable questions across the sources in this workspace."}
              </p>
            </div>

            <button
              type="button"
              onClick={onCreateNewChat}
              disabled={loading}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-300 to-indigo-300 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-950/20 transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-50"
            >
              <Plus size={16} /> {loading ? "Creating…" : "New conversation"}
            </button>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.035] px-3 py-2 text-xs text-slate-400">
              <FileStack size={14} className="text-cyan-300" />
              <strong className="font-semibold text-slate-200">{documentCount}</strong> sources
            </div>
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.035] px-3 py-2 text-xs text-slate-400">
              <MessageSquare size={14} className="text-indigo-300" />
              <strong className="font-semibold text-slate-200">{conversations.length}</strong> conversations
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="mx-5 mt-5 rounded-2xl border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200 sm:mx-7">
          {error}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-7">
        <div className="mx-auto max-w-4xl">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              Conversations
            </h2>
            {conversations.length > 1 && (
              <button
                type="button"
                onClick={() => setOldestFirst((current) => !current)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.035] px-2.5 py-1 text-[10px] text-slate-500 transition hover:border-cyan-300/20 hover:text-cyan-200"
              >
                <ArrowUpDown size={11} /> {oldestFirst ? "oldest first" : "newest first"}
              </button>
            )}
          </div>

          {conversations.length > 3 && (
            <label className="relative mb-4 block">
              <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search conversations…"
                className="w-full rounded-2xl border border-white/[0.08] bg-white/[0.025] py-3 pl-10 pr-4 text-sm text-slate-200 outline-none transition placeholder:text-slate-600 focus:border-cyan-300/25 focus:bg-white/[0.04]"
              />
            </label>
          )}

          {conversations.length === 0 ? (
            <div className="flex min-h-[280px] items-center justify-center rounded-3xl border border-dashed border-white/[0.09] bg-white/[0.018] p-7 text-center">
              <div className="max-w-md">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-300/15 bg-indigo-300/[0.07] text-indigo-200">
                  <MessageSquare size={21} />
                </div>
                <h3 className="mt-5 text-lg font-semibold text-slate-100">Start with a grounded question</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Each answer can include exact page, section, row and chunk evidence from your uploaded sources.
                </p>
                <button
                  type="button"
                  onClick={onCreateNewChat}
                  disabled={loading}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-300/[0.08] px-4 py-2.5 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-300/[0.13] disabled:opacity-50"
                >
                  <Plus size={15} /> Create first conversation
                </button>
              </div>
            </div>
          ) : visibleConversations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.09] bg-white/[0.018] px-5 py-12 text-center">
              <Search size={20} className="mx-auto text-slate-600" />
              <p className="mt-3 text-sm font-medium text-slate-300">No matching conversation</p>
              <button type="button" onClick={() => setSearch("")} className="mt-2 text-xs text-cyan-300 hover:text-cyan-200">
                Clear search
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleConversations.map((chat, index) => (
                <article
                  key={chat.id}
                  className="group relative overflow-hidden rounded-2xl border border-white/[0.075] bg-white/[0.025] transition hover:border-cyan-300/20 hover:bg-white/[0.045]"
                >
                  <button
                    type="button"
                    onClick={() => onChatClick(chat.id)}
                    className="flex w-full items-center gap-4 p-4 pr-14 text-left"
                    aria-label={`Open ${chat.title}`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-indigo-300/15 bg-indigo-300/[0.07] text-indigo-200">
                      <MessageSquare size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-200" dir="auto">
                        {chat.title || `Conversation ${visibleConversations.length - index}`}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-600">{formatDate(chat.created_at)}</p>
                    </div>
                    <ArrowRight size={15} className="mr-8 text-slate-700 transition group-hover:translate-x-0.5 group-hover:text-cyan-300" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteChat(chat.id)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-2 text-slate-700 opacity-0 transition hover:bg-rose-400/[0.08] hover:text-rose-300 focus:opacity-100 group-hover:opacity-100"
                    aria-label={`Delete ${chat.title}`}
                    title="Delete conversation"
                  >
                    <Trash2 size={14} />
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
