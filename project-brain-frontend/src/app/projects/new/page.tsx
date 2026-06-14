import Link from "next/link";
import { ProjectForm } from "@/components/ProjectForm";
import { BackIcon, CheckIcon } from "@/components/Icons";

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ template?: string; idea?: string; description?: string }> }) {
  const params = await searchParams;
  return (
    <main className="mx-auto max-w-6xl px-5 py-7 lg:px-10 lg:py-11">
      <Link href="/projects" className="button-ghost text-xs"><BackIcon size={14} /> Back to projects</Link>
      <div className="mt-9 grid gap-8 lg:grid-cols-[0.88fr_1.12fr] lg:items-start">
        <div className="relative overflow-hidden rounded-[2rem] bg-[#10131f] p-7 text-white shadow-[0_28px_80px_rgba(35,25,30,.2)] lg:sticky lg:top-10 lg:min-h-[650px] lg:p-9">
          <div className="absolute inset-0 bg-[url('/brain-landscape.png')] bg-cover bg-[62%_center] opacity-55" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,#10131f_5%,rgba(16,19,31,.72)_48%,#10131f_95%)]" />
          <div className="relative">
          <p className="eyebrow !text-[#ffb66c]">Start with the idea</p>
          <h1 className="mt-5 text-5xl font-medium leading-[1.02] tracking-[-0.06em] sm:text-6xl">Create a place for the idea to breathe.</h1>
          <p className="mt-6 text-sm leading-7 text-white/64">A name and a little context are enough. Project Brain helps you explore the rest without forcing a planning ritual.</p>
          <div className="mt-8 space-y-3">
            {["Begin with whatever you know", "Explore ideas with a context-aware Copilot", "Add plans and artifacts only when useful"].map((item, index) => (
              <div key={item} className="flex items-center gap-3 rounded-2xl border border-white/12 bg-white/8 p-3 text-xs font-semibold text-white/72 backdrop-blur-xl"><span className="grid size-7 place-items-center rounded-full bg-[#ff795e]/18 text-[#ffbd67]"><CheckIcon size={14} /></span><span><strong className="mr-2 text-[10px] text-[#ffb66c]">0{index + 1}</strong>{item}</span></div>
            ))}
          </div>
          </div>
        </div>
        <ProjectForm initialName={params.template ? `${params.template} Project` : ""} initialIdea={params.idea ?? ""} initialDescription={params.description ?? ""} />
      </div>
    </main>
  );
}
