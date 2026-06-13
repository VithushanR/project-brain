import type { ChatSource } from "@/lib/api";

export function SourceNotesList({ sources }: { sources: ChatSource[] }) {
  if (!sources.length) return null;
  return <div className="mt-4 border-t border-[var(--line)] pt-3"><p className="text-[9px] font-bold uppercase tracking-wider text-[var(--muted)]">Project memory used</p><div className="mt-2 flex flex-wrap gap-1.5">{sources.map((source) => <span key={source.note_id} className="rounded-full border border-[#f0c8b8] bg-[var(--accent-soft)] px-2.5 py-1 text-[9px] font-semibold text-[var(--accent-dark)]">#{source.note_id} {source.title || "Untitled note"}</span>)}</div></div>;
}
