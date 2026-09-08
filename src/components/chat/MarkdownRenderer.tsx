"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MarkdownRendererProps {
  content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="markdown-content text-gray-100 leading-relaxed text-sm font-sans" dir="auto">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p({ children }) {
            return (
              <p className="mb-3 leading-8 text-gray-100 last:mb-0" dir="auto">
                {children}
              </p>
            );
          },
          strong({ children }) {
            return (
              <strong className="text-amber-300 font-semibold bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 inline-block my-0.5">
                {children}
              </strong>
            );
          },
          em({ children }) {
            return (
              <em className="text-cyan-300 not-italic font-medium bg-cyan-500/10 px-1 py-0.5 rounded">
                {children}
              </em>
            );
          },
          h1({ children }) {
            return (
              <h1 className="text-base font-bold text-blue-300 border-b border-blue-500/20 pb-2 mt-4 mb-3 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-400 inline-block"></span>
                {children}
              </h1>
            );
          },
          h2({ children }) {
            return (
              <h2 className="text-sm font-bold text-blue-200 border-b border-gray-800 pb-1.5 mt-4 mb-2.5 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 inline-block"></span>
                {children}
              </h2>
            );
          },
          h3({ children }) {
            return (
              <h3 className="text-xs font-bold text-indigo-300 mt-3 mb-2 flex items-center gap-1.5">
                <span>▪</span>
                {children}
              </h3>
            );
          },
          ul({ children }) {
            return (
              <ul className="space-y-2.5 my-3 list-none pr-1 pl-1" dir="auto">
                {children}
              </ul>
            );
          },
          ol({ children }) {
            return (
              <ol className="space-y-2.5 my-3 list-decimal pr-5 pl-2 text-gray-200" dir="auto">
                {children}
              </ol>
            );
          },
          li({ children }) {
            return (
              <li className="flex items-start gap-2.5 text-gray-200 leading-7">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-2.5 shrink-0"></span>
                <div className="flex-1 min-w-0">{children}</div>
              </li>
            );
          },
          blockquote({ children }) {
            return (
              <blockquote className="border-r-4 border-blue-500 bg-blue-500/[0.07] p-3 pr-4 my-3 rounded-l-xl text-slate-300 font-medium">
                {children}
              </blockquote>
            );
          },
          code({ className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || "");
            const isInline = !match && !String(children).includes("\n");

            if (isInline) {
              return (
                <code
                  className="bg-[#121620] text-cyan-300 px-1.5 py-0.5 rounded border border-cyan-500/25 font-mono text-xs dir-ltr inline-block my-0.5"
                  dir="ltr"
                  {...props}
                >
                  <bdi dir="ltr">{children}</bdi>
                </code>
              );
            }

            return (
              <div className="my-3 rounded-xl border border-slate-800 bg-[#0d1017] overflow-hidden dir-ltr text-left" dir="ltr">
                {match && (
                  <div className="bg-[#161b26] px-3 py-1.5 border-b border-slate-800 text-[11px] text-slate-400 font-mono flex items-center justify-between">
                    <span>{match[1]}</span>
                  </div>
                )}
                <pre className="p-3.5 text-xs text-emerald-400 font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed">
                  <code>{children}</code>
                </pre>
              </div>
            );
          },
          table({ children }) {
            return (
              <div className="overflow-x-auto my-3 rounded-xl border border-slate-800">
                <table className="w-full text-xs text-right border-collapse bg-[#141822]">
                  {children}
                </table>
              </div>
            );
          },
          thead({ children }) {
            return <thead className="bg-[#1c2230] text-slate-200 border-b border-slate-700">{children}</thead>;
          },
          th({ children }) {
            return <th className="p-2.5 font-semibold text-blue-300">{children}</th>;
          },
          td({ children }) {
            return <td className="p-2.5 border-t border-slate-800 text-slate-300">{children}</td>;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
