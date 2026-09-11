"use client";

import { use, useCallback, useEffect, useState } from "react";
import { ConversationsList } from "@/components/projects/ConversationsList";
import { KnowledgeBaseSidebar } from "@/components/projects/KnowledgeBaseSidebar";
import { FileDetailsModal } from "@/components/projects/FileDetailsModal";
import { apiClient } from "@/lib/api";
import toast from "react-hot-toast";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { NotFound } from "@/components/ui/NotFound";
import {
  Chat,
  Project,
  ProjectDocument,
  ProjectSettings,
  ProjectSettingsUpdate,
} from "@/lib/types";
import { useRouter } from "next/navigation";

interface ProjectPageProps {
  params: Promise<{
    projectId: string;
  }>;
}

interface ProjectData {
  project: Project | null;
  chats: Chat[];
  documents: ProjectDocument[];
  settings: ProjectSettings | null;
}

function settingsPayload(settings: ProjectSettings): ProjectSettingsUpdate {
  return {
    embedding_model: settings.embedding_model,
    rag_strategy: settings.rag_strategy,
    chunks_per_search: settings.chunks_per_search,
    final_context_size: settings.final_context_size,
    similarity_threshold: settings.similarity_threshold,
    number_of_queries: settings.number_of_queries,
    reranking_enabled: true,
    reranking_model: settings.reranking_model,
    vector_weight: settings.vector_weight,
    keyword_weight: settings.keyword_weight,
    metadata_filters: settings.metadata_filters,
    cross_language_enabled: settings.cross_language_enabled,
    cross_language_targets: settings.cross_language_targets,
    source_priority_enabled: settings.source_priority_enabled,
    auto_enrichment_enabled: settings.auto_enrichment_enabled,
    auto_question_count: settings.auto_question_count,
    auto_keyword_count: settings.auto_keyword_count,
    toc_hierarchy_enabled: settings.toc_hierarchy_enabled,
    history_query_rewrite_enabled: settings.history_query_rewrite_enabled,
    history_query_rewrite_max_messages:
      settings.history_query_rewrite_max_messages,
    image_ocr_mode: settings.image_ocr_mode,
  };
}

