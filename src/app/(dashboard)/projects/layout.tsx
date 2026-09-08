import { Sidebar } from "@/components/layout/Sidebar";
import Link from "next/link";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-dvh bg-[#0d1117] overflow-hidden">
      <Sidebar />
      <div className="min-w-0 flex-1 flex flex-col">
        <header className="md:hidden h-14 shrink-0 border-b border-gray-800 bg-[#1a1a1a] px-4 flex items-center justify-between">
          <Link href="/projects" className="font-medium text-gray-100">
            Pars RAG
          </Link>
          <span className="text-xs text-emerald-400">Local workspace</span>
        </header>
        <main className="min-h-0 flex-1 flex flex-col">{children}</main>
      </div>
    </div>
  );
}
