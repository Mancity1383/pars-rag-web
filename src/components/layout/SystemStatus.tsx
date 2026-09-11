"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, RefreshCw, Server } from "lucide-react";

import { API_BASE_URL, apiClient } from "@/lib/api";
import type { ApiHealth, ApiMetrics } from "@/lib/types";

type ConnectionState = "checking" | "online" | "offline";

function formatUptime(seconds: number | undefined): string {
  if (!seconds || seconds < 60) return `${Math.max(0, Math.floor(seconds ?? 0))}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return `${Math.floor(seconds / 86400)}d`;
}

export function SystemStatus({
  collapsed = false,
  compact = false,
}: {
  collapsed?: boolean;
  compact?: boolean;
}) {
  const [state, setState] = useState<ConnectionState>("checking");
  const [health, setHealth] = useState<ApiHealth | null>(null);
  const [metrics, setMetrics] = useState<ApiMetrics | null>(null);

  const refresh = useCallback(async () => {
    setState((current) => (current === "offline" ? "checking" : current));
    try {
      const healthResult = await apiClient.getRaw<ApiHealth>("/health");
      setHealth(healthResult);
      setState("online");

      try {
        setMetrics(await apiClient.getRaw<ApiMetrics>("/metrics"));
      } catch {
        setMetrics(null);
      }
    } catch {
      setState("offline");
      setHealth(null);
      setMetrics(null);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [refresh]);

  const label =
    state === "online"
      ? "API connected"
      : state === "offline"
        ? "API unavailable"
        : "Checking API";
  const dotClass =
    state === "online"
      ? "bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,.7)]"
      : state === "offline"
        ? "bg-rose-400"
        : "bg-amber-300 animate-pulse";

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => void refresh()}
        className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-slate-300"
        title={`${label} · ${API_BASE_URL}`}
      >
        <span className={`h-2 w-2 rounded-full ${dotClass}`} />
        <span className="max-sm:hidden">{label}</span>
      </button>
    );
  }

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => void refresh()}
        className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 transition hover:border-cyan-400/30 hover:text-cyan-300"
        title={`${label} · ${API_BASE_URL}`}
      >
        <span className={`h-2.5 w-2.5 rounded-full ${dotClass}`} />
      </button>
    );
  }

  const ragRuns = metrics?.rag.runs ?? 0;
  const citations = metrics?.rag.citations ?? 0;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-3 shadow-inner shadow-white/[0.02]">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-400/15 bg-cyan-400/[0.08] text-cyan-300">
          <Server size={16} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${dotClass}`} />
            <p className="truncate text-xs font-semibold text-slate-200">{label}</p>
          </div>
          <p className="mt-1 truncate text-[10px] text-slate-500" title={API_BASE_URL}>
            {API_BASE_URL.replace(/^https?:\/\//, "")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={state === "checking"}
          aria-label="Refresh API status"
          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-200 disabled:opacity-40"
        >
          <RefreshCw size={13} className={state === "checking" ? "animate-spin" : ""} />
        </button>
      </div>

      {state === "online" && (
        <div className="mt-3 grid grid-cols-3 gap-1.5 border-t border-white/[0.06] pt-3">
          <div>
            <p className="text-[10px] text-slate-500">Uptime</p>
            <p className="mt-0.5 text-xs font-medium text-slate-300">
              {formatUptime(health?.uptime_seconds)}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-slate-500">RAG runs</p>
            <p className="mt-0.5 text-xs font-medium text-slate-300">{ragRuns}</p>
          </div>
          <div>
            <p className="text-[10px] text-slate-500">Citations</p>
            <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-slate-300">
              <Activity size={10} className="text-emerald-400" /> {citations}
            </p>
          </div>
        </div>
      )}

      {state === "offline" && (
        <p className="mt-3 border-t border-white/[0.06] pt-3 text-[10px] leading-4 text-rose-300/80">
          Start the FastAPI service, then refresh this status.
        </p>
      )}
    </div>
  );
}
