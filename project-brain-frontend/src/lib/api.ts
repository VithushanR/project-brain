const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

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
  note_id: number;
  title: string | null;
};

export type ChatMessage = {
  id: number;
  project_id: number;
  role: "user" | "assistant";
  content: string;
  sources: number[] | null;
  created_at: string;
};

export type ChatResponse = {
  answer: string;
  sources: ChatSource[];
  error_kind: string | null;
  action_summary: string[];
  created_documents: Document[];
  created_notes: Array<{ id: number; title: string | null; content: string }>;
  created_tasks: Task[];
  created_milestones: Milestone[];
  created_timeline_items: TimelineItem[];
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
type NoteInput = { title?: string; content: string };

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
    throw new Error("Cannot reach the Project Brain backend. Make sure it is running on port 8000.");
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail ?? `Request failed with status ${response.status}.`);
  }

  return response.json() as Promise<T>;
}

async function requestVoid(path: string, options: RequestInit): Promise<void> {
  const response = await fetch(`${API_URL}${path}`, { ...options, headers: { "Content-Type": "application/json", ...options.headers } });
  if (!response.ok) throw new Error(`Request failed with status ${response.status}.`);
}

export const api = {
  listProjects: () => request<Project[]>("/api/v1/projects"),
  createProject: (input: ProjectInput) =>
    request<Project>("/api/v1/projects", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  getProject: (projectId: number) =>
    request<Project>(`/api/v1/projects/${projectId}`),
  listNotes: (projectId: number) =>
    request<Note[]>(`/api/v1/projects/${projectId}/notes`),
  createNote: (projectId: number, input: NoteInput) =>
    request<Note>(`/api/v1/projects/${projectId}/notes`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  listChats: (projectId: number) =>
    request<ChatMessage[]>(`/api/v1/projects/${projectId}/chats`),
  chat: (projectId: number, message: string) =>
    request<ChatResponse>(`/api/v1/projects/${projectId}/chat`, {
      method: "POST",
      body: JSON.stringify({ message }),
    }),
  listDocuments: (id: number) => request<Document[]>(`/api/v1/projects/${id}/documents`),
  createDocument: (id: number, input: Pick<Document, "title" | "content" | "type">) => request<Document>(`/api/v1/projects/${id}/documents`, { method: "POST", body: JSON.stringify(input) }),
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
