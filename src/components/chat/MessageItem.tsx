import { Bot, User } from "lucide-react";
import { BidiText } from "./BidiText";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { Message } from "@/lib/types";

export function MessageItem({ message }: { message: Message }) {
  const isUser = message.role === "user";
  const dateObj = message.created_at ? new Date(message.created_at) : null;
  const isValidDate = dateObj && !isNaN(dateObj.getTime());
  const time = isValidDate
    ? dateObj.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} group`}>
      <div className={`max-w-[85%] ${isUser ? "ml-12" : "mr-12"} relative`}>
        {/* Avatar & Message Container */}
        <div className="flex items-start gap-3">
          {/* Avatar - Only show for assistant */}
          {!isUser && (
            <div className="flex-shrink-0 w-7 h-7 bg-[#252525] border border-gray-700 rounded-lg flex items-center justify-center mt-1">
              <Bot size={14} className="text-gray-400" />
            </div>
          )}

          {/* Message Bubble */}
          <div
            className={`rounded-xl p-4 border transition-all ${
              isUser
                ? "bg-blue-600 text-white border-blue-500 shadow-md"
                : "bg-[#1c222e] text-gray-100 border-slate-800/80 shadow-md hover:border-slate-700"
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
            <div className="flex-shrink-0 w-7 h-7 bg-[#252525] border border-gray-700 rounded-lg flex items-center justify-center mt-1">
              <User size={14} className="text-gray-400" />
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
        </div>
      </div>
    </div>
  );
}
