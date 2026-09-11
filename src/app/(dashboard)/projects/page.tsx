"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { ProjectsGrid } from "@/components/projects/ProjectsGrid";
import { CreateProjectModal } from "@/components/projects/CreateProjectModal";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

import toast from "react-hot-toast";
import { apiClient } from "@/lib/api";
import { Project } from "@/lib/types";

function ProjectsPage() {
  // * Data States - What data we're tracking
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // * UI States - How the interface looks and behaves
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const router = useRouter();

  /*
  ! Business Logic Functions - Core operations for this page:
  * - loadProjects: Get all projects from the server
  * - handleCreateProject: Make a new project with name and description
  * - handleDeleteProject: Delete a project by its ID
  */

  const loadProjects = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await apiClient.get<Project[]>("/api/projects/");
      setProjects(Array.isArray(result.data) ? result.data : []);
    } catch (reason) {
      const message =
        reason instanceof Error ? reason.message : "Failed to load projects";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleCreateProject = async (name: string, description: string) => {
    try {
      setError(null);
      setIsCreating(true);

      const result = await apiClient.post<Project>(
        "/api/projects/",
        {
          name,
          description,
        },
      );

      const savedProject = result.data;
      setProjects((prev) => [savedProject, ...prev]);

      setShowCreateModal(false);
      toast.success("Project created successfully!");
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "Failed to create project",
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    const project = projects.find((item) => item.id === projectId);
    if (
      !window.confirm(
        `Delete “${project?.name ?? "this project"}” and all of its documents and chats?`,
      )
    ) {
      return;
    }
    try {
      setError(null);
      await apiClient.delete<Project>(`/api/projects/${projectId}`);

      setProjects((prev) => prev.filter((project) => project.id !== projectId));

      toast.success("Project deleted successfully!");
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "Failed to delete project",
      );
    }
  };

  /*
  ! User Interaction Functions:
  * - handleProjectClick: Go to a specific project page when clicked
  * - handleOpenModal/handleCloseModal: Show/hide the new project form
  */

  const handleProjectClick = (projectId: string) => {
    router.push(`/projects/${projectId}`);
  };

  const handleOpenModal = () => {
    setShowCreateModal(true);
  };

  const handleCloseModal = () => {
    setShowCreateModal(false);
  };

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("new") !== "1") return;
    setShowCreateModal(true);
    url.searchParams.delete("new");
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  const filteredProjects = (projects || []).filter(
    (project) =>
      (project.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (project.description || "").toLowerCase().includes(searchQuery.toLowerCase()),
  );

  if (loading) {
    return <LoadingSpinner message="Loading projects..." />;
  }

  return (
    <div>
      <ProjectsGrid
        projects={filteredProjects}
        loading={loading}
        error={error}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onProjectClick={handleProjectClick}
        onCreateProject={handleOpenModal}
        onDeleteProject={handleDeleteProject}
      />

      <CreateProjectModal
        isOpen={showCreateModal}
        onClose={handleCloseModal}
        onCreateProject={handleCreateProject}
        isLoading={isCreating}
      />
    </div>
  );
}

export default ProjectsPage;
