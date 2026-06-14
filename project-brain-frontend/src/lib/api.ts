export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

export type SystemStatus = {
  status: string;
  ai_mode: string;
  iq_configured_provider: string;
  iq_effective_provider: string;
  iq_message: string;
};

export type Project = {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
};

export type Note = {
  id: number;
  project_id: number;
  title: string | null;
  content: string;
  created_at: string;
  updated_at: string;
};

export type ChatSource = {
  note_id?: number | null;
  title: string | null;
  source_type?: string;
  source_id?: string | null;
  provider?: string;
  url?: string | null;
};

export type ProjectIqStatus = {
  provider: string;
  configured: boolean;
  effective_provider: string;
  index_name: string | null;
  message: string;
};

export type ProjectIqSyncResult = {
  provider: string;
  configured?: boolean;
  project_id?: number;
  index_name?: string;
  synced: boolean;
  items_indexed?: number;
  sources?: Record<string, number>;
  message?: string;
};

export type ChatMessage = {
  id: number;
  project_id: number;
  role: "user" | "assistant";
  content: string;
  sources: Array<number | ChatSource> | null;
  created_at: string;
};

export type ChatResponse = {
  answer: string;
  provider: string;
  iq_message: string | null;
  sources: ChatSource[];
  error_kind: string | null;
  action_summary: string[];
  created_documents: Document[];
  created_notes: Array<{ id: number; title: string | null; content: string }>;
  created_tasks: Task[];
  created_milestones: Milestone[];
  created_timeline_items: TimelineItem[];
};

type ChatResponseWire = Partial<ChatResponse> & {
  reply?: string;
  content?: string;
  message?: { content?: string };
};

export type Document = {
  id: number; project_id: number; title: string; content: string;
  type: "proposal" | "srs" | "scope" | "user_stories" | "risk_analysis" | "test_plan" | "general";
  created_at: string; updated_at: string;
};
export type Task = {
  id: number; project_id: number; title: string; description: string | null;
  status: "backlog" | "todo" | "in_progress" | "review" | "done";
  priority: "low" | "medium" | "high"; due_date: string | null; created_at: string; updated_at: string;
};
export type Milestone = {
  id: number; project_id: number; title: string; description: string | null;
  due_date: string | null; status: "not_started" | "in_progress" | "completed"; created_at: string; updated_at: string;
};
export type TimelineItem = {
  id: number; project_id: number; title: string; description: string | null; workstream: string;
  start_week: number | null; end_week: number | null; start_date: string | null; end_date: string | null;
  created_at: string; updated_at: string;
};

type ProjectInput = { name: string; description?: string };
export type ProjectUpdateInput = { name?: string; description?: string | null };
type NoteInput = { title?: string; content: string };

export type ApiErrorKind = "not_found" | "invalid_request" | "rate_limited" | "unavailable";

export class ApiError extends Error {
  constructor(public readonly kind: ApiErrorKind, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

const safeMessages: Record<ApiErrorKind, string> = {
  not_found: "The requested item could not be found.",
  invalid_request: "We could not complete that request. Please review the information and try again.",
  rate_limited: "Things are moving a little quickly. Please wait a moment and try again.",
  unavailable: "Project Brain is taking a moment. Please try again shortly.",
};

function errorForStatus(status: number, detail?: string) {
  if (status === 404) return new ApiError("not_found", safeMessages.not_found);
  if (status === 429) return new ApiError("rate_limited", detail || safeMessages.rate_limited);
  if (status >= 400 && status < 500) return new ApiError("invalid_request", detail || safeMessages.invalid_request);
  return new ApiError("unavailable", detail || safeMessages.unavailable);
}

export function isNotFoundError(error: unknown) {
  return error instanceof ApiError && error.kind === "not_found";
}

export function getSafeErrorMessage(error: unknown, fallback = safeMessages.unavailable) {
  return error instanceof ApiError ? error.message : fallback;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
      cache: "no-store",
    });
  } catch {
    throw new ApiError("unavailable", safeMessages.unavailable);
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => ({})) as { detail?: unknown; message?: unknown };
    const detail = typeof payload.detail === "string"
      ? payload.detail
      : typeof payload.message === "string" ? payload.message : undefined;
    throw errorForStatus(response.status, detail);
  }

  try {
    return await response.json() as T;
  } catch {
    throw new ApiError("unavailable", safeMessages.unavailable);
  }
}

async function requestVoid(path: string, options: RequestInit): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers: { "Content-Type": "application/json", ...options.headers } });
  } catch {
    throw new ApiError("unavailable", safeMessages.unavailable);
  }
  if (!response.ok) throw errorForStatus(response.status);
}

