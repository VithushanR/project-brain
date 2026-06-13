import Link from "next/link";
import { api, type Project } from "@/lib/api";
import { ProjectCard, type ProjectMetrics } from "@/components/ProjectCard";
import { ErrorState } from "@/components/ErrorState";
import { ChatIcon, DocumentIcon, FolderIcon, PlusIcon, SparkIcon, TaskIcon } from "@/components/Icons";

export default async function ProjectsPage() {
  let projects: Project[] = [];
  let metrics: Record<number, ProjectMetrics> = {};
  let error = "";
  try {
    projects = await api.listProjects();
    const rows = await Promise.all(projects.map(async (project) => {
      const [notes, documents, tasks, milestones, timeline, chats] = await Promise.all([
        api.listNotes(project.id), api.listDocuments(project.id), api.listTasks(project.id),
        api.listMilestones(project.id), api.listTimeline(project.id), api.listChats(project.id),
      ]);
      return [project.id, { notes: notes.length, documents: documents.length, tasks: tasks.length, milestones: milestones.length, timeline: timeline.length, chats: chats.length }] as const;
    }));
    metrics = Object.fromEntries(rows);
  } catch (err) {
    error = err instanceof Error ? err.message : "Unable to load projects.";
  }

  const stats = [
    { label: "Active projects", value: projects.length, copy: "Ideas in motion", icon: FolderIcon, tone: "from-[#fff0e9] to-[#fff9f3] text-[#d94d43]" },
    { label: "Project assets", value: Object.values(metrics).reduce((sum, value) => sum + value.notes + value.documents, 0), copy: "Optional context captured", icon: DocumentIcon, tone: "from-[#e6f7f4] to-[#f7fcfa] text-[#258f8d]" },
    { label: "Action items", value: Object.values(metrics).reduce((sum, value) => sum + value.tasks, 0), copy: "When execution needs them", icon: TaskIcon, tone: "from-[#fff2d9] to-[#fffaf1] text-[#b97620]" },
    { label: "Copilot messages", value: Object.values(metrics).reduce((sum, value) => sum + value.chats, 0), copy: "Ideas explored together", icon: ChatIcon, tone: "from-[#edeafb] to-[#faf9ff] text-[#6f5bae]" },
  ];

  return (
    <main className="mx-auto min-w-0 max-w-[1540px] px-5 py-7 sm:px-7 lg:px-10 lg:py-10">
      <section className="relative w-full max-w-full overflow-hidden rounded-[2.35rem] border border-white/10 bg-[#10131f] px-6 py-11 text-white shadow-[0_30px_90px_rgba(35,25,30,.22)] sm:px-9 sm:py-14 xl:px-12">
        <div className="absolute inset-0 bg-[url('/brain-landscape.png')] bg-cover bg-[66%_center] opacity-80" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#10131f_5%,rgba(16,19,31,.94)_38%,rgba(16,19,31,.25)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_50%,rgba(16,19,31,.7))]" />
        <div className="relative max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/16 bg-white/8 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.16em] text-[#ffd0a3] backdrop-blur-xl"><SparkIcon size={13} /> Intelligence workspace</div>
          <h1 className="mt-6 break-words text-[2.7rem] font-medium leading-[1.02] tracking-[-0.06em] sm:text-6xl lg:text-[4.4rem]">Give every idea a place to become clear.</h1>
          <p className="mt-6 max-w-xl text-sm leading-7 text-white/66 sm:text-base">Project Brain turns the context you already have into sharper thinking. Add tasks, notes, and plans only when they help.</p>
          <Link className="button-primary mt-7" href="/projects/new"><PlusIcon size={16} /> Create project</Link>
        </div>
      </section>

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
          <div><p className="eyebrow">Portfolio</p><h2 className="mt-2 text-2xl font-[760] tracking-[-.03em]">Your projects</h2></div>
          <span className="text-xs text-[var(--muted)]">Context confidence is independent of optional workspace assets</span>
        </div>
        {error ? <ErrorState message={error} /> : projects.length === 0 ? (
          <div className="panel soft-grid overflow-hidden rounded-[2rem] px-6 py-16 text-center">
            <span className="orb mx-auto grid size-14 place-items-center rounded-2xl text-white"><SparkIcon size={23} /></span>
            <p className="mt-6 text-2xl font-[760] tracking-[-.03em]">Build your first project workspace</p>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-[var(--muted)]">Bring a rough idea. Project Brain will help shape its memory, documents, milestones, timeline, and next steps.</p>
            <Link className="button-primary mt-7" href="/projects/new"><PlusIcon size={16} /> Start shaping an idea</Link>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">{projects.map((project) => <ProjectCard key={project.id} project={project} metrics={metrics[project.id]} />)}</div>
        )}
      </section>
    </main>
  );
}
