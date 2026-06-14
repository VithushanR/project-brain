"use client";

import { FormEvent, useState } from "react";
import type { Note } from "@/lib/api";
import { api, getSafeErrorMessage } from "@/lib/api";
import { NoteIcon } from "./Icons";
import { RichMarkdownEditor } from "./RichMarkdownEditor";

export function AddNoteForm({ projectId, onCreated }: { projectId: number; onCreated: (note: Note) => void }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const note = await api.createNote(projectId, { title: title || undefined, content });
      onCreated(note);
      setTitle("");
      setContent("");
    } catch (err) {
      setError(getSafeErrorMessage(err, "We could not save this note right now. Please try again shortly."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="grid gap-3" onSubmit={submit}>
      <label className="grid gap-2 text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Note title
      <input
        aria-label="Note title"
        className="field"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Note title (optional)"
      />
      </label>
      <RichMarkdownEditor label="Context to remember" minHeight="min-h-44" onChange={setContent} placeholder="Add decisions, requirements, research, risks, or useful context..." value={content} />
      {error && <p className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">{error}</p>}
      <button className="button-primary w-full text-xs" disabled={submitting || !content.trim()} type="submit">
        <NoteIcon size={14} />{submitting ? "Saving memory..." : "Save to project memory"}
      </button>
    </form>
  );
}
