"use client";

import {
  Briefcase,
  Database,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
} from "lucide-react";
import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";

export function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const router = useRouter();
  const pathname = usePathname();

  const handleProjectsClick = () => {
    router.push("/projects");
  };

  const handleNewProject = () => {
    router.push("/projects");
  };

  return (
    <div
      className={`hidden md:flex bg-[#1a1a1a] text-white flex-col border-r border-gray-800 transition-all duration-300 ${
        isCollapsed ? "w-16" : "w-64"
      }`}
    >
      {/* Header */}
      <div className="p-3 flex items-center justify-between">
        {!isCollapsed && (
          <h1 className="text-lg font-medium text-gray-200">Pars RAG</h1>
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-2 hover:bg-[#252525] rounded-md transition-colors"
        >
          {isCollapsed ? (
            <PanelLeftOpen size={16} className="text-gray-400" />
          ) : (
            <PanelLeftClose size={16} className="text-gray-400" />
          )}
        </button>
      </div>

      {/* New Project Button */}
      <div className="px-3 pb-3">
        <button
          onClick={handleNewProject}
          className={`w-full bg-[#252525] hover:bg-[#2a2a2a] border border-gray-700 hover:border-gray-600 rounded-lg transition-colors flex items-center gap-3 ${
            isCollapsed ? "p-3 justify-center" : "p-3"
          }`}
        >
          <Plus size={16} className="text-gray-400" />
          {!isCollapsed && <span className="text-gray-200">New project</span>}
        </button>
      </div>

      {/* Navigation */}
      {!isCollapsed && (
        <div className="px-3 pb-3">
          <nav className="space-y-1">
            <button
              onClick={handleProjectsClick}
              className={`w-full flex items-center gap-3 p-2 text-sm rounded-md transition-colors ${
                pathname === "/projects"
                  ? "bg-[#252525] text-gray-200 border border-gray-700"
                  : "text-gray-400 hover:bg-[#252525] hover:text-gray-200"
              }`}
            >
              <Briefcase size={16} />
              <span>Projects</span>
            </button>
          </nav>
        </div>
      )}

      {/* Spacer */}
      <div className="flex-1"></div>

      {/* Runtime mode */}
      <div className="p-3 border-t border-gray-800">
        <div
          className={`flex items-center ${
            isCollapsed ? "justify-center" : "gap-3"
          }`}
          title="Local single-user workspace"
        >
          <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <Database size={14} className="text-emerald-400" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <p className="text-xs font-medium text-gray-300">Local workspace</p>
              <p className="text-[10px] text-gray-500">Authentication disabled</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
