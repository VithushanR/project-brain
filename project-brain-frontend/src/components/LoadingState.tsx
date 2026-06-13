export function LoadingState({ label = "Loading workspace..." }: { label?: string }) {
  return (
    <div className="space-y-6 py-4" aria-label={label}>
      <div className="flex items-center gap-3"><span className="orb animate-orb-pulse size-9 rounded-xl" /><div><span className="block h-3 w-28 animate-pulse rounded bg-[#e5e1ee]" /><span className="mt-2 block h-2 w-44 animate-pulse rounded bg-[#eeebf1]" /></div></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <div key={index} className="panel rounded-2xl p-5"><span className="block h-3 w-20 animate-pulse rounded bg-[#e8e5ed]" /><span className="mt-5 block h-8 w-16 animate-pulse rounded bg-[#eeebf1]" /><span className="mt-5 block h-2 w-full animate-pulse rounded bg-[#f0eef2]" /></div>)}</div>
      <p className="sr-only">{label}</p>
    </div>
  );
}
