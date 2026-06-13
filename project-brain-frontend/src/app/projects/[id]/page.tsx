import Link from "next/link";
import { notFound } from "next/navigation";
import { api, type ChatMessage, type Document, type Milestone, type Note, type Project, type Task, type TimelineItem } from "@/lib/api";
import { ErrorState } from "@/components/ErrorState";
import { ProjectWorkspace } from "@/components/ProjectWorkspace";
import { getProjectConfidence } from "@/lib/project-confidence";
import { BackIcon, CheckIcon, ClockIcon, SparkIcon } from "@/components/Icons";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const projectId = Number(id);
  if (!Number.isInteger(projectId)) notFound();

  let project: Project; let notes: Note[]; let chats: ChatMessage[]; let documents: Document[]; let tasks: Task[]; let milestones: Milestone[]; let timeline: TimelineItem[];
  try {
    [project, notes, chats, documents, tasks, milestones, timeline] = await Promise.all([api.getProject(projectId), api.listNotes(projectId), api.listChats(projectId), api.listDocuments(projectId), api.listTasks(projectId), api.listMilestones(projectId), api.listTimeline(projectId)]);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to load project.";
    if (message === "Project not found") notFound();
    return <main className="mx-auto max-w-2xl px-5 py-16"><Link href="/projects" className="button-ghost"><BackIcon size={15} /> All projects</Link><div className="mt-8"><ErrorState message={message} /></div></main>;
  }

  const confidence = getProjectConfidence(project);

  return (
    <main className="mx-auto min-w-0 max-w-[1640px] px-5 py-6 sm:px-7 lg:px-9 lg:py-8">
      <nav className="flex items-center gap-2 text-xs font-semibold text-[var(--muted)]">
        <Link href="/projects" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 transition hover:bg-white hover:text-[var(--accent-dark)] hover:shadow-sm"><BackIcon size={14} /> Projects</Link>
        <span className="text-[#c7c3cc]">/</span><span className="max-w-52 truncate text-[var(--muted-strong)]">{project.name}</span>
      </nav>
      <header className="relative my-5 overflow-hidden rounded-[2rem] border border-white/10 bg-[#10131f] px-6 py-8 text-white shadow-[0_28px_80px_rgba(35,25,30,.2)] sm:px-8 lg:px-9">
        <div className="absolute inset-0 bg-[url('/brain-landscape.png')] bg-cover bg-[74%_58%] opacity-55" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#10131f_4%,rgba(16,19,31,.9)_52%,rgba(16,19,31,.38))]" />
        <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
          <div className="max-w-4xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[9px] font-extrabold uppercase tracking-[.14em] text-[#ffd0a3] backdrop-blur-xl"><SparkIcon size={12} />{confidence.stage}</span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/52"><ClockIcon size={13} /> Updated {new Date(project.updated_at).toLocaleDateString()}</span>
            </div>
            <h1 className="mt-5 text-4xl font-medium tracking-[-0.055em] sm:text-5xl lg:text-[3.5rem]">{project.name}</h1>
            <p className="mt-4 max-w-3xl whitespace-pre-wrap text-sm leading-7 text-white/64">{project.description || "This is a fresh idea. Add context whenever it becomes useful; the workspace is already ready for exploration."}</p>
          </div>
          <div className="w-full min-w-0 rounded-2xl border border-white/14 bg-white/10 p-5 shadow-[inset_0_1px_rgba(255,255,255,.16)] backdrop-blur-2xl lg:w-auto lg:min-w-[290px]">
            <div className="flex items-center justify-between gap-5"><div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-white/46">Context confidence</p><p className="mt-1 text-xs text-white/55">{confidence.detail}</p></div><strong className="text-3xl font-extrabold text-[#ffbd67]">{confidence.score}%</strong></div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#ff6b5c] to-[#ffc35e]" style={{ width: `${confidence.score}%` }} /></div>
            <div className="mt-3 flex items-center gap-1.5 text-[10px] font-semibold text-white/48"><CheckIcon size={12} className="text-[#64d6ba]" />Tasks and notes are always optional</div>
          </div>
        </div>
      </header>
      <ProjectWorkspace project={project} notes={notes} chats={chats} documents={documents} tasks={tasks} milestones={milestones} timeline={timeline} />
    </main>
  );
}
