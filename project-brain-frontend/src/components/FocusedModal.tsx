"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "./Icons";

export function FocusedModal({ title, onClose, children, focused = false }: { title: string; onClose: () => void; children: React.ReactNode; focused?: boolean }) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function closeOnEscape(event: KeyboardEvent) { if (event.key === "Escape") onClose(); }
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-[#0c0f19]/78 p-3 backdrop-blur-xl sm:p-6" onMouseDown={onClose}>
      <section aria-modal="true" className={`panel mx-auto flex w-full flex-col overflow-hidden rounded-[1.8rem] border border-white/85 shadow-[0_36px_120px_rgba(8,10,18,.48)] ${focused ? "h-[calc(100vh-1.5rem)] max-w-[1200px] sm:h-[90vh]" : "my-8 max-h-[calc(100vh-4rem)] max-w-3xl"}`} onMouseDown={(event) => event.stopPropagation()} role="dialog">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[var(--line)] bg-white/58 px-5 py-4 backdrop-blur-2xl sm:px-8 sm:py-5">
          <h2 className="text-2xl font-semibold tracking-[-.03em] sm:text-3xl">{title}</h2>
          <button className="icon-button size-11 shrink-0 bg-white/70" aria-label="Close" onClick={onClose} type="button"><CloseIcon size={18} /></button>
        </header>
        <div className="chat-scrollbar min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">{children}</div>
      </section>
    </div>,
    document.body,
  );
}
