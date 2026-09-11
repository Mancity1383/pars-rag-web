"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import { ChatInterface } from "@/components/chat/ChatInterface";
import { ChatWithMessages, Message } from "@/lib/types";
import { apiClient, apiUrl, responseError } from "@/lib/api";
import toast from "react-hot-toast";
import { NotFound } from "@/components/ui/NotFound";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { PipelineStageEvent } from "@/components/chat/RAGPipelineTracer";

interface ProjectChatPageProps {
  params: Promise<{
    projectId: string;
    chatId: string;
  }>;
}

export default function ProjectChatPage({ params }: ProjectChatPageProps) {
  const { projectId, chatId } = use(params);

  const [currentChatData, setCurrentChatData] =
    useState<ChatWithMessages | null>(null);

  const [isLoadingChatData, setIsLoadingChatData] = useState(true);

  const [sendMessageError, setSendMessageError] = useState<string | null>(null);
  const [isMessageSending, setIsMessageSending] = useState(false);

  // Streaming state
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState("");
  const [agentStatus, setAgentStatus] = useState("");
  const [pipelineStages, setPipelineStages] = useState<PipelineStageEvent[]>([]);

  // Ref to abort streaming if needed
  const abortControllerRef = useRef<AbortController | null>(null);

  // Ref to track first token
  const firstTokenRef = useRef(true);

  const handleStopGeneration = () => {
    abortControllerRef.current?.abort();
  };

  // Send message function with streaming
  const handleSendMessage = async (content: string) => {
    if (!currentChatData) {
      setSendMessageError("Chat not found");
      return;
    }

    // Reset states
    setSendMessageError(null);
    setIsMessageSending(true);
    setIsStreaming(false);
    setStreamingMessage("");
    setAgentStatus("");
    setPipelineStages([]);
    firstTokenRef.current = true;

    // Create optimistic user message
    const optimisticUserMessage: Message = {
      id: `temp-${Date.now()}`,
      chat_id: currentChatData.id,
      content: content,
      role: "user",
      created_at: new Date().toISOString(),
      citations: [],
    };

    // Add user message to UI immediately
    setCurrentChatData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        messages: [...prev.messages, optimisticUserMessage],
      };
    });

    try {
      // Create abort controller for this request
      abortControllerRef.current = new AbortController();

      const streamUrl = apiUrl(
        `/api/projects/${projectId}/chats/${currentChatData.id}/messages/stream`,
      );

      const requestId = crypto.randomUUID();

      const response = await fetch(streamUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Request-ID": requestId,
        },
        body: JSON.stringify({ content }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw await responseError(response);
      }

      if (!response.body) {
        throw new Error("No response body");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let currentEventType = "";
      let streamCompleted = false;

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Parse SSE events from buffer
        const lines = buffer.split("\n");
        buffer = lines.pop() || ""; // Keep incomplete line in buffer

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith("event: ")) {
            currentEventType = trimmed.slice(7).trim();
          } else if (trimmed.startsWith("data: ")) {
            const eventData = trimmed.slice(6);
            const activeEventType = currentEventType || "message";

            if (eventData) {
              try {
                const data = JSON.parse(eventData);

                switch (activeEventType) {
                  case "status":
                    setAgentStatus(data.label || data.status);
                    if (data.details) {
                      setPipelineStages((prev) => prev.length > 0 ? prev : [{
                        stage: "request_initialization",
                        label: data.label || "Preparing request",
                        details: data.details,
                        elapsed_ms: data.elapsed_ms,
                        timestamp: data.timestamp,
                        run_id: data.run_id,
                        sequence: data.sequence,
                        status: "running",
                      }]);
                    }
                    break;

                  case "stage":
                    setPipelineStages((prev) => [
                      ...prev.map((stage, index) =>
                        index === prev.length - 1 && stage.status !== "failed"
                          ? { ...stage, status: "completed" as const }
                          : stage
                      ),
                      data,
                    ]);
                    setAgentStatus(data.label || data.stage);
                    break;

                  case "token":
                    if (firstTokenRef.current) {
                      setIsMessageSending(false);
                      setIsStreaming(true);
                      firstTokenRef.current = false;
                    }
                    setStreamingMessage((prev) => prev + data.content);
                    break;

                  case "done":
                    streamCompleted = true;
                    setPipelineStages((prev) => {
                      const contextDetails = [...prev]
                        .reverse()
                        .find((stage) => stage.details?.source_files)?.details;
                      return [
                        ...prev.map((stage) => ({ ...stage, status: "completed" as const })),
                        {
                          stage: "pipeline_complete",
                          label: data.label || "Response completed",
                          details: {
                            component: "RAG run coordinator",
                            code_file: "src/routes/projectRoutes.py",
                            checks: [
                              "Persist the grounded assistant response",
                              "Finalize citations and monitoring summary",
                              "Close the server-sent event stream",
                            ],
                            source_files: contextDetails?.source_files,
                            source_locations: contextDetails?.source_locations,
                            ...data.summary,
                          },
                          elapsed_ms: data.elapsed_ms,
                          timestamp: data.timestamp,
                          run_id: data.run_id,
                          sequence: data.sequence,
                          status: "completed",
                        },
                      ];
                    });
                    // Replace optimistic message with real messages
                    setCurrentChatData((prev) => {
                      if (!prev) return prev;
                      return {
                        ...prev,
                        messages: [
                          ...prev.messages.filter(
                            (msg) => msg.id !== optimisticUserMessage.id
                          ),
                          data.userMessage,
                          data.aiMessage,
                        ],
                      };
                    });
                    setIsStreaming(false);
                    setStreamingMessage("");
                    setAgentStatus("");
                    toast.success("Message sent");
                    break;

                  case "error":
                    setPipelineStages((prev) => [
                      ...prev.map((stage, index) =>
                        index === prev.length - 1 ? { ...stage, status: "failed" as const } : stage
                      ),
                      {
                        stage: "pipeline_failed",
                        label: data.label || "Pipeline failed",
                        details: {
                          component: "RAG run coordinator",
                          code_file: "src/routes/projectRoutes.py",
                          checks: ["Capture failure details", "Stop the active pipeline safely"],
                          message: data.message,
                        },
                        elapsed_ms: data.elapsed_ms,
                        timestamp: data.timestamp,
                        run_id: data.run_id,
                        status: "failed",
                      },
                    ]);
                    throw new Error(data.message || "Stream error");
                }
              } catch (parseError) {
                if (parseError instanceof SyntaxError) {
                  console.warn("Failed to parse SSE data:", eventData);
                } else {
                  throw parseError;
                }
              }
            }
          } else if (trimmed === "") {
            currentEventType = "";
          }
        }
      }
      if (!streamCompleted) {
        throw new Error("The response stream ended before completion");
      }
    } catch (err) {
      // Don't show error if it was an abort
      if (err instanceof Error && err.name === "AbortError") {
        try {
          const refreshed = await apiClient.get<ChatWithMessages>(
            `/api/chats/${chatId}`,
          );
          setCurrentChatData(refreshed.data);
        } catch {
          setCurrentChatData((prev) =>
            prev
              ? {
                  ...prev,
                  messages: prev.messages.filter(
                    (message) => !message.id.startsWith("temp-"),
                  ),
                }
              : prev,
          );
        }
        setPipelineStages((previous) => [
          ...previous,
          {
            stage: "cancelled",
            label: "Generation stopped",
            status: "failed",
          },
        ]);
        return;
      }

      const errorMessage =
        err instanceof Error ? err.message : "Failed to send message";
      setSendMessageError(errorMessage);
      toast.error(errorMessage);

      try {
        const refreshed = await apiClient.get<ChatWithMessages>(
          `/api/chats/${chatId}`,
        );
        setCurrentChatData(refreshed.data);
      } catch {
        setCurrentChatData((prev) =>
          prev
            ? {
                ...prev,
                messages: prev.messages.filter(
                  (message) => !message.id.startsWith("temp-"),
                ),
              }
            : prev,
        );
      }
    } finally {
      setIsMessageSending(false);
      setIsStreaming(false);
      setStreamingMessage("");
      setAgentStatus("");
      abortControllerRef.current = null;
    }
  };

  const loadChat = useCallback(async () => {
    setIsLoadingChatData(true);
    try {
      const result = await apiClient.get<ChatWithMessages>(`/api/chats/${chatId}`);
      setCurrentChatData(result.data);
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Failed to load chat");
    } finally {
      setIsLoadingChatData(false);
    }
  }, [chatId]);

  useEffect(() => {
    void loadChat();
  }, [loadChat]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  if (isLoadingChatData) {
    return <LoadingSpinner message="Loading chat..." />;
  }

  if (!currentChatData) {
    return <NotFound message="Chat not found" />;
  }

  return (
    <ChatInterface
      chat={currentChatData}
      projectId={projectId}
      onSendMessage={handleSendMessage}
      onStop={handleStopGeneration}
      isLoading={isMessageSending}
      error={sendMessageError}
      onDismissError={() => setSendMessageError(null)}
      isStreaming={isStreaming}
      streamingMessage={streamingMessage}
      agentStatus={agentStatus}
      pipelineStages={pipelineStages}
    />
  );
}
