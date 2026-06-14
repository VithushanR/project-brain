"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getSafeErrorMessage } from "@/lib/api";
import { ArrowIcon, SparkIcon } from "./Icons";

export function ProjectForm({ initialName = "", initialIdea = "", initialDescription = "" }: { initialName?: string; initialIdea?: string; initialDescription?: string }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [idea, setIdea] = useState(initialIdea);
  const [description, setDescription] = useState(initialDescription);
  const [deadline, setDeadline] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true); setError("");
    const details = [idea, description, deadline ? `Target deadline: ${deadline}` : ""].filter(Boolean).join("\n\n");
    try {
      const project = await api.createProject({ name, description: details || undefined });
      router.push(`/projects/${project.id}`);
    } catch (err) {
      setError(getSafeErrorMessage(err, "We could not create the project right now. Please try again shortly."));
      setSubmitting(false);
    }
  }

  return (
    <form className="panel rounded-[1.6rem] p-6 sm:p-8" onSubmit={handleSubmit}>
      <div className="mb-7 flex items-center gap-3 border-b border-[var(--line)] pb-5"><span className="orb grid size-10 place-items-center rounded-full text-white"><SparkIcon size={18} /></span><div><p className="text-sm font-extrabold">A new possibility</p><p className="mt-0.5 text-xs text-[var(--muted)]">Start small. You can shape it as you go.</p></div></div>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Project name" htmlFor="name"><input className="field mt-2" id="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. CocoChain" required /></Field>
        <Field label="One-line idea" htmlFor="idea" help="A simple starting point is enough. Copilot can refine it later."><input className="field mt-2" id="idea" value={idea} onChange={(event) => setIdea(event.target.value)} placeholder="A traceable supply chain for regional farmers" /></Field>
        <Field label="What do you know so far?" htmlFor="description" help="Goals, audience, constraints, open questions, or early requirements."><textarea className="field mt-2 min-h-36 resize-y" id="description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Capture the context you already have..." /></Field>
        <div>
          <label className="text-xs font-bold text-[var(--muted-strong)]" htmlFor="deadline">Target deadline <span className="font-normal text-[var(--muted)]">(optional)</span></label>
          <input className="field mt-2" id="deadline" type="date" value={deadline} onChange={(event) => setDeadline(event.target.value)} />
          <div className="glass-card mt-5 rounded-2xl border border-[#f1cbbb] p-4 text-xs leading-6 text-[var(--muted-strong)]"><strong className="block text-[var(--accent-dark)]">What happens next?</strong>Project Brain opens a flexible workspace. Notes, tasks, and plans stay optional.</div>
        </div>
      </div>
      {error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button className="button-primary mt-7 w-full" disabled={submitting || !name.trim()} type="submit">{submitting ? "Building workspace..." : <>Create AI project workspace <ArrowIcon size={16} /></>}</button>
    </form>
  );
}

function Field({ label, htmlFor, help, children }: { label: string; htmlFor: string; help?: string; children: React.ReactNode }) {
  return <div className="sm:col-span-2"><label className="text-xs font-bold text-[var(--muted-strong)]" htmlFor={htmlFor}>{label}</label>{children}{help && <p className="mt-2 text-[11px] leading-5 text-[var(--muted)]">{help}</p>}</div>;
}
