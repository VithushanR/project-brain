import type { Note } from "@/lib/api";
import { AddNoteForm } from "./AddNoteForm";
import { NoteIcon, SparkIcon } from "./Icons";

export function NotesPanel({ projectId, notes, onNoteCreated }: { projectId: number; notes: Note[]; onNoteCreated: (note: Note) => void }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="flex items-start gap-3.5"><span className="grid size-11 shrink-0 place-items-center rounded-full border border-[#f2c8b8] bg-[var(--accent-soft)] text-[var(--accent)]"><NoteIcon size={19} /></span><div><p className="eyebrow">Optional memory</p><h2 className="mt-1.5 text-3xl font-semibold tracking-[-.04em]">Notes and context</h2><p className="mt-2 max-w-2xl text-xs leading-6 text-[var(--muted)]">Capture decisions, research, constraints, and requirements whenever they become useful. Notes enrich Copilot but never block your project.</p></div></div>
        <span className="rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-[10px] font-bold text-[var(--muted)]">{notes.length} memory item{notes.length === 1 ? "" : "s"}</span>
      </div>
      <div className="grid gap-6 xl:grid-cols-[370px_1fr]">
        <div className="panel h-fit rounded-[1.5rem] p-5 xl:sticky xl:top-24"><div className="flex items-center gap-3 border-b border-[var(--line)] pb-4"><span className="grid size-9 place-items-center rounded-full bg-[#e6f7f4] text-[#258f8d]"><SparkIcon size={16} /></span><div><p className="text-xs font-extrabold">Add project memory</p><p className="mt-0.5 text-[10px] text-[var(--muted)]">Save anything Copilot should remember.</p></div></div><div className="mt-4"><AddNoteForm projectId={projectId} onCreated={onNoteCreated} /></div></div>
        <section>
          {notes.length === 0 ? <div className="panel soft-grid rounded-[1.65rem] p-12 text-center"><span className="orb mx-auto grid size-14 place-items-center rounded-full text-white"><NoteIcon size={23} /></span><p className="mt-5 text-xl font-semibold">No notes, no problem</p><p className="mx-auto mt-2 max-w-md text-xs leading-6 text-[var(--muted)]">Your project is ready without notes. Add one only when there is something worth remembering.</p></div> : <div className="grid gap-4 md:grid-cols-2">{notes.map((note) => <article key={note.id} className="panel panel-hover rounded-[1.5rem] p-5"><div className="flex items-start justify-between gap-3"><span className="grid size-9 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]"><NoteIcon size={16} /></span><span className="text-[9px] font-semibold text-[var(--muted)]">{new Date(note.created_at).toLocaleDateString()}</span></div><h3 className="mt-4 text-sm font-extrabold">{note.title || "Untitled note"}</h3><p className="mt-2 line-clamp-6 whitespace-pre-wrap text-xs leading-6 text-[var(--muted)]">{note.content}</p><div className="mt-4 border-t border-[var(--line)] pt-3 text-[9px] font-bold uppercase tracking-wider text-[var(--accent)]">Project memory</div></article>)}</div>}
        </section>
      </div>
    </div>
  );
}
