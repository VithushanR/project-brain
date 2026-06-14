import type { ChatSource } from "@/lib/api";

export function SourceNotesList({ sources }: { sources: ChatSource[] }) {
  if (!sources.length) return null;
  return <div className="mt-5 border-t border-[var(--line)] pt-4"><p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Project IQ sources</p><div className="mt-2 flex flex-wrap gap-2">{sources.map((source, index) => {
    const provider = source.provider === "foundry" ? "Azure AI Search" : source.provider === "active_project" ? "Active workspace" : source.provider === "copilot" ? "Copilot source" : source.provider || "Local Project IQ";
    const type = source.source_type || "note";
    const id = source.source_id || source.note_id;
    return <span key={`${type}-${id ?? index}`} className="rounded-xl border border-[#f0c8b8] bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-dark)]"><span className="block">{source.title || "Untitled source"} · {type}</span><span className="mt-0.5 block text-[10px] font-bold uppercase tracking-wider opacity-65">{provider}</span></span>;
  })}</div></div>;
}
