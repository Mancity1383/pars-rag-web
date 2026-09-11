"use client";

import {
  BookOpenText,
  ExternalLink,
  FolderKanban,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { API_BASE_URL } from "@/lib/api";
import { SystemStatus } from "./SystemStatus";

const COLLAPSE_STORAGE_KEY = "pars-rag:sidebar-collapsed";

export function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setIsCollapsed(window.localStorage.getItem(COLLAPSE_STORAGE_KEY) === "true");
  }, []);

  const toggle = () => {
    setIsCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem(COLLAPSE_STORAGE_KEY, String(next));
      return next;
    });
  };

  return (
    <aside
      className={`relative hidden shrink-0 flex-col border-r border-white/[0.07] bg-[#0a0f1b]/95 text-white backdrop-blur-xl transition-[width] duration-300 md:flex ${
        isCollapsed ? "w-[76px]" : "w-[272px]"
      }`}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,.12),transparent_62%)]" />

      <div className="relative flex h-[76px] items-center justify-between px-4">
        <Link
          href="/projects"
          className={`flex min-w-0 items-center gap-3 ${isCollapsed ? "mx-auto" : ""}`}
          aria-label="Pars RAG projects"
        >
          <div className="brand-mark flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg shadow-cyan-950/40">
            <Sparkles size={19} />
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-[0.08em] text-slate-100">
                PARS RAG
              </p>
              <p className="mt-0.5 truncate text-[10px] text-slate-500">
                Grounded intelligence
              </p>
            </div>
          )}
        </Link>

        {!isCollapsed && (
          <button
            type="button"
            onClick={toggle}
            aria-label="Collapse sidebar"
            className="rounded-xl p-2 text-slate-500 transition hover:bg-white/[0.05] hover:text-slate-200"
          >
            <PanelLeftClose size={16} />
          </button>
        )}
      </div>

      {isCollapsed && (
        <button
          type="button"
          onClick={toggle}
          aria-label="Expand sidebar"
          className="mx-auto mb-3 rounded-xl p-2 text-slate-500 transition hover:bg-white/[0.05] hover:text-slate-200"
        >
          <PanelLeftOpen size={16} />
        </button>
      )}

      <div className="relative px-3">
        <button
          type="button"
          onClick={() => router.push("/projects?new=1")}
          className={`group flex w-full items-center rounded-2xl border border-cyan-300/15 bg-gradient-to-r from-cyan-400/10 to-indigo-400/10 text-sm font-semibold text-cyan-50 shadow-lg shadow-cyan-950/10 transition hover:border-cyan-300/30 hover:from-cyan-400/15 hover:to-indigo-400/15 ${
            isCollapsed ? "justify-center p-3" : "gap-3 px-4 py-3"
          }`}
          title="Create a new project"
        >
          <Plus size={17} className="text-cyan-300 transition group-hover:rotate-90" />
          {!isCollapsed && <span>New workspace</span>}
        </button>
      </div>

      <nav className="relative mt-6 space-y-1 px-3" aria-label="Main navigation">
        {!isCollapsed && (
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">
            Workspace
          </p>
        )}
        <Link
          href="/projects"
          className={`flex items-center rounded-xl text-sm transition ${
            isCollapsed ? "justify-center p-3" : "gap-3 px-3 py-2.5"
          } ${
            pathname.startsWith("/projects")
              ? "border border-white/10 bg-white/[0.07] text-white shadow-sm"
              : "border border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
          }`}
          title="Projects"
        >
          <FolderKanban size={17} className="text-cyan-300" />
          {!isCollapsed && <span>Projects</span>}
        </Link>
        <a
          href={`${API_BASE_URL}/docs`}
          target="_blank"
          rel="noreferrer"
          className={`flex items-center rounded-xl border border-transparent text-sm text-slate-400 transition hover:bg-white/[0.04] hover:text-slate-200 ${
            isCollapsed ? "justify-center p-3" : "gap-3 px-3 py-2.5"
          }`}
          title="Open API documentation"
        >
          <BookOpenText size={17} />
          {!isCollapsed && (
            <>
              <span>API reference</span>
              <ExternalLink size={12} className="ml-auto text-slate-600" />
            </>
          )}
        </a>
      </nav>

      <div className="flex-1" />

      <div className="relative border-t border-white/[0.06] p-3">
        <SystemStatus collapsed={isCollapsed} />
        {!isCollapsed && (
          <p className="mt-3 px-1 text-center text-[9px] uppercase tracking-[0.16em] text-slate-700">
            Local · private · citation first
          </p>
        )}
      </div>
    </aside>
  );
}
