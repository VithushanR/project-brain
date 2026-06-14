"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { api, getSafeErrorMessage, type Project } from "@/lib/api";
import { ProjectCard, type ProjectMetrics } from "./ProjectCard";
import { FocusedModal } from "./FocusedModal";
import { AlertIcon, ChatIcon, DocumentIcon, EditIcon, FolderIcon, PlusIcon, SparkIcon, TaskIcon, TrashIcon } from "./Icons";

const emptyMetrics: ProjectMetrics = { notes: 0, documents: 0, tasks: 0, milestones: 0, timeline: 0, chats: 0 };

export function ProjectsDashboard({ initialProjects, initialMetrics }: { initialProjects: Project[]; initialMetrics: Record<number, ProjectMetrics> }) {
  const [projects, setProjects] = useState(initialProjects);
  const [metrics, setMetrics] = useState(initialMetrics);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [error, setError] = useState("");

  const stats = useMemo(() => [
    { label: "Active projects", value: projects.length, copy: "Ideas in motion", icon: FolderIcon, tone: "from-[#fff0e9] to-[#fff9f3] text-[#d94d43]" },
    { label: "Project assets", value: Object.values(metrics).reduce((sum, value) => sum + value.notes + value.documents, 0), copy: "Optional context captured", icon: DocumentIcon, tone: "from-[#e6f7f4] to-[#f7fcfa] text-[#258f8d]" },
    { label: "Action items", value: Object.values(metrics).reduce((sum, value) => sum + value.tasks, 0), copy: "When execution needs them", icon: TaskIcon, tone: "from-[#fff2d9] to-[#fffaf1] text-[#b97620]" },
    { label: "Copilot messages", value: Object.values(metrics).reduce((sum, value) => sum + value.chats, 0), copy: "Ideas explored together", icon: ChatIcon, tone: "from-[#edeafb] to-[#faf9ff] text-[#6f5bae]" },
  ], [metrics, projects.length]);

  function beginEdit(project: Project) {
    setEditing(project);
    setName(project.name);
    setDescription(project.description ?? "");
    setError("");
  }

  function beginDelete(project: Project) {
    setDeleting(project);
    setError("");
  }

  async function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || !name.trim()) return;
    setSaving(true);
    setError("");
    try {
      const updated = await api.updateProject(editing.id, { name: name.trim(), description: description.trim() || null });
      setProjects((current) => current.map((project) => project.id === updated.id ? updated : project));
      setEditing(null);
    } catch (err) {
      setError(getSafeErrorMessage(err, "We could not save this project right now. Please try again shortly."));
    } finally {
      setSaving(false);
    }
  }

  async function deleteProject() {
    if (!deleting) return;
    setDeletingBusy(true);
    setError("");
    try {
      await api.deleteProject(deleting.id);
      setProjects((current) => current.filter((project) => project.id !== deleting.id));
      setMetrics((current) => Object.fromEntries(Object.entries(current).filter(([id]) => Number(id) !== deleting.id)));
      setDeleting(null);
    } catch (err) {
      setError(getSafeErrorMessage(err, "We could not delete this project right now. Please try again shortly."));
    } finally {
      setDeletingBusy(false);
    }
  }

  return (
    <>
      <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, copy, icon: Icon, tone }) => (
          <article key={label} className="panel panel-hover group rounded-2xl p-5">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-[var(--muted)]">{label}</p><strong className="mt-3 block text-4xl font-[780] tracking-[-.04em]">{value}</strong></div>
              <span className={`grid size-10 place-items-center rounded-xl bg-gradient-to-br ${tone}`}><Icon size={18} /></span>
            </div>
            <p className="mt-4 border-t border-[var(--line)] pt-3 text-xs text-[var(--muted)]">{copy}</p>
          </article>
        ))}
      </section>

      <section className="mt-10">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div><p className="eyebrow">Project dashboard</p><h2 className="mt-2 text-3xl font-[760] tracking-[-.03em]">Your projects</h2></div>
          <span className="text-sm text-[var(--muted)]">Real project activity and saved workspace data</span>
        </div>
        {projects.length === 0 ? (
          <div className="panel soft-grid overflow-hidden rounded-[2rem] px-6 py-16 text-center">
            <span className="orb mx-auto grid size-14 place-items-center rounded-2xl text-white"><SparkIcon size={23} /></span>
            <p className="mt-6 text-2xl font-[760] tracking-[-.03em]">Build your first project workspace</p>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-[var(--muted)]">Bring a rough idea. Project Brain will help shape its memory, documents, milestones, timeline, and next steps.</p>
            <Link className="button-primary mt-7" href="/projects/new"><PlusIcon size={16} /> Start shaping an idea</Link>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">{projects.map((project) => <ProjectCard key={project.id} metrics={metrics[project.id] ?? emptyMetrics} onDelete={beginDelete} onEdit={beginEdit} project={project} />)}</div>
        )}
      </section>

      {editing && (
        <FocusedModal title="Edit project" onClose={() => { if (!saving) setEditing(null); }}>
          <form className="grid gap-5" onSubmit={saveProject}>
            <div className="glass-card rounded-2xl border border-[var(--line)] p-4 text-sm leading-7 text-[var(--muted)]">
              <span className="mb-3 grid size-10 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]"><EditIcon size={17} /></span>
              Update the project details shown across the dashboard and workspace.
            </div>
            <label className="grid gap-2 text-xs font-bold text-[var(--muted-strong)]">Project name<input autoFocus className="field" maxLength={200} onChange={(event) => setName(event.target.value)} required value={name} /></label>
            <label className="grid gap-2 text-xs font-bold text-[var(--muted-strong)]">Project description<textarea className="field min-h-44 resize-y" onChange={(event) => setDescription(event.target.value)} placeholder="Describe the project context, goals, and direction..." value={description} /></label>
            {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--line)] pt-5">
              <button className="button-secondary" disabled={saving} onClick={() => setEditing(null)} type="button">Cancel</button>
              <button className="button-primary" disabled={saving || !name.trim()} type="submit">{saving ? "Saving changes..." : "Save changes"}</button>
            </div>
          </form>
        </FocusedModal>
      )}

      {deleting && (
        <FocusedModal title="Delete project?" onClose={() => { if (!deletingBusy) setDeleting(null); }}>
          <div className="grid gap-6">
            <div className="rounded-[1.4rem] border border-[#efc4bd] bg-gradient-to-br from-[#fff1ee] to-[#fffaf7] p-5">
              <span className="grid size-11 place-items-center rounded-full bg-[#ffe1dc] text-[var(--danger)]"><AlertIcon size={20} /></span>
              <p className="mt-4 text-lg font-extrabold tracking-[-.02em]">{deleting.name}</p>
              <p className="mt-2 text-sm leading-7 text-[#805f5a]">This will permanently delete the project and its related notes, documents, tasks, milestones, timeline items, and chat history. This action cannot be undone.</p>
            </div>
            {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--line)] pt-5">
              <button className="button-secondary" disabled={deletingBusy} onClick={() => setDeleting(null)} type="button">Cancel</button>
              <button className="button-primary !bg-[linear-gradient(135deg,#d54b45,#a93238)]" disabled={deletingBusy} onClick={() => void deleteProject()} type="button"><TrashIcon size={15} /> {deletingBusy ? "Deleting project..." : "Delete project"}</button>
            </div>
          </div>
        </FocusedModal>
      )}
    </>
  );
}
