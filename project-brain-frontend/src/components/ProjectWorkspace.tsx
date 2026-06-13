"use client";

import { useState } from "react";
import { api, type ChatMessage, type Document, type Milestone, type Note, type Project, type Task, type TimelineItem } from "@/lib/api";
import { NotesPanel } from "./NotesPanel";
import { ChatPanel } from "./ChatPanel";
import { DocumentsPanel, MilestonesPanel, OverviewPanel, TasksPanel, TimelinePanel } from "./WorkspaceSections";
import { ChatIcon, DocumentIcon, GridIcon, MilestoneIcon, NoteIcon, TaskIcon, TimelineIcon } from "./Icons";

const tabs = [
  { label: "Overview", icon: GridIcon },
  { label: "AI Copilot", icon: ChatIcon },
  { label: "Documents", icon: DocumentIcon },
  { label: "Notes", icon: NoteIcon },
  { label: "Tasks", icon: TaskIcon },
  { label: "Milestones", icon: MilestoneIcon },
  { label: "Timeline", icon: TimelineIcon },
] as const;
type Tab = typeof tabs[number]["label"];

export function ProjectWorkspace(props: { project: Project; notes: Note[]; chats: ChatMessage[]; documents: Document[]; tasks: Task[]; milestones: Milestone[]; timeline: TimelineItem[] }) {
  const [notes, setNotes] = useState(props.notes);
  const [documents, setDocuments] = useState(props.documents);
  const [tasks, setTasks] = useState(props.tasks);
  const [milestones, setMilestones] = useState(props.milestones);
  const [timeline, setTimeline] = useState(props.timeline);
  const [activeTab, setActiveTab] = useState<Tab>("Overview");
  const [suggestedPrompt, setSuggestedPrompt] = useState({ text: "", id: 0 });

  async function refreshWorkspace() {
    const [nextNotes, nextDocuments, nextTasks, nextMilestones, nextTimeline] = await Promise.all([
      api.listNotes(props.project.id), api.listDocuments(props.project.id), api.listTasks(props.project.id), api.listMilestones(props.project.id), api.listTimeline(props.project.id),
    ]);
    setNotes(nextNotes); setDocuments(nextDocuments); setTasks(nextTasks); setMilestones(nextMilestones); setTimeline(nextTimeline);
  }
  function openCopilot(prompt = "") { setSuggestedPrompt((current) => ({ text: prompt, id: current.id + 1 })); setActiveTab("AI Copilot"); }

  return <div>
    <nav className="glass-card sticky top-16 z-10 mb-7 overflow-x-auto rounded-full border border-white/70 p-1.5 shadow-[0_16px_44px_rgba(54,39,32,.1)] md:top-3">
      <div className="flex min-w-max gap-1">
        {tabs.map(({ label, icon: Icon }) => <button key={label} onClick={() => setActiveTab(label)} className={`flex items-center gap-2 rounded-full px-3.5 py-2.5 text-xs font-bold transition ${activeTab === label ? "bg-[#171923] text-white shadow-[0_8px_22px_rgba(23,25,35,.2)]" : "text-[var(--muted)] hover:bg-white/70 hover:text-[var(--ink)]"}`} type="button"><Icon size={15} />{label}</button>)}
      </div>
    </nav>
    <div className="animate-float-in" key={activeTab}>
      {activeTab === "Overview" && <OverviewPanel project={props.project} notes={notes} chats={props.chats} documents={documents} tasks={tasks} milestones={milestones} timeline={timeline} onOpenCopilot={openCopilot} />}
      {activeTab === "AI Copilot" && <ChatPanel key={suggestedPrompt.id} projectId={props.project.id} notes={notes} initialChats={props.chats} suggestedPrompt={suggestedPrompt.text} onWorkspaceChanged={refreshWorkspace} onViewSection={(section) => setActiveTab(section as Tab)} />}
      {activeTab === "Documents" && <DocumentsPanel projectId={props.project.id} documents={documents} onChanged={refreshWorkspace} onGenerate={openCopilot} />}
      {activeTab === "Notes" && <NotesPanel projectId={props.project.id} notes={notes} onNoteCreated={(note) => setNotes((current) => [note, ...current])} />}
      {activeTab === "Tasks" && <TasksPanel projectId={props.project.id} tasks={tasks} onChanged={refreshWorkspace} onOpenCopilot={openCopilot} />}
      {activeTab === "Milestones" && <MilestonesPanel projectId={props.project.id} milestones={milestones} onChanged={refreshWorkspace} onOpenCopilot={openCopilot} />}
      {activeTab === "Timeline" && <TimelinePanel projectId={props.project.id} items={timeline} onChanged={refreshWorkspace} onOpenCopilot={openCopilot} />}
    </div>
  </div>;
}
