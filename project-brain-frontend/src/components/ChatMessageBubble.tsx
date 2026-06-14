import type { ChatSource } from "@/lib/api";
import { SourceNotesList } from "./SourceNotesList";
import { AlertIcon, DocumentIcon, MilestoneIcon, NoteIcon, SparkIcon, TaskIcon, TimelineIcon } from "./Icons";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { formatMarkdownForDisplay } from "@/lib/rich-text";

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
  const errorTitle = "Copilot needs a moment";

  return (
    <div className={`animate-float-in flex gap-3 ${isUser ? "justify-end pr-3" : "justify-start pl-1"}`}>
      {!isUser && <span className={`grid size-10 shrink-0 place-items-center rounded-xl text-white ${isError ? "bg-[#c95750] shadow-[0_7px_20px_rgba(190,70,65,.2)]" : "orb"}`}>{isError ? <AlertIcon size={17} /> : <SparkIcon size={16} />}</span>}
      <article className={`max-w-[94%] rounded-2xl px-5 py-5 text-base leading-7 sm:px-6 ${isUser ? "sm:max-w-[68%] rounded-br-md border border-white/10 bg-[linear-gradient(135deg,#4f46a5,#713d88_55%,#d75b58)] text-white shadow-[0_12px_34px_rgba(79,70,165,.22)]" : "sm:max-w-[84%]"} ${!isUser && isError ? "rounded-bl-md border border-[#efd0cc] bg-[#fff9f7] text-[var(--ink)] shadow-sm" : !isUser ? "rounded-bl-md border border-white/90 bg-white/78 text-[var(--ink)] shadow-[0_18px_50px_rgba(62,43,37,.13)] backdrop-blur-2xl" : ""} ${message.pending ? "opacity-60" : ""}`}>
        {isError && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#f1d8d2] pb-4"><div><p className="text-xs font-black uppercase tracking-[.14em] text-[#b94747]">{errorTitle}</p><p className="mt-1 text-xs leading-5 text-[#805f5a]">No workspace actions were executed.</p></div>{message.retryPrompt && onRetry && <button className="rounded-full border border-[#e6bdb5] bg-white px-3.5 py-2 text-xs font-bold text-[#a33f3f] transition hover:bg-[#fff0ed]" onClick={() => onRetry(message.retryPrompt!)} type="button">Retry request</button>}</div>}
        {message.pending ? <p className="text-sm font-semibold text-[var(--muted)]">Project Brain is thinking<span className="inline-flex w-5 justify-around"><span className="animate-pulse">.</span><span className="animate-pulse [animation-delay:150ms]">.</span><span className="animate-pulse [animation-delay:300ms]">.</span></span></p> : isUser ? <p className="whitespace-pre-wrap text-base leading-7">{message.content}</p> : <MarkdownRenderer className="copilot-markdown" content={formatMarkdownForDisplay(message.content)} markdownOnly />}
        {!isUser && feedback && feedback.length > 0 && <div className="mt-5 rounded-xl border border-[#f0c8b8] bg-[linear-gradient(135deg,#fff0e9,#f7fcfa)] p-4"><p className="text-xs font-bold text-[var(--accent-dark)]">{feedback.join(" / ")}</p><div className="mt-2 flex flex-wrap gap-3">{created?.documents ? <button onClick={() => onView?.("Documents")} className="text-xs font-bold text-[var(--accent)]" type="button">Open document</button> : null}{created?.tasks ? <button onClick={() => onView?.("Tasks")} className="text-xs font-bold text-[var(--accent)]" type="button">View tasks</button> : null}{created?.milestones ? <button onClick={() => onView?.("Milestones")} className="text-xs font-bold text-[var(--accent)]" type="button">View milestones</button> : null}{created?.timeline ? <button onClick={() => onView?.("Timeline")} className="text-xs font-bold text-[var(--accent)]" type="button">View timeline</button> : null}</div></div>}
        {!isUser && !message.pending && onSave && !isError && <div className="mt-5 flex flex-wrap gap-2 border-t border-[var(--line)] pt-4">{saveActions.map(([action, label, Icon]) => <button key={action} onClick={() => onSave(action, message.content)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-transparent bg-[#f7f1ea] px-3 py-2 text-xs font-bold text-[var(--muted-strong)] transition hover:border-[#f0c8b8] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]" type="button"><Icon size={13} />{label}</button>)}</div>}
        {!isUser && <SourceNotesList sources={message.sources} />}
      </article>
    </div>
  );
}
