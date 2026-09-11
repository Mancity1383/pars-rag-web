import { Sidebar } from "@/components/layout/Sidebar";
import { SystemStatus } from "@/components/layout/SystemStatus";
import Link from "next/link";
import { FolderKanban, Sparkles } from "lucide-react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="app-background flex h-dvh overflow-hidden">
      <Sidebar />
      <div className="min-w-0 flex-1 flex flex-col">
        <header className="z-30 flex h-16 shrink-0 items-center justify-between border-b border-white/[0.07] bg-[#0a0f1b]/90 px-4 backdrop-blur-xl md:hidden">
          <Link href="/projects" className="flex items-center gap-2.5 font-medium text-slate-100">
            <span className="brand-mark flex h-9 w-9 items-center justify-center rounded-xl">
              <Sparkles size={16} />
            </span>
            <span className="text-sm font-bold tracking-[0.08em]">PARS RAG</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/projects"
              aria-label="Projects"
              className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-400"
            >
              <FolderKanban size={16} />
            </Link>
            <SystemStatus compact />
          </div>
        </header>
        <main className="min-h-0 flex-1 flex flex-col">{children}</main>
      </div>
    </div>
  );
}
