import Link from "next/link";
import { api, getSafeErrorMessage, type Project } from "@/lib/api";
import type { ProjectMetrics } from "@/components/ProjectCard";
import { ProjectsDashboard } from "@/components/ProjectsDashboard";
import { ErrorState } from "@/components/ErrorState";
import { PlusIcon, SparkIcon } from "@/components/Icons";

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
    error = getSafeErrorMessage(err);
  }

  return (
    <main className="mx-auto min-w-0 max-w-[1720px] px-5 py-7 sm:px-7 lg:px-10 lg:py-10">
      <section className="hero-mesh relative w-full max-w-full overflow-hidden rounded-[2.35rem] border border-white/10 bg-[#10131f] px-6 py-12 text-white shadow-[0_30px_90px_rgba(35,25,30,.22)] sm:px-10 sm:py-16 xl:px-14">
        <div className="absolute inset-0 bg-[url('/brain-landscape.png')] bg-cover bg-[66%_center] opacity-80" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#10131f_5%,rgba(16,19,31,.94)_38%,rgba(16,19,31,.25)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_50%,rgba(16,19,31,.7))]" />
        <div className="relative max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/16 bg-white/8 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.16em] text-[#ffd0a3] backdrop-blur-xl"><SparkIcon size={13} /> Intelligence workspace</div>
          <h1 className="mt-6 break-words text-[2.8rem] font-medium leading-[1.02] tracking-[-0.06em] sm:text-6xl lg:text-[4.7rem]">Turn early ideas into execution-ready projects.</h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-white/68 sm:text-lg">Brainstorm, document, plan, and organize the work before execution begins.</p>
          <Link className="button-primary mt-7" href="/projects/new"><PlusIcon size={16} /> Create project</Link>
        </div>
      </section>

      {error ? (
        <section className="mt-8"><ErrorState title="Your projects are temporarily unavailable" message={error} /></section>
      ) : (
        <ProjectsDashboard initialMetrics={metrics} initialProjects={projects} />
      )}
    </main>
  );
}
