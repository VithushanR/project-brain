"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import type { ChatMessage, Note, SystemStatus } from "@/lib/api";
import { api, getSafeErrorMessage } from "@/lib/api";
import { extractLegacyCopilotReply, extractLegacyCopilotSources, genericCopilotError } from "@/lib/copilot";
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
  return messages.map((message) => {
    const storedSources = (message.sources ?? []).map((source) => typeof source === "number" ? { note_id: source, title: noteById.get(source)?.title ?? null, source_type: "note", provider: "local" } : source);
    const legacySources = message.role === "assistant" ? extractLegacyCopilotSources(message.content) : [];
    return { id: String(message.id), role: message.role, content: message.role === "assistant" ? extractLegacyCopilotReply(message.content) : message.content, sources: storedSources.length ? storedSources : legacySources };
  });
}

type Props = { projectId: number; notes: Note[]; initialChats: ChatMessage[]; suggestedPrompt?: string; onWorkspaceChanged: () => Promise<void>; onViewSection: (section: string) => void; systemStatus: SystemStatus };

export function ChatPanel({ projectId, notes, initialChats, suggestedPrompt, onWorkspaceChanged, onViewSection, systemStatus }: Props) {
  const [messages, setMessages] = useState(() => historyToDisplay(initialChats, notes));
  const [input, setInput] = useState(suggestedPrompt ?? "");
  const [sending, setSending] = useState(false);
  const [syncingIq, setSyncingIq] = useState(false);
  const [iqNotice, setIqNotice] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const foundrySelected = systemStatus.iq_configured_provider === "foundry";
  const foundryConnected = systemStatus.iq_effective_provider === "foundry";
  const statusLabel = foundrySelected
    ? foundryConnected ? "Foundry IQ: Azure Search connected" : "Foundry IQ: Not configured"
    : "Project IQ: Local grounding enabled";
  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }); }, [messages, sending]);

  function createdFromResponse(response: Awaited<ReturnType<typeof api.chat>>): CreatedRecords {
    return { documents: response.created_documents.length, notes: response.created_notes.length, tasks: response.created_tasks.length, milestones: response.created_milestones.length, timeline: response.created_timeline_items.length, documentTitle: response.created_documents[0]?.title };
  }
  async function runPrompt(rawQuestion: string) {
    const question = rawQuestion.trim(); if (!question || sending) return;
    const timestamp = Date.now();
    const thinkingId = `thinking-${timestamp}`;
    setMessages((current) => [...current, { id: `user-${timestamp}`, role: "user", content: question, sources: [] }, { id: thinkingId, role: "assistant", content: "Project Brain is thinking...", sources: [], pending: true }]); setInput(""); setSending(true);
    try {
      const response = await api.chat(projectId, question);
      setIqNotice(response.iq_message ?? "");
      setMessages((current) => current.map((message) => message.id === thinkingId ? { ...message, id: `assistant-${timestamp}`, pending: false, content: response.answer, sources: response.sources, created: createdFromResponse(response), errorKind: response.error_kind, retryPrompt: response.error_kind ? question : undefined } : message));
      await onWorkspaceChanged();
    } catch (error) {
      setMessages((current) => current.map((message) => message.id === thinkingId ? { ...message, id: `error-${timestamp}`, pending: false, content: getSafeErrorMessage(error, error instanceof Error ? error.message : genericCopilotError), errorKind: "unavailable", retryPrompt: question } : message));
    } finally { setSending(false); }
  }
  async function send(event: FormEvent) { event.preventDefault(); await runPrompt(input); }
  async function syncIq() {
    setSyncingIq(true); setIqNotice("");
    try {
      const result = await api.syncProjectIq(projectId);
      setIqNotice(result.synced ? "Project IQ synced successfully." : result.message || "Local Project IQ does not require sync.");
    } catch (error) {
      setIqNotice(getSafeErrorMessage(error));
    } finally { setSyncingIq(false); }
  }
  async function saveAction(action: SaveAction, content: string) {
    try {
      if (action === "document") { await api.createDocument(projectId, { title: "Copilot Output", content, type: "general" }); setMessages((current) => [...current, { id: `saved-${Date.now()}`, role: "assistant", content: "Saved this response as a document.", sources: [], created: { documents: 1, notes: 0, tasks: 0, milestones: 0, timeline: 0, documentTitle: "Copilot Output" } }]); await onWorkspaceChanged(); return; }
      if (action === "note") { await api.createNote(projectId, { title: "Copilot Note", content }); setMessages((current) => [...current, { id: `saved-${Date.now()}`, role: "assistant", content: "Saved this response to project memory as a note.", sources: [], created: { documents: 0, notes: 1, tasks: 0, milestones: 0, timeline: 0 } }]); await onWorkspaceChanged(); return; }
      const prompt = action === "tasks" ? "Create actionable tasks from this response" : action === "milestones" ? "Create milestones from this response" : "Create a timeline from this response";
      await runPrompt(`${prompt}:\n\n${content}`);
    } catch {
      setMessages((current) => [...current, { id: `save-error-${Date.now()}`, role: "assistant", content: "That could not be saved right now. Please try again shortly.", sources: [], errorKind: "unavailable" }]);
    }
  }

  return <section className="panel overflow-hidden rounded-[2rem]">
    <div className="relative overflow-hidden border-b border-white/10 bg-[#10131f] px-5 py-6 text-white sm:px-7">
      <div className="pointer-events-none absolute inset-0 bg-[url('/brain-landscape.png')] bg-cover bg-[78%_52%] opacity-34" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,#10131f_15%,rgba(16,19,31,.68))]" />
      <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3"><span className="orb grid size-11 place-items-center rounded-full text-white"><SparkIcon size={19} /></span><div><p className="eyebrow !text-[#ffb66c]">AI thinking partner</p><h2 className="mt-1 text-2xl font-semibold tracking-[-.04em]">Project Copilot</h2><p className="mt-1 text-xs leading-5 text-white/55">Ask, brainstorm, or create only the project assets you actually need.</p></div></div>
        <div className="flex flex-wrap gap-2 sm:max-w-md sm:justify-end">
          <span className="rounded-full border border-[#77d5c8]/25 bg-[#4ec6b4]/10 px-3 py-1.5 text-xs font-bold text-[#a9eee2]">{statusLabel}</span>
          {foundrySelected && <button className="rounded-full border border-[#ffc878]/30 bg-[#f4a642]/10 px-3 py-1.5 text-xs font-bold text-[#ffd29b] transition hover:bg-[#f4a642]/20 disabled:opacity-60" disabled={syncingIq || !foundryConnected} onClick={() => void syncIq()} type="button">{syncingIq ? "Syncing Project IQ..." : "Sync Project IQ"}</button>}
          <span className="rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-semibold text-white/62">Foundry IQ-ready architecture</span>
          {systemStatus.ai_mode === "mock" && <span className="rounded-full border border-[#ffc878]/25 bg-[#f4a642]/10 px-3 py-1.5 text-xs font-bold text-[#ffd29b]">Demo AI mode</span>}
        </div>
      </div>
    </div>
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col p-4 sm:p-6">
        {iqNotice && <div className="mb-4 rounded-xl border border-[#f0c8b8] bg-[#fff8f2] px-4 py-3 text-xs font-semibold text-[var(--accent-dark)]">{iqNotice}</div>}
        <div ref={scrollRef} className="chat-scrollbar flex min-h-[420px] max-h-[720px] flex-1 flex-col gap-7 overflow-y-auto px-2 py-1 pr-6">
          {messages.length === 0 ? <div className="m-auto max-w-xl py-12 text-center"><span className="orb mx-auto grid size-16 place-items-center rounded-[1.4rem] text-white"><SparkIcon size={24} /></span><p className="mt-6 text-xl font-[760] tracking-[-.025em]">What should we shape together?</p><p className="mx-auto mt-2 max-w-md text-sm leading-7 text-[var(--muted)]">Copilot reasons from the project description and complete saved workspace, even before notes are added.</p></div> : messages.map((message) => <ChatMessageBubble key={message.id} message={message} onSave={saveAction} onView={onViewSection} onRetry={runPrompt} />)}
        </div>
        <form className="mt-6" onSubmit={send}><div className="glass-card rounded-[1.4rem] border border-[var(--line-strong)] p-2.5 transition focus-within:border-[#ef8c77] focus-within:shadow-[0_14px_45px_rgba(216,82,67,.13)]"><textarea aria-label="Message Project Brain" className="min-h-24 w-full resize-none bg-transparent px-3 py-3 text-base leading-7 outline-none placeholder:text-[#aaa29c]" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask Copilot to improve the idea, identify risks, or create project assets..." disabled={sending} /><div className="flex items-center justify-between border-t border-[var(--line)] px-2 pt-2.5"><span className="hidden text-xs font-semibold text-[var(--muted)] sm:block">Uses full project workspace context</span><button className="button-primary min-h-10 px-4 py-2 text-xs" disabled={sending || !input.trim()} type="submit">{sending ? "Thinking..." : <>Send to Copilot <ArrowIcon size={14} /></>}</button></div></div></form>
      </div>
      <aside className="border-t border-[var(--line)] bg-[#f3ede5]/58 p-6 xl:border-l xl:border-t-0"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-[var(--muted)]">Suggested actions</p><div className="mt-5 space-y-3">{suggestions.map(([prompt, copy, Icon]) => <button key={prompt} onClick={() => runPrompt(prompt)} disabled={sending} className="glass-card group w-full rounded-2xl border border-[var(--line)] p-4 text-left transition hover:-translate-y-0.5 hover:border-[#efb9aa] hover:shadow-[0_8px_22px_rgba(100,51,39,.1)] disabled:opacity-50" type="button"><span className="flex items-center gap-2.5 text-sm font-bold"><Icon className="text-[var(--accent)]" size={16} />{prompt}</span><span className="mt-2 block text-xs leading-6 text-[var(--muted)]">{copy}</span></button>)}</div><div className="glass-card mt-7 rounded-2xl border border-[#f0c8b8] p-4"><p className="flex items-center gap-2 text-sm font-bold text-[var(--accent-dark)]"><SparkIcon size={15} />Full workspace context</p><p className="mt-2 text-xs leading-6 text-[var(--muted-strong)]">Copilot can reason from the description and every optional asset you choose to add.</p></div></aside>
    </div>
  </section>;
}
