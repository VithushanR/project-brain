"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import type { ChatMessage, Note } from "@/lib/api";
import { api } from "@/lib/api";
import { ChatMessageBubble, type CreatedRecords, type DisplayMessage, type SaveAction } from "./ChatMessageBubble";
import { ArrowIcon, DocumentIcon, MilestoneIcon, SparkIcon, TaskIcon, TimelineIcon } from "./Icons";

const suggestions = [
  ["Improve this idea", "Find sharper positioning and useful opportunities.", SparkIcon],
  ["Generate project proposal", "Create a durable proposal document.", DocumentIcon],
  ["Create user stories", "Turn context into user-centered requirements.", TaskIcon],
  ["Create milestones and tickets", "Build an execution-ready work plan.", MilestoneIcon],
  ["Make a 4-week timeline", "Map workstreams across four weeks.", TimelineIcon],
  ["Identify risks", "Surface assumptions, gaps, and mitigations.", SparkIcon],
] as const;

function historyToDisplay(messages: ChatMessage[], notes: Note[]): DisplayMessage[] {
  const noteById = new Map(notes.map((note) => [note.id, note]));
  return messages.map((message) => ({ id: String(message.id), role: message.role, content: message.content, sources: (message.sources ?? []).map((id) => ({ note_id: id, title: noteById.get(id)?.title ?? null })) }));
}

type Props = { projectId: number; notes: Note[]; initialChats: ChatMessage[]; suggestedPrompt?: string; onWorkspaceChanged: () => Promise<void>; onViewSection: (section: string) => void };

