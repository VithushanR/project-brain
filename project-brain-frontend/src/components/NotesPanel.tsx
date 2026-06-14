"use client";

import { FormEvent, useState } from "react";
import { api, getSafeErrorMessage, type Note } from "@/lib/api";
import { AddNoteForm } from "./AddNoteForm";
import { EditIcon, EyeIcon, NoteIcon, SparkIcon, TrashIcon } from "./Icons";
import { FocusedModal } from "./FocusedModal";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { RichMarkdownEditor } from "./RichMarkdownEditor";

export function NotesPanel({ projectId, notes, onNoteCreated, onChanged }: { projectId: number; notes: Note[]; onNoteCreated: (note: Note) => void; onChanged: () => Promise<void> }) {
  const [selected, setSelected] = useState<Note | null>(null);
  const [editing, setEditing] = useState<Note | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");

  function beginEdit(note: Note) {
    setSelected(null);
    setEditing(note);
    setTitle(note.title ?? "");
    setContent(note.content);
    setError("");
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    try {
      await api.updateNote(projectId, editing.id, { title: title || undefined, content });
      setEditing(null);
      await onChanged();
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  }

  async function remove(note: Note) {
    if (!confirm(`Delete "${note.title || "Untitled note"}"?`)) return;
    try {
      await api.deleteNote(projectId, note.id);
      setSelected(null);
      await onChanged();
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="flex items-start gap-3.5"><span className="grid size-11 shrink-0 place-items-center rounded-full border border-[#f2c8b8] bg-[var(--accent-soft)] text-[var(--accent)]"><NoteIcon size={19} /></span><div><p className="eyebrow">Optional memory</p><h2 className="mt-1.5 text-3xl font-semibold tracking-[-.04em]">Notes and context</h2><p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--muted)]">Capture decisions, research, constraints, and requirements whenever they become useful. Notes enrich Copilot but never block your project.</p></div></div>
        <span className="rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--muted)]">{notes.length} memory item{notes.length === 1 ? "" : "s"}</span>
      </div>
      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="grid gap-6 xl:grid-cols-[minmax(520px,1.08fr)_minmax(420px,.92fr)]">
        <div className="panel h-fit rounded-[1.5rem] p-5 xl:sticky xl:top-24"><div className="flex items-center gap-3 border-b border-[var(--line)] pb-4"><span className="grid size-9 place-items-center rounded-full bg-[#e6f7f4] text-[#258f8d]"><SparkIcon size={16} /></span><div><p className="text-sm font-extrabold">Add project memory</p><p className="mt-0.5 text-xs text-[var(--muted)]">Save anything Copilot should remember.</p></div></div><div className="mt-4"><AddNoteForm projectId={projectId} onCreated={onNoteCreated} /></div></div>
        <section>
          {notes.length === 0 ? <div className="panel soft-grid rounded-[1.65rem] p-12 text-center"><span className="orb mx-auto grid size-14 place-items-center rounded-full text-white"><NoteIcon size={23} /></span><p className="mt-5 text-xl font-semibold">No notes, no problem</p><p className="mx-auto mt-2 max-w-md text-sm leading-7 text-[var(--muted)]">Your project is ready without notes. Add one only when there is something worth remembering.</p></div> : <div className="grid gap-4">{notes.map((note) => <article key={note.id} className="panel panel-hover rounded-[1.5rem] p-5"><div className="flex items-start justify-between gap-3"><span className="grid size-10 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]"><NoteIcon size={17} /></span><span className="text-xs font-semibold text-[var(--muted)]">{new Date(note.updated_at).toLocaleDateString()}</span></div><h3 className="mt-4 text-base font-extrabold">{note.title || "Untitled note"}</h3><MarkdownRenderer className="mt-2 line-clamp-5 text-[var(--muted)]" compact content={note.content} /><div className="mt-5 flex items-center gap-2 border-t border-[var(--line)] pt-4"><button className="button-ghost min-h-9 px-3 text-xs" onClick={() => setSelected(note)} type="button"><EyeIcon size={14} />View more</button><button className="icon-button size-9" aria-label="Edit note" onClick={() => beginEdit(note)} type="button"><EditIcon size={14} /></button><button className="icon-button danger-button size-9" aria-label="Delete note" onClick={() => remove(note)} type="button"><TrashIcon size={14} /></button></div></article>)}</div>}
        </section>
      </div>

      {selected && <FocusedModal focused title={selected.title || "Untitled note"} onClose={() => setSelected(null)}><div className="mx-auto max-w-[920px]"><p className="mb-7 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Updated {new Date(selected.updated_at).toLocaleDateString()}</p><MarkdownRenderer content={selected.content} /><div className="mt-8 flex gap-2 border-t border-[var(--line)] pt-5"><button className="button-secondary text-xs" onClick={() => beginEdit(selected)} type="button"><EditIcon size={14} />Edit note</button><button className="button-ghost text-xs text-[var(--danger)]" onClick={() => remove(selected)} type="button"><TrashIcon size={14} />Delete</button></div></div></FocusedModal>}
      {editing && <FocusedModal focused title="Edit note" onClose={() => setEditing(null)}><form className="mx-auto grid max-w-[1000px] gap-5" onSubmit={save}><label className="grid gap-2 text-xs font-bold text-[var(--muted-strong)]">Title<input className="field" value={title} onChange={(event) => setTitle(event.target.value)} /></label><RichMarkdownEditor label="Note content" minHeight="min-h-[460px]" onChange={setContent} value={content} /><div className="flex flex-wrap justify-end gap-2"><button className="button-secondary" onClick={() => setEditing(null)} type="button">Cancel</button><button className="button-primary" type="submit">Save changes</button></div></form></FocusedModal>}
    </div>
  );
}
