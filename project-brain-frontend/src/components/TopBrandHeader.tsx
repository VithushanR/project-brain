import Link from "next/link";
import { PlusIcon, SparkIcon } from "./Icons";

export function TopBrandHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/65 bg-[rgba(246,242,235,.78)] backdrop-blur-2xl">
      <div className="mx-auto flex h-[76px] max-w-[1720px] items-center justify-between gap-4 px-5 sm:px-7 lg:px-10">
        <Link href="/projects" className="group flex items-center gap-3 rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ed5b4e]/15">
          <span className="brand-mark relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-[1rem] text-xs font-black text-white transition group-hover:-translate-y-0.5">
            <span className="absolute -right-1 -top-1 size-5 rounded-full border border-white/35" />
            PB
          </span>
          <span>
            <span className="block text-base font-extrabold tracking-[-.035em]">Project Brain</span>
            <span className="mt-0.5 block text-[10px] font-extrabold uppercase tracking-[.18em] text-[var(--accent)]">Ideas into motion</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full border border-[var(--line)] bg-white/65 px-3 py-2 text-xs font-bold text-[var(--muted-strong)] shadow-sm sm:inline-flex">Local workspace</span>
          <Link className="button-primary min-h-10 px-4 text-xs" href="/projects/new"><PlusIcon size={15} /><span className="hidden sm:inline">Create project</span><span className="sm:hidden">New</span></Link>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#ef816c]/35 to-transparent" />
      <SparkIcon className="pointer-events-none absolute left-[46%] top-3 hidden text-[#ef816c]/10 lg:block" size={46} />
    </header>
  );
}