export function ChatPanel({ projectId, notes, initialChats, suggestedPrompt, onWorkspaceChanged, onViewSection }: Props) {
  const [messages, setMessages] = useState(() => historyToDisplay(initialChats, notes));
  const [input, setInput] = useState(suggestedPrompt ?? "");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }); }, [messages, sending]);

  function createdFromResponse(response: Awaited<ReturnType<typeof api.chat>>): CreatedRecords {
    return { documents: response.created_documents.length, notes: response.created_notes.length, tasks: response.created_tasks.length, milestones: response.created_milestones.length, timeline: response.created_timeline_items.length, documentTitle: response.created_documents[0]?.title };
  }
  async function runPrompt(rawQuestion: string) {
    const question = rawQuestion.trim(); if (!question || sending) return;
    const optimisticId = `pending-${Date.now()}`;
    setMessages((current) => [...current, { id: optimisticId, role: "user", content: question, sources: [], pending: true }]); setInput(""); setSending(true);
    try {
      const response = await api.chat(projectId, question);
      setMessages((current) => [...current.map((message) => message.id === optimisticId ? { ...message, pending: false } : message), { id: `assistant-${Date.now()}`, role: "assistant", content: response.answer, sources: response.sources, created: createdFromResponse(response), errorKind: response.error_kind, retryPrompt: response.error_kind ? question : undefined }]);
      await onWorkspaceChanged();
    } catch (error) {
      setMessages((current) => [...current.map((message) => message.id === optimisticId ? { ...message, pending: false } : message), { id: `error-${Date.now()}`, role: "assistant", content: error instanceof Error ? error.message : "Unable to send message.", sources: [], errorKind: "backend", retryPrompt: question }]);
    } finally { setSending(false); }
  }
  async function send(event: FormEvent) { event.preventDefault(); await runPrompt(input); }
  async function saveAction(action: SaveAction, content: string) {
    if (action === "document") { await api.createDocument(projectId, { title: "Copilot Output", content, type: "general" }); setMessages((current) => [...current, { id: `saved-${Date.now()}`, role: "assistant", content: "Saved this response as a document.", sources: [], created: { documents: 1, notes: 0, tasks: 0, milestones: 0, timeline: 0, documentTitle: "Copilot Output" } }]); await onWorkspaceChanged(); return; }
    if (action === "note") { await api.createNote(projectId, { title: "Copilot Note", content }); setMessages((current) => [...current, { id: `saved-${Date.now()}`, role: "assistant", content: "Saved this response to project memory as a note.", sources: [], created: { documents: 0, notes: 1, tasks: 0, milestones: 0, timeline: 0 } }]); await onWorkspaceChanged(); return; }
    const prompt = action === "tasks" ? "Create actionable tasks from this response" : action === "milestones" ? "Create milestones from this response" : "Create a timeline from this response";
    await runPrompt(`${prompt}:\n\n${content}`);
  }

  return <section className="panel overflow-hidden rounded-[2rem]">
    <div className="relative overflow-hidden border-b border-white/10 bg-[#10131f] px-5 py-6 text-white sm:px-7">
      <div className="pointer-events-none absolute inset-0 bg-[url('/brain-landscape.png')] bg-cover bg-[78%_52%] opacity-34" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,#10131f_15%,rgba(16,19,31,.68))]" />
      <div className="relative flex items-center gap-3"><span className="orb grid size-11 place-items-center rounded-full text-white"><SparkIcon size={19} /></span><div><p className="eyebrow !text-[#ffb66c]">AI thinking partner</p><h2 className="mt-1 text-2xl font-semibold tracking-[-.04em]">Project Copilot</h2><p className="mt-1 text-xs leading-5 text-white/55">Ask, brainstorm, or create only the project assets you actually need.</p></div></div>
    </div>
    <div className="grid xl:grid-cols-[1fr_275px]">
      <div className="flex min-w-0 flex-col p-4 sm:p-6">
        <div ref={scrollRef} className="flex min-h-[380px] max-h-[650px] flex-1 flex-col gap-5 overflow-y-auto pr-1">
          {messages.length === 0 ? <div className="m-auto max-w-xl py-12 text-center"><span className="orb mx-auto grid size-16 place-items-center rounded-[1.4rem] text-white"><SparkIcon size={24} /></span><p className="mt-6 text-xl font-[760] tracking-[-.025em]">What should we shape together?</p><p className="mx-auto mt-2 max-w-md text-xs leading-6 text-[var(--muted)]">Copilot reasons from the project description and complete saved workspace, even before notes are added.</p></div> : messages.map((message) => <ChatMessageBubble key={message.id} message={message} onSave={saveAction} onView={onViewSection} onRetry={runPrompt} />)}
          {sending && <div className="flex gap-3"><span className="orb animate-orb-pulse grid size-9 shrink-0 place-items-center rounded-xl text-white"><SparkIcon size={14} /></span><div className="rounded-2xl rounded-bl-md border border-[var(--line)] bg-white px-5 py-4 shadow-sm"><p className="text-xs font-semibold text-[var(--muted)]">Project Brain is thinking<span className="inline-flex w-5 justify-around"><span className="animate-pulse">.</span><span className="animate-pulse [animation-delay:150ms]">.</span><span className="animate-pulse [animation-delay:300ms]">.</span></span></p></div></div>}
        </div>
        <form className="mt-5" onSubmit={send}><div className="glass-card rounded-[1.4rem] border border-[var(--line-strong)] p-2 transition focus-within:border-[#ef8c77] focus-within:shadow-[0_14px_45px_rgba(216,82,67,.13)]"><textarea aria-label="Message Project Brain" className="min-h-20 w-full resize-none bg-transparent px-3 py-2 text-xs leading-6 outline-none placeholder:text-[#aaa29c]" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask Copilot to improve the idea, identify risks, or create project assets..." disabled={sending} /><div className="flex items-center justify-between border-t border-[var(--line)] px-2 pt-2"><span className="hidden text-[9px] font-semibold text-[var(--muted)] sm:block">Uses full project workspace context</span><button className="button-primary min-h-9 px-4 py-1.5 text-[10px]" disabled={sending || !input.trim()} type="submit">{sending ? "Thinking..." : <>Send to Copilot <ArrowIcon size={13} /></>}</button></div></div></form>
      </div>
      <aside className="border-t border-[var(--line)] bg-[#f3ede5]/58 p-5 xl:border-l xl:border-t-0"><p className="text-[9px] font-extrabold uppercase tracking-[.16em] text-[var(--muted)]">Suggested actions</p><div className="mt-4 space-y-2.5">{suggestions.map(([prompt, copy, Icon]) => <button key={prompt} onClick={() => runPrompt(prompt)} disabled={sending} className="glass-card group w-full rounded-xl border border-[var(--line)] p-3 text-left transition hover:-translate-y-0.5 hover:border-[#efb9aa] hover:shadow-[0_8px_22px_rgba(100,51,39,.1)] disabled:opacity-50" type="button"><span className="flex items-center gap-2 text-[10px] font-bold"><Icon className="text-[var(--accent)]" size={13} />{prompt}</span><span className="mt-1.5 block text-[9px] leading-4 text-[var(--muted)]">{copy}</span></button>)}</div><div className="glass-card mt-6 rounded-2xl border border-[#f0c8b8] p-4"><p className="flex items-center gap-2 text-[10px] font-bold text-[var(--accent-dark)]"><SparkIcon size={13} />Full workspace context</p><p className="mt-2 text-[9px] leading-5 text-[var(--muted-strong)]">Copilot can reason from the description and every optional asset you choose to add.</p></div></aside>
    </div>
  </section>;
}
