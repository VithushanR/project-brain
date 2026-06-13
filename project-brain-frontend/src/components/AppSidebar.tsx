"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderIcon, GridIcon, LayersIcon, SettingsIcon, SparkIcon } from "./Icons";

const navigation = [
  { label: "Command center", icon: GridIcon, href: "/projects" },
  { label: "Projects", icon: FolderIcon, href: "/projects" },
  { label: "Templates", icon: LayersIcon, soon: true },
  { label: "Settings", icon: SettingsIcon, soon: true },
];

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`${compact ? "size-9 rounded-xl" : "size-12 rounded-[1.1rem]"} brand-mark relative grid shrink-0 place-items-center overflow-hidden text-xs font-black text-white`}>
      <span className="absolute -right-1 -top-1 size-5 rounded-full border border-white/35" />
      <span className="absolute bottom-1.5 left-1.5 size-1.5 rounded-full bg-[#ffe0a3]" />
      PB
    </span>
  );
}

export function AppSidebar() {
  const pathname = usePathname();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[268px] flex-col overflow-hidden border-r border-white/8 bg-[#10131f] px-4 py-5 text-white md:flex">
      <div className="pointer-events-none absolute inset-0 bg-[url('/brain-landscape.png')] bg-cover bg-[72%_center] opacity-[.12]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(16,19,31,.2),#10131f_66%)]" />
      <div className="pointer-events-none absolute -left-20 top-28 size-56 rounded-full bg-[#ff6b5c]/13 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 size-64 rounded-full bg-[#ffb44c]/10 blur-3xl" />
      <Link href="/projects" className="relative flex items-center gap-3 rounded-2xl px-2 py-1.5">
        <BrandMark />
        <div>
          <p className="text-[15px] font-extrabold tracking-[-0.03em]">Project Brain</p>
          <p className="mt-0.5 whitespace-nowrap text-[9px] font-bold uppercase tracking-[0.18em] text-[#ffb44c]/70">Ideas into motion</p>
        </div>
      </Link>
      <p className="relative mt-10 px-3 text-[9px] font-bold uppercase tracking-[0.19em] text-white/28">Workspace</p>
      <nav className="relative mt-3 space-y-1.5">
        {navigation.map((item, index) => {
          const active = Boolean(item.href && (index === 0 ? pathname === "/projects" : index === 1 ? pathname.startsWith("/projects/") : false));
          const Icon = item.icon;
          return item.href ? (
            <Link key={`${item.label}-${index}`} href={item.href} className={`group relative flex items-center gap-3 overflow-hidden rounded-xl px-3 py-2.5 text-[13px] font-semibold transition ${active ? "bg-white/[.095] text-white shadow-[inset_0_1px_rgba(255,255,255,.06)]" : "text-white/52 hover:bg-white/[.055] hover:text-white"}`}>
              {active && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-gradient-to-b from-[#ff765f] to-[#ffbd58] shadow-[0_0_14px_#ff765f]" />}
              <Icon className={active ? "text-[#ffaf70]" : "text-white/40 group-hover:text-white/70"} size={17} />
              {item.label}
            </Link>
          ) : (
            <div key={item.label} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-white/25">
              <Icon size={17} />
              {item.label}
              {item.soon && <span className="ml-auto rounded-full border border-white/8 bg-white/5 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white/30">Soon</span>}
            </div>
          );
        })}
      </nav>
      <div className="relative mt-auto">
        <div className="overflow-hidden rounded-[1.4rem] border border-white/10 bg-gradient-to-br from-white/[.1] to-white/[.035] p-4 shadow-[inset_0_1px_rgba(255,255,255,.1),0_20px_60px_rgba(0,0,0,.18)] backdrop-blur-xl">
          <div className="flex items-center gap-2.5">
            <span className="orb grid size-8 place-items-center rounded-xl"><SparkIcon size={15} /></span>
            <div><p className="text-xs font-bold">Copilot is ready</p><p className="text-[9px] uppercase tracking-wider text-white/35">Full project context</p></div>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-white/48">Turn rough context into clear thinking, useful decisions, and momentum.</p>
        </div>
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/7 bg-black/10 p-2.5">
          <span className="grid size-8 place-items-center rounded-full bg-white/8 text-[10px] font-bold text-white/60">PB</span>
          <div><p className="text-[11px] font-semibold text-white/62">Local workspace</p><p className="text-[9px] text-white/28">Private demo environment</p></div>
          <span className="ml-auto size-1.5 rounded-full bg-[#56d79b] shadow-[0_0_8px_#56d79b]" />
        </div>
      </div>
    </aside>
  );
}