export const api = {
  getSystemStatus: () => request<SystemStatus>("/health"),
  listProjects: () => request<Project[]>("/api/v1/projects"),
  createProject: (input: ProjectInput) =>
    request<Project>("/api/v1/projects", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  getProject: (projectId: number) =>
    request<Project>(`/api/v1/projects/${projectId}`),
  updateProject: (projectId: number, input: ProjectUpdateInput) =>
    request<Project>(`/api/v1/projects/${projectId}`, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  deleteProject: (projectId: number) =>
    requestVoid(`/api/v1/projects/${projectId}`, { method: "DELETE" }),
  listNotes: (projectId: number) =>
    request<Note[]>(`/api/v1/projects/${projectId}/notes`),
  createNote: (projectId: number, input: NoteInput) =>
    request<Note>(`/api/v1/projects/${projectId}/notes`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  updateNote: (projectId: number, noteId: number, input: Partial<NoteInput>) =>
    request<Note>(`/api/v1/projects/${projectId}/notes/${noteId}`, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  deleteNote: (projectId: number, noteId: number) =>
    requestVoid(`/api/v1/projects/${projectId}/notes/${noteId}`, { method: "DELETE" }),
  listChats: (projectId: number) =>
    request<ChatMessage[]>(`/api/v1/projects/${projectId}/chats`),
  getProjectIqStatus: (projectId: number) =>
    request<ProjectIqStatus>(`/api/v1/projects/${projectId}/iq/status`),
  syncProjectIq: (projectId: number) =>
    request<ProjectIqSyncResult>(`/api/v1/projects/${projectId}/iq/sync`, { method: "POST" }),
  chat: async (projectId: number, message: string): Promise<ChatResponse> => {
    const response = await request<ChatResponseWire>(`/api/v1/projects/${projectId}/chat`, {
      method: "POST",
      body: JSON.stringify({ message }),
    });
    const { extractCopilotReply } = await import("./copilot");
    return {
      answer: extractCopilotReply(response),
      provider: typeof response.provider === "string" ? response.provider : "local",
      iq_message: typeof response.iq_message === "string" ? response.iq_message : null,
      sources: Array.isArray(response.sources) ? response.sources : [],
      error_kind: typeof response.error_kind === "string" ? response.error_kind : null,
      action_summary: Array.isArray(response.action_summary) ? response.action_summary : [],
      created_documents: Array.isArray(response.created_documents) ? response.created_documents : [],
      created_notes: Array.isArray(response.created_notes) ? response.created_notes : [],
      created_tasks: Array.isArray(response.created_tasks) ? response.created_tasks : [],
      created_milestones: Array.isArray(response.created_milestones) ? response.created_milestones : [],
      created_timeline_items: Array.isArray(response.created_timeline_items) ? response.created_timeline_items : [],
    };
  },
  listDocuments: (id: number) => request<Document[]>(`/api/v1/projects/${id}/documents`),
  createDocument: (id: number, input: Pick<Document, "title" | "content" | "type">) => request<Document>(`/api/v1/projects/${id}/documents`, { method: "POST", body: JSON.stringify(input) }),
  updateDocument: (id: number, itemId: number, input: Partial<Pick<Document, "title" | "content" | "type">>) => request<Document>(`/api/v1/projects/${id}/documents/${itemId}`, { method: "PUT", body: JSON.stringify(input) }),
  deleteDocument: (id: number, itemId: number) => requestVoid(`/api/v1/projects/${id}/documents/${itemId}`, { method: "DELETE" }),
  listTasks: (id: number) => request<Task[]>(`/api/v1/projects/${id}/tasks`),
  createTask: (id: number, input: Partial<Task> & Pick<Task, "title">) => request<Task>(`/api/v1/projects/${id}/tasks`, { method: "POST", body: JSON.stringify(input) }),
  updateTask: (id: number, itemId: number, input: Partial<Task>) => request<Task>(`/api/v1/projects/${id}/tasks/${itemId}`, { method: "PUT", body: JSON.stringify(input) }),
  deleteTask: (id: number, itemId: number) => requestVoid(`/api/v1/projects/${id}/tasks/${itemId}`, { method: "DELETE" }),
  listMilestones: (id: number) => request<Milestone[]>(`/api/v1/projects/${id}/milestones`),
  createMilestone: (id: number, input: Partial<Milestone> & Pick<Milestone, "title">) => request<Milestone>(`/api/v1/projects/${id}/milestones`, { method: "POST", body: JSON.stringify(input) }),
  updateMilestone: (id: number, itemId: number, input: Partial<Milestone>) => request<Milestone>(`/api/v1/projects/${id}/milestones/${itemId}`, { method: "PUT", body: JSON.stringify(input) }),
  deleteMilestone: (id: number, itemId: number) => requestVoid(`/api/v1/projects/${id}/milestones/${itemId}`, { method: "DELETE" }),
  listTimeline: (id: number) => request<TimelineItem[]>(`/api/v1/projects/${id}/timeline-items`),
  createTimelineItem: (id: number, input: Partial<TimelineItem> & Pick<TimelineItem, "title">) => request<TimelineItem>(`/api/v1/projects/${id}/timeline-items`, { method: "POST", body: JSON.stringify(input) }),
  updateTimelineItem: (id: number, itemId: number, input: Partial<TimelineItem>) => request<TimelineItem>(`/api/v1/projects/${id}/timeline-items/${itemId}`, { method: "PUT", body: JSON.stringify(input) }),
  deleteTimelineItem: (id: number, itemId: number) => requestVoid(`/api/v1/projects/${id}/timeline-items/${itemId}`, { method: "DELETE" }),
};
