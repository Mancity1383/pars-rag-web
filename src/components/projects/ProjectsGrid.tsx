"use client";

import {
  ArrowUpRight,
  DatabaseZap,
  FileStack,
  FolderKanban,
  Grid3X3,
  Languages,
  List,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";

import type { Project } from "@/lib/types";

interface ProjectsGridProps {
  projects: Project[];
  loading: boolean;
  error: string | null;
  searchQuery: string;
  viewMode: "grid" | "list";
  onSearchChange: (query: string) => void;
  onViewModeChange: (mode: "grid" | "list") => void;
  onProjectClick: (projectId: string) => void;
  onCreateProject: () => void;
  onDeleteProject: (projectId: string) => void;
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function ProjectCard({
  project,
  compact,
  onOpen,
  onDelete,
}: {
  project: Project;
  compact: boolean;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const initial = project.name.trim().charAt(0).toUpperCase() || "P";

  return (
    <article
      className={`card-lift group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101827]/75 ${
        compact ? "min-h-[88px]" : "min-h-[220px]"
      }`}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/40 to-transparent" />
      <button
        type="button"
        onClick={onOpen}
        className={`h-full w-full text-left ${compact ? "flex items-center gap-4 p-4 pr-14" : "p-5"}`}
        aria-label={`Open ${project.name}`}
      >
        <div
          className={`flex shrink-0 items-center justify-center rounded-2xl border border-cyan-300/15 bg-gradient-to-br from-cyan-400/15 to-indigo-400/15 font-bold text-cyan-100 shadow-inner shadow-white/[0.04] ${
            compact ? "h-11 w-11 text-base" : "h-12 w-12 text-lg"
          }`}
        >
          {initial}
        </div>

        <div className={compact ? "min-w-0 flex-1" : "mt-6"}>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h3 className="truncate text-[15px] font-semibold text-slate-100 transition group-hover:text-cyan-100">
                {project.name}
              </h3>
              <p className={`${compact ? "mt-1 truncate" : "mt-2 line-clamp-2 min-h-10"} text-xs leading-5 text-slate-500`}>
                {project.description || "A private workspace for grounded document intelligence."}
              </p>
            </div>
            {!compact && (
              <ArrowUpRight
                size={17}
                className="mt-0.5 shrink-0 text-slate-600 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-cyan-300"
              />
            )}
          </div>

          <div className={`${compact ? "mt-1" : "mt-5 border-t border-white/[0.06] pt-4"} flex items-center gap-2 text-[10px] text-slate-600`}>
            <FolderKanban size={12} />
            <span>Created {formatDate(project.created_at)}</span>
          </div>
        </div>
      </button>

      <button
        type="button"
        onClick={onDelete}
        className="absolute right-3 top-3 rounded-xl border border-transparent p-2 text-slate-600 opacity-0 transition hover:border-rose-400/20 hover:bg-rose-400/[0.08] hover:text-rose-300 focus:opacity-100 group-hover:opacity-100"
        aria-label={`Delete ${project.name}`}
        title="Delete project"
      >
        <Trash2 size={14} />
      </button>
    </article>
  );
}

export function ProjectsGrid({
  projects,
  loading,
  error,
  searchQuery,
  viewMode,
  onSearchChange,
  onViewModeChange,
  onProjectClick,
  onCreateProject,
  onDeleteProject,
}: ProjectsGridProps) {
  return (
    <div className="soft-grid min-h-full flex-1 overflow-y-auto text-white">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-7 lg:px-10 lg:py-9">
        <section className="glass-panel relative overflow-hidden rounded-[28px] px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
          <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-indigo-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 left-1/4 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />

          <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-300/15 bg-cyan-300/[0.06] px-3 py-1.5 text-[11px] font-medium text-cyan-200">
                <Sparkles size={13} /> Persian + English enterprise RAG
              </div>
              <h1 className="max-w-2xl text-3xl font-semibold leading-tight tracking-[-0.035em] text-slate-50 sm:text-4xl lg:text-[44px]">
                Turn complex documents into grounded answers.
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-400 sm:text-[15px]">
                Build focused knowledge workspaces, inspect every processing stage,
                compare retrieval strategies and verify answers against exact sources.
              </p>
            </div>

            <button
              type="button"
              onClick={onCreateProject}
              disabled={loading}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-300 to-indigo-300 px-5 py-3 text-sm font-bold text-slate-950 shadow-xl shadow-cyan-950/30 transition hover:-translate-y-0.5 hover:brightness-105 disabled:translate-y-0 disabled:opacity-50"
            >
              <Plus size={17} /> Create workspace
            </button>
          </div>

          <div className="relative mt-8 grid gap-2 sm:grid-cols-3">
            {[
              { icon: Languages, value: "FA + EN", label: "Cross-language retrieval" },
              { icon: ShieldCheck, value: "Claim-level", label: "Citation verification" },
              { icon: DatabaseZap, value: "RAG + SQL", label: "Documents and spreadsheets" },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-black/10 px-4 py-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.05] text-cyan-300">
                  <item.icon size={16} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-200">{item.value}</p>
                  <p className="mt-0.5 text-[10px] text-slate-600">{item.label}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <FileStack size={17} className="text-cyan-300" />
                <h2 className="text-lg font-semibold text-slate-100">Your workspaces</h2>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                {projects.length} {projects.length === 1 ? "workspace" : "workspaces"} available
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label className="relative min-w-0 flex-1 sm:w-72">
                <span className="sr-only">Search projects</span>
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600" />
                <input
                  type="search"
                  placeholder="Search workspaces"
                  value={searchQuery}
                  onChange={(event) => onSearchChange(event.target.value)}
                  disabled={loading}
                  className="w-full rounded-2xl border border-white/[0.08] bg-white/[0.035] py-2.5 pl-10 pr-4 text-sm text-slate-200 outline-none transition placeholder:text-slate-700 focus:border-cyan-300/30 focus:bg-white/[0.05]"
                />
              </label>
              <div className="flex rounded-2xl border border-white/[0.08] bg-white/[0.035] p-1">
                {([
                  ["grid", Grid3X3, "Grid view"],
                  ["list", List, "List view"],
                ] as const).map(([mode, Icon, label]) => (
                  <button
                    type="button"
                    key={mode}
                    onClick={() => onViewModeChange(mode)}
                    className={`rounded-xl p-2 transition ${
                      viewMode === mode ? "bg-white/[0.09] text-cyan-200" : "text-slate-600 hover:text-slate-300"
                    }`}
                    aria-label={label}
                    aria-pressed={viewMode === mode}
                  >
                    <Icon size={15} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-5 rounded-2xl border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          )}

          {projects.length === 0 ? (
            <div className="glass-panel flex min-h-[320px] items-center justify-center rounded-[28px] p-8 text-center">
              <div className="max-w-md">
                <div className="brand-mark mx-auto flex h-14 w-14 items-center justify-center rounded-2xl">
                  {searchQuery ? <Search size={21} /> : <Plus size={22} />}
                </div>
                <h3 className="mt-5 text-xl font-semibold text-slate-100">
                  {searchQuery ? "No matching workspace" : "Create your first workspace"}
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  {searchQuery
                    ? "Try a different name or clear the current search."
                    : "Add PDFs, Office files, images, websites and spreadsheets, then ask questions with traceable evidence."}
                </p>
                <button
                  type="button"
                  onClick={searchQuery ? () => onSearchChange("") : onCreateProject}
                  className="mt-6 rounded-xl border border-cyan-300/20 bg-cyan-300/[0.08] px-4 py-2.5 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-300/[0.12]"
                >
                  {searchQuery ? "Clear search" : "Create workspace"}
                </button>
              </div>
            </div>
          ) : (
            <div className={viewMode === "grid" ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" : "space-y-3"}>
              {projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  compact={viewMode === "list"}
                  onOpen={() => onProjectClick(project.id)}
                  onDelete={() => onDeleteProject(project.id)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