function ProjectPage({ params }: ProjectPageProps) {
  const { projectId } = use(params);
  const router = useRouter();

  // Data State
  const [data, setData] = useState<ProjectData>({
    project: null,
    chats: [],
    documents: [],
    settings: null,
  });

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isCreatingChat, setIsCreatingChat] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  // UI states
  const [activeTab, setActiveTab] = useState<"documents" | "playground" | "settings">(
    "documents"
  );

  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(
    null
  );

  const loadAllData = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);

      const [projectRes, chatsRes, documentsRes, settingsRes] =
        await Promise.all([
          apiClient.get<Project>(`/api/projects/${projectId}`),
          apiClient.get<Chat[]>(`/api/projects/${projectId}/chats`),
          apiClient.get<ProjectDocument[]>(`/api/projects/${projectId}/files`),
          apiClient.get<ProjectSettings>(`/api/projects/${projectId}/settings`),
        ]);

      setData({
        project: projectRes.data,
        chats: chatsRes.data || [],
        documents: documentsRes.data || [],
        settings: settingsRes.data,
      });
    } catch (reason) {
      const message =
        reason instanceof Error ? reason.message : "Failed to fetch project data";
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadAllData();
  }, [loadAllData]);

  /*
   * Short Polling
   */
  useEffect(() => {
    const hasProcessingDocuments = (data.documents || []).some(
      (doc) =>
        doc.processing_status &&
        !["completed", "failed"].includes(doc.processing_status)
    );

    if (!hasProcessingDocuments) {
      return;
    }

    const pollInterval = setInterval(async () => {
      try {
        const documentsRes = await apiClient.get<ProjectDocument[]>(
          `/api/projects/${projectId}/files`,
        );

        setData((prev) => ({
          ...prev,
          documents: documentsRes.data || [],
        }));
      } catch {
        // Keep the last known state. A later poll can recover automatically.
      }
    }, 2000);

    return () => clearInterval(pollInterval);
  }, [data.documents, projectId]);

  const handleCreateNewChat = async () => {
    if (isCreatingChat) return;
    try {
      setIsCreatingChat(true);
      const chatNumber = Date.now() % 10000;
      const result = await apiClient.post<Chat>(
        "/api/chats/",
        {
          title: `Chat #${chatNumber}`,
          project_id: projectId,
        },
      );
      const savedChat = result.data;
      router.push(`/projects/${projectId}/chats/${savedChat.id}`);

      // Update local state
      setData((prev) => ({
        ...prev,
        chats: [savedChat, ...(prev.chats || [])],
      }));

      toast.success("Chat created successfully");
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "Failed to create chat",
      );
    } finally {
      setIsCreatingChat(false);
    }
  };

  const handleDeleteChat = async (chatId: string) => {
    if (!window.confirm("Delete this conversation permanently?")) return;
    try {
      await apiClient.delete<Chat>(`/api/chats/${chatId}`);

      // Update local state
      setData((prev) => ({
        ...prev,
        chats: (prev.chats || []).filter((chat) => chat.id !== chatId),
      }));

      toast.success("Chat deleted successfully");
    } catch {
      toast.error("Failed to delete chat");
    }
  };

  const handleChatClick = (chatId: string) => {
    router.push(`/projects/${projectId}/chats/${chatId}`);
  };

  const handleDocumentUpload = async (files: File[]) => {
    const outcomes = await Promise.allSettled(
      files.map(async (file) => {
        try {
          const uploadResult = await apiClient.uploadFile<ProjectDocument>(
            `/api/projects/${projectId}/files/upload`,
            file,
          );
          return uploadResult.data;
        } catch (reason) {
          toast.error(
            reason instanceof Error
              ? `${file.name}: ${reason.message}`
              : `Failed to upload ${file.name}`,
          );
          throw reason;
        }
      }),
    );
    const uploadedDocuments = outcomes.flatMap((outcome) =>
      outcome.status === "fulfilled" ? [outcome.value] : [],
    );

    // Update local state with successfully uploaded documents
    if (uploadedDocuments.length > 0) {
      setData((prev) => ({
        ...prev,
        documents: [...uploadedDocuments, ...(prev.documents || [])],
      }));

      toast.success(`${uploadedDocuments.length} file(s) uploaded`);
    }
  };

  const handleDocumentDelete = async (documentId: string) => {
    const document = data.documents.find((item) => item.id === documentId);
    if (
      !window.confirm(`Delete “${document?.filename ?? "this source"}” permanently?`)
    ) {
      return;
    }
    try {
      await apiClient.delete<ProjectDocument>(
        `/api/projects/${projectId}/files/${documentId}`,
      );

      // Update local state - remove the deleted document
      setData((prev) => ({
        ...prev,
        documents: (prev.documents || []).filter((doc) => doc.id !== documentId),
      }));

      toast.success("Document deleted successfully!");
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "Document deletion failed",
      );
    }
  };

  const handleUrlAdd = async (url: string) => {
    const result = await apiClient.post<ProjectDocument>(
      `/api/projects/${projectId}/urls`,
      { url },
    );

    const newDocument = result.data;

    setData((prev) => ({
      ...prev,
      documents: [newDocument, ...(prev.documents || [])],
    }));

    toast.success("Website added successfully!");
  };

  const handleOpenDocument = (documentId: string) => {
    setSelectedDocumentId(documentId);
  };

  // Project settings
  const handleDraftSettings = (updates: Partial<ProjectSettings>) => {
    setData((prev) => {
      if (!prev.settings) {
        console.warn("Cannot update settings: not loaded yet");
        return prev;
      }

      return {
        ...prev,
        settings: {
          ...prev.settings,
          ...updates,
        },
      };
    });
  };

  const handlePublishSettings = async () => {
    if (!data.settings) {
      toast.error("Cannot save settings");
      return;
    }

    try {
      setIsSavingSettings(true);
      setSettingsError(null);
      const result = await apiClient.put<ProjectSettings>(
        `/api/projects/${projectId}/settings`,
        settingsPayload(data.settings),
      );

      setData((prev) => ({
        ...prev,
        settings: result.data,
      }));

      toast.success("Settings saved successfully!");
    } catch (reason) {
      const message =
        reason instanceof Error ? reason.message : "Failed to save settings";
      setSettingsError(message);
      toast.error(message);
    } finally {
      setIsSavingSettings(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading project..." />;
  }

  if (!data.project) {
    return (
      <NotFound
        message={loadError ? `Could not load project: ${loadError}` : "Project not found"}
      />
    );
  }

  const selectedDocument = selectedDocumentId
    ? (data.documents || []).find((doc) => doc.id === selectedDocumentId)
    : null;

  return (
    <>
      <div className="soft-grid flex min-h-0 flex-1 gap-4 overflow-hidden p-3 max-lg:flex-col max-lg:overflow-y-auto sm:p-4 lg:p-5">
        <ConversationsList
          project={data.project}
          conversations={data.chats}
          documentCount={data.documents.length}
          error={loadError}
          loading={isCreatingChat}
          onCreateNewChat={handleCreateNewChat}
          onChatClick={handleChatClick}
          onDeleteChat={handleDeleteChat}
        />

        {/* KnowledgeBase Sidebar */}
        <KnowledgeBaseSidebar
          projectId={projectId}
          activeTab={activeTab}
          onSetActiveTab={setActiveTab}
          projectDocuments={data.documents}
          onDocumentUpload={handleDocumentUpload}
          onDocumentDelete={handleDocumentDelete}
          onOpenDocument={handleOpenDocument}
          onUrlAdd={handleUrlAdd}
          projectSettings={data.settings}
          settingsError={settingsError}
          settingsLoading={isSavingSettings}
          onUpdateSettings={handleDraftSettings}
          onApplySettings={handlePublishSettings}
        />
      </div>
      {selectedDocument && (
        <FileDetailsModal
          document={selectedDocument}
          onClose={() => setSelectedDocumentId(null)}
        />
      )}
    </>
  );
}

export default ProjectPage;
