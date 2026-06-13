import Link from "next/link";
import type { Project } from "@/lib/api";
import { getProjectConfidence } from "@/lib/project-confidence";
import { ArrowIcon, DocumentIcon, TaskIcon, TimelineIcon } from "./Icons";

export type ProjectMetrics = { notes: number; documents: number; tasks: number; milestones: number; timeline: number; chats: number };

export function ProjectCard({ project, metrics }: { project: Project; metrics: ProjectMetrics }) {
  const confidence = getProjectConfidence(project);

  return (
    <Link href={`/projects/${project.id}`} className="panel panel-hover group relative flex min-h-[320px] flex-col overflow-hidden rounded-[1.65rem] p-6">
      <div className="absolute -right-10 -top-12 size-36 rounded-full bg-[#ffac6e]/10 blur-2xl transition group-hover:bg-[#ff765f]/16" />
      <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#f0785d]/65 to-transparent" />
      <div className="flex items-start justify-between gap-3">
        <span className="signal-pill">{confidence.stage}</span>
        <span className="icon-button size-10 bg-white/70 group-hover:border-[#f2b3a5] group-hover:text-[var(--accent)]"><ArrowIcon size={16} /></span>
      </div>
      <h2 className="mt-7 text-2xl font-semibold tracking-[-.035em]">{project.name}</h2>
      <p className="mt-2 line-clamp-3 text-sm leading-6 text-[var(--muted)]">{project.description || "A new idea waiting for a project description and structured workspace."}</p>
      <div className="mt-auto pt-7">
        <div className="flex items-center justify-between text-[11px] font-extrabold"><span className="text-[var(--muted)]">Context confidence</span><span className="text-[var(--accent-dark)]">{confidence.score}%</span></div>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#eee8e0]"><div className="h-full rounded-full bg-gradient-to-r from-[#ed5b4e] via-[#f58c54] to-[#f3b44e] transition-[width] duration-500" style={{ width: `${confidence.score}%` }} /></div>
        <p className="mt-2 text-[10px] text-[var(--muted)]">{confidence.detail}. Optional assets never block readiness.</p>
        <div className="mt-5 flex items-center gap-4 border-t border-[var(--line)] pt-4 text-[10px] font-semibold text-[var(--muted)]">
          <span className="flex items-center gap-1.5"><DocumentIcon size={13} />{metrics.notes + metrics.documents}</span>
          <span className="flex items-center gap-1.5"><TaskIcon size={13} />{metrics.tasks}</span>
          <span className="flex items-center gap-1.5"><TimelineIcon size={13} />{metrics.timeline}</span>
          <span className="ml-auto">{new Date(project.updated_at).toLocaleDateString()}</span>
        </div>
      </div>
    </Link>
  );
}
