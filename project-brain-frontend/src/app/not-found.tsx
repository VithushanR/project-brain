import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-[var(--accent)]">404</p>
      <h1 className="mt-4 text-4xl font-bold">That project is not here.</h1>
      <p className="mt-3 text-[var(--muted)]">It may have been deleted or the link may be incorrect.</p>
      <Link className="button-primary mt-7" href="/projects">Back to projects</Link>
    </main>
  );
}
