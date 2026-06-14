import Link from "next/link";
import { notFound } from "next/navigation";
import { api, getSafeErrorMessage, isNotFoundError, type ChatMessage, type Document, type Milestone, type Note, type Project, type SystemStatus, type Task, type TimelineItem } from "@/lib/api";
import { ErrorState } from "@/components/ErrorState";
import { ProjectWorkspace } from "@/components/ProjectWorkspace";
import { ProjectHeroCopilotButton } from "@/components/ProjectHeroCopilotButton";
import { BackIcon, ClockIcon, SparkIcon } from "@/components/Icons";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const projectId = Number(id);
  if (!Number.isInteger(projectId)) notFound();

  let project: Project; let notes: Note[]; let chats: ChatMessage[]; let documents: Document[]; let tasks: Task[]; let milestones: Milestone[]; let timeline: TimelineItem[]; let systemStatus: SystemStatus;
  try {
    [project, notes, chats, documents, tasks, milestones, timeline, systemStatus] = await Promise.all([api.getProject(projectId), api.listNotes(projectId), api.listChats(projectId), api.listDocuments(projectId), api.listTasks(projectId), api.listMilestones(projectId), api.listTimeline(projectId), api.getSystemStatus().catch(() => ({ status: "ok", ai_mode: "unknown", iq_configured_provider: "local", iq_effective_provider: "local", iq_message: "Local Project IQ grounding enabled." }))]);
  } catch (err) {
    if (isNotFoundError(err)) notFound();
    return <main className="mx-auto max-w-2xl px-5 py-16"><Link href="/projects" className="button-ghost"><BackIcon size={15} /> All projects</Link><div className="mt-8"><ErrorState title="This project is temporarily unavailable" message={getSafeErrorMessage(err)} /></div></main>;
  }
  const iqStatusLabel = systemStatus.iq_configured_provider === "foundry"
    ? systemStatus.iq_effective_provider === "foundry"
      ? "Foundry IQ: Azure Search connected"
      : "Foundry IQ: Not configured"
    : "Project IQ: Local grounding enabled";

  return (
    <main className="mx-auto min-w-0 max-w-[1640px] px-5 py-6 sm:px-7 lg:px-9 lg:py-8">
      <nav className="flex items-center gap-2 text-sm font-semibold text-[var(--muted)]">
        <Link href="/projects" className="inline-flex items-center gap-2 rounded-full border border-transparent px-3 py-2 transition hover:border-[var(--line)] hover:bg-white/75 hover:text-[var(--accent-dark)] hover:shadow-sm"><BackIcon size={15} /> Back to projects</Link>
        <span className="text-[#c7c3cc]">/</span><span className="max-w-52 truncate text-[var(--muted-strong)]">{project.name}</span>
      </nav>
      <header className="relative my-5 overflow-hidden rounded-[2rem] border border-white/10 bg-[#10131f] px-6 py-8 text-white shadow-[0_28px_80px_rgba(35,25,30,.2)] sm:px-8 lg:px-9">
        <div className="absolute inset-0 bg-[url('/brain-landscape.png')] bg-cover bg-[74%_58%] opacity-55" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#10131f_4%,rgba(16,19,31,.9)_52%,rgba(16,19,31,.38))]" />
        <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-4xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[9px] font-extrabold uppercase tracking-[.14em] text-[#ffd0a3] backdrop-blur-xl"><SparkIcon size={12} />Active project</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#77d5c8]/25 bg-[#4ec6b4]/10 px-3 py-1 text-[9px] font-extrabold uppercase tracking-[.12em] text-[#a9eee2] backdrop-blur-xl"><SparkIcon size={12} />{iqStatusLabel}</span>
              {systemStatus.ai_mode === "mock" && <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffc878]/25 bg-[#f4a642]/10 px-3 py-1 text-[9px] font-extrabold uppercase tracking-[.12em] text-[#ffd29b] backdrop-blur-xl">Demo AI mode</span>}
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/52"><ClockIcon size={13} /> Updated {new Date(project.updated_at).toLocaleDateString()}</span>
            </div>
            <h1 className="mt-5 text-4xl font-medium tracking-[-0.055em] sm:text-5xl lg:text-[3.5rem]">{project.name}</h1>
            <p className="mt-4 max-w-3xl whitespace-pre-wrap text-sm leading-7 text-white/68">{project.description || "This is a fresh idea. Add context whenever it becomes useful."}</p>
          </div>
          <div className="flex shrink-0 items-center lg:pb-1"><ProjectHeroCopilotButton /></div>
        </div>
      </header>
      <ProjectWorkspace project={project} notes={notes} chats={chats} documents={documents} tasks={tasks} milestones={milestones} timeline={timeline} systemStatus={systemStatus} />
    </main>
  );
}
