export interface Project {
  id: string;
  name: string;
  description?: string | null;
  created_at: string;
}

export interface Chat {
  id: string;
  project_id: string;
  title: string;
  created_at: string;
}

export interface Message {
  id: string;
  content: string;
  role: "user" | "assistant";
  created_at: string;
  chat_id: string;
  citations?: Citation[];
}

export interface CitationExcerpt {
  chunk_id?: string;
  parent_chunk_id?: string | null;
  content: string;
  section?: string | null;
  page?: number | string;
  page_end?: number | string | null;
  rank?: number | null;
  score?: number | null;
  is_neighbor?: boolean;
  content_source?: string;
  retrieved_child_ids?: string[];
  parent_hit_count?: number | null;
  parent_child_count?: number | null;
  parent_match_ratio?: number | null;
}

export interface Citation {
  filename: string;
  page?: number | string | null;
  page_end?: number | string | null;
  chunk_id?: string;
  chunk_ids?: string[];
  parent_chunk_id?: string | null;
  document_id?: string;
  content?: string;
  section?: string | null;
  source_type?: string;
  sheet?: string | null;
  row?: number | null;
  row_start?: number | null;
  row_end?: number | null;
  row_ranges?: number[][];
  matched_rows?: number | null;
  cells?: Array<Record<string, unknown>>;
  excerpts?: CitationExcerpt[];
  text_to_sql?: {
    plan_source?: string;
    sql?: string;
    plan?: unknown;
  };
}

export interface ChatWithMessages extends Chat {
  messages: Message[];
}

export type RagStrategy =
  | "vector"
  | "basic"
  | "hybrid"
  | "multi-query-vector"
  | "multi-query-hybrid";

export interface ProjectSettings {
  id: string;
  project_id: string;
  embedding_model: string;
  rag_strategy: RagStrategy;
  chunks_per_search: number;
  final_context_size: number;
  similarity_threshold: number;
  number_of_queries: number;
  reranking_enabled: true;
  reranking_model: string;
  vector_weight: number;
  keyword_weight: number;
  metadata_filters: Record<string, unknown>;
  cross_language_enabled: boolean;
  cross_language_targets: Array<"fa" | "en">;
  source_priority_enabled: boolean;
  auto_enrichment_enabled: boolean;
  auto_question_count: number;
  auto_keyword_count: number;
  toc_hierarchy_enabled: boolean;
  history_query_rewrite_enabled: boolean;
  history_query_rewrite_max_messages: number;
  image_ocr_mode: "auto" | "best-quality" | "paddle" | "tesseract" | "disabled";
  created_at: string;
}

export type ProjectSettingsUpdate = Omit<
  ProjectSettings,
  "id" | "project_id" | "created_at"
>;

export interface ProjectDocument {
  id: string;
  project_id: string;
  filename: string;
  file_size: number;
  file_type: string;
  processing_status: string;
  created_at: string;
  source_type: string;
  source_url?: string | null;
  processing_details?: Record<string, unknown> | null;
  auto_metadata?: Record<string, unknown>;
  source_priority?: number;
  task_id?: string;
}

export interface RetrievalDebugChunk {
  id: string;
  document_id: string;
  chunk_index?: number;
  page_number?: number;
  section_path?: string;
  content: string;
  similarity?: number;
  _vector_score?: number;
  _bm25_score?: number;
  _rrf_score?: number;
  _reranker_score?: number;
  _quality_score?: number;
  _source_priority?: number;
  _priority_adjusted_score?: number;
  _retrieval_backend?: string;
}

export interface RetrievalPlaygroundResult {
  name: string;
  configuration: Record<string, unknown>;
  texts: string[];
  images: string[];
  tables: string[];
  citations: Citation[];
  debug: {
    elapsed_ms: number;
    queries?: string[];
    stages: Array<{
      stage_id: string;
      label: string;
      elapsed_ms: number;
      duration_ms?: number | null;
      started_at_ms?: number;
      finished_at_ms?: number;
    }>;
    snapshots: {
      final?: RetrievalDebugChunk[];
      retrieved?: RetrievalDebugChunk[];
    };
  };
}

export interface ApiHealth {
  status: string;
  version: string;
  uptime_seconds: number;
}

export interface ApiMetrics {
  uptime_seconds: number;
  active_requests: number;
  requests: Array<{
    route: string;
    status: string;
    count: number;
  }>;
  latency: Record<
    string,
    {
      count: number;
      avg_ms: number;
      p95_ms: number;
      max_ms: number;
    }
  >;
  rag: {
    runs?: number;
    success?: number;
    failed?: number;
    citations?: number;
    query_rewrite_runs?: number;
    query_rewrite_applied?: number;
    query_rewrite_fallback?: number;
    query_rewrite_disabled?: number;
  };
}
