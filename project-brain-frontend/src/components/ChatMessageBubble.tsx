import type { ChatSource } from "@/lib/api";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { SourceNotesList } from "./SourceNotesList";
import { AlertIcon, DocumentIcon, MilestoneIcon, NoteIcon, SparkIcon, TaskIcon, TimelineIcon } from "./Icons";

export type CreatedRecords = { documents: number; notes: number; tasks: number; milestones: number; timeline: number; documentTitle?: string };
export type SaveAction = "document" | "note" | "tasks" | "milestones" | "timeline";
export type DisplayMessage = { id: string; role: "user" | "assistant"; content: string; sources: ChatSource[]; created?: CreatedRecords; pending?: boolean; errorKind?: string | null; retryPrompt?: string };
type Props = { message: DisplayMessage; onSave?: (action: SaveAction, content: string) => void; onView?: (section: string) => void; onRetry?: (prompt: string) => void };

const saveActions = [
  ["document", "Save document", DocumentIcon], ["note", "Save note", NoteIcon], ["tasks", "Create tasks", TaskIcon],
  ["milestones", "Create milestones", MilestoneIcon], ["timeline", "Create timeline", TimelineIcon],
] as const;

export function ChatMessageBubble({ message, onSave, onView, onRetry }: Props) {
  const isUser = message.role === "user";
  const isError = !isUser && Boolean(message.errorKind && message.errorKind !== "invalid_json");
  const created = message.created;
  const feedback = created && [
    created.documents ? `Created ${created.documents} document${created.documents === 1 ? "" : "s"}` : "",
    created.notes ? `Created ${created.notes} note${created.notes === 1 ? "" : "s"}` : "",
    created.tasks ? `Created ${created.tasks} task${created.tasks === 1 ? "" : "s"}` : "",
    created.milestones ? `Created ${created.milestones} milestone${created.milestones === 1 ? "" : "s"}` : "",
    created.timeline ? `Created ${created.timeline} timeline item${created.timeline === 1 ? "" : "s"}` : "",
  ].filter(Boolean);
  const errorTitle = message.errorKind === "quota" ? "Gemini quota reached" : message.errorKind === "backend" ? "Backend unavailable" : "AI provider unavailable";

  return (
    <div className={`animate-float-in flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && <span className={`grid size-9 shrink-0 place-items-center rounded-xl text-white ${isError ? "bg-[#c95750] shadow-[0_7px_20px_rgba(190,70,65,.2)]" : "orb"}`}>{isError ? <AlertIcon size={16} /> : <SparkIcon size={15} />}</span>}
      <article className={`max-w-[92%] rounded-2xl px-5 py-4 text-[13px] leading-7 sm:max-w-[85%] ${isUser ? "rounded-br-md bg-[linear-gradient(135deg,#20202a,#191922)] text-white shadow-[0_10px_30px_rgba(25,24,36,.15)]" : isError ? "rounded-bl-md border border-[#efd0cc] bg-[#fff9f7] text-[var(--ink)] shadow-sm" : "glass-card rounded-bl-md border border-[var(--line)] text-[var(--ink)]"} ${message.pending ? "opacity-60" : ""}`}>
        {isError && <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-[#f1d8d2] pb-3"><div><p className="text-[10px] font-black uppercase tracking-[.14em] text-[#b94747]">{errorTitle}</p><p className="mt-1 text-[10px] leading-5 text-[#805f5a]">No workspace actions were executed.</p></div>{message.retryPrompt && onRetry && <button className="rounded-full border border-[#e6bdb5] bg-white px-3 py-1.5 text-[10px] font-bold text-[#a33f3f] transition hover:bg-[#fff0ed]" onClick={() => onRetry(message.retryPrompt!)} type="button">Retry request</button>}</div>}
        {isUser ? <p className="whitespace-pre-wrap">{message.content}</p> : <div className="markdown"><ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown></div>}
        {!isUser && feedback && feedback.length > 0 && <div className="mt-4 rounded-xl border border-[#f0c8b8] bg-[linear-gradient(135deg,#fff0e9,#f7fcfa)] p-3"><p className="text-[10px] font-bold text-[var(--accent-dark)]">{feedback.join(" / ")}</p><div className="mt-2 flex flex-wrap gap-3">{created?.documents ? <button onClick={() => onView?.("Documents")} className="text-[10px] font-bold text-[var(--accent)]" type="button">Open document</button> : null}{created?.tasks ? <button onClick={() => onView?.("Tasks")} className="text-[10px] font-bold text-[var(--accent)]" type="button">View tasks</button> : null}{created?.milestones ? <button onClick={() => onView?.("Milestones")} className="text-[10px] font-bold text-[var(--accent)]" type="button">View milestones</button> : null}{created?.timeline ? <button onClick={() => onView?.("Timeline")} className="text-[10px] font-bold text-[var(--accent)]" type="button">View timeline</button> : null}</div></div>}
        {!isUser && onSave && !isError && <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[var(--line)] pt-3">{saveActions.map(([action, label, Icon]) => <button key={action} onClick={() => onSave(action, message.content)} className="inline-flex items-center gap-1.5 rounded-full border border-transparent bg-[#f7f1ea] px-2.5 py-1.5 text-[9px] font-bold text-[var(--muted-strong)] transition hover:border-[#f0c8b8] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]" type="button"><Icon size={11} />{label}</button>)}</div>}
        {!isUser && <SourceNotesList sources={message.sources} />}
      </article>
    </div>
  );
}
