"use client";

import Link from "next/link";
import type { Project } from "@/lib/api";
import { ArrowIcon, DocumentIcon, EditIcon, MilestoneIcon, NoteIcon, TaskIcon, TimelineIcon, TrashIcon } from "./Icons";

export type ProjectMetrics = { notes: number; documents: number; tasks: number; milestones: number; timeline: number; chats: number };

export function ProjectCard({ project, metrics, onEdit, onDelete }: { project: Project; metrics: ProjectMetrics; onEdit: (project: Project) => void; onDelete: (project: Project) => void }) {
  return (
    <article className="panel panel-hover group relative flex min-h-[330px] flex-col overflow-hidden rounded-[1.65rem] p-6">
      <div className="absolute -right-10 -top-12 size-36 rounded-full bg-[#ffac6e]/10 blur-2xl transition group-hover:bg-[#ff765f]/16" />
      <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#f0785d]/65 to-transparent" />
      <div className="flex items-start justify-between gap-3">
        <span className="signal-pill">Project workspace</span>
        <div className="relative flex items-center gap-1.5">
          <Link className="rounded-full border border-[var(--line)] bg-white/70 px-3 py-2 text-xs font-extrabold text-[var(--muted-strong)] transition hover:border-[#f2b3a5] hover:text-[var(--accent)]" href={`/projects/${project.id}`}>Open project</Link>
          <button aria-label={`Edit ${project.name}`} className="icon-button size-9 bg-white/70" onClick={() => onEdit(project)} title="Edit project" type="button"><EditIcon size={14} /></button>
          <button aria-label={`Delete ${project.name}`} className="icon-button danger-button size-9 bg-white/70" onClick={() => onDelete(project)} title="Delete project" type="button"><TrashIcon size={14} /></button>
        </div>
      </div>
      <h2 className="relative mt-7 text-2xl font-semibold tracking-[-.035em]"><Link className="transition hover:text-[var(--accent-dark)]" href={`/projects/${project.id}`}>{project.name}</Link></h2>
      <p className="mt-2 line-clamp-3 text-sm leading-7 text-[var(--muted)]">{project.description || "A new idea waiting for a project description and structured workspace."}</p>
      <div className="mt-auto pt-7">
        <div className="grid grid-cols-5 gap-1 border-t border-[var(--line)] pt-4 text-center text-xs font-bold text-[var(--muted)]">
          <span className="grid gap-0.5"><NoteIcon className="mx-auto" size={15} /><strong className="text-[var(--ink)]">{metrics.notes}</strong><small className="text-[9px] font-semibold">Notes</small></span>
          <span className="grid gap-0.5"><DocumentIcon className="mx-auto" size={15} /><strong className="text-[var(--ink)]">{metrics.documents}</strong><small className="text-[9px] font-semibold">Docs</small></span>
          <span className="grid gap-0.5"><TaskIcon className="mx-auto" size={15} /><strong className="text-[var(--ink)]">{metrics.tasks}</strong><small className="text-[9px] font-semibold">Tasks</small></span>
          <span className="grid gap-0.5"><MilestoneIcon className="mx-auto" size={15} /><strong className="text-[var(--ink)]">{metrics.milestones}</strong><small className="text-[9px] font-semibold">Goals</small></span>
          <span className="grid gap-0.5"><TimelineIcon className="mx-auto" size={15} /><strong className="text-[var(--ink)]">{metrics.timeline}</strong><small className="text-[9px] font-semibold">Timeline</small></span>
        </div>
        <Link className="mt-4 flex items-center justify-between text-xs text-[var(--muted)] transition hover:text-[var(--accent-dark)]" href={`/projects/${project.id}`}><span>Updated {new Date(project.updated_at).toLocaleDateString()}</span><ArrowIcon className="text-[var(--accent)] transition group-hover:translate-x-1" size={15} /></Link>
      </div>
    </article>
  );
}
