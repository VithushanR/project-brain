"use client";

import { useEffect } from "react";
import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { contentToEditorHtml } from "@/lib/rich-text";

type Props = {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  minHeight?: string;
};

export function RichMarkdownEditor({ value, onChange, label = "Content", placeholder = "Start writing...", minHeight = "min-h-64" }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Placeholder.configure({ placeholder }),
    ],
    content: contentToEditorHtml(value),
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: {
        "aria-label": label,
        "data-placeholder": placeholder,
        class: `rich-editor-content markdown ${minHeight} px-5 py-5 outline-none`,
      },
    },
    onUpdate: ({ editor: nextEditor }) => {
      onChange(nextEditor.isEmpty ? "" : nextEditor.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;
    const next = contentToEditorHtml(value);
    if (editor.getHTML() !== next) editor.commands.setContent(next, { emitUpdate: false });
  }, [editor, value]);

  return (
    <div>
      <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">{label}</span>
      <div className="overflow-visible rounded-2xl border border-[var(--line-strong)] bg-white/70 shadow-[inset_0_1px_rgba(255,255,255,.9)] transition focus-within:border-[#ef7b68] focus-within:ring-4 focus-within:ring-[#ed5b4e]/10">
        <div className="rich-toolbar sticky top-0 z-10 flex flex-wrap items-center gap-1 rounded-t-2xl border-b border-[var(--line)] bg-[#faf6f0]/95 p-2 backdrop-blur-xl">
          <ToolbarButton active={editor?.isActive("paragraph")} label="Paragraph" onClick={() => editor?.chain().focus().setParagraph().run()}>P</ToolbarButton>
          <ToolbarButton active={editor?.isActive("heading", { level: 1 })} label="Heading 1" onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}>H1</ToolbarButton>
          <ToolbarButton active={editor?.isActive("heading", { level: 2 })} label="Heading 2" onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>H2</ToolbarButton>
          <ToolbarButton active={editor?.isActive("heading", { level: 3 })} label="Heading 3" onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}>H3</ToolbarButton>
          <span className="mx-1 h-6 w-px bg-[var(--line)]" />
          <ToolbarButton active={editor?.isActive("bold")} label="Bold" onClick={() => editor?.chain().focus().toggleBold().run()}><strong>B</strong></ToolbarButton>
          <ToolbarButton active={editor?.isActive("italic")} label="Italic" onClick={() => editor?.chain().focus().toggleItalic().run()}><em>I</em></ToolbarButton>
          <ToolbarButton active={editor?.isActive("underline")} label="Underline" onClick={() => editor?.chain().focus().toggleUnderline().run()}><u>U</u></ToolbarButton>
          <span className="mx-1 h-6 w-px bg-[var(--line)]" />
          <ToolbarButton active={editor?.isActive("bulletList")} label="Bullet list" onClick={() => editor?.chain().focus().toggleBulletList().run()}>• List</ToolbarButton>
          <ToolbarButton active={editor?.isActive("orderedList")} label="Numbered list" onClick={() => editor?.chain().focus().toggleOrderedList().run()}>1. List</ToolbarButton>
        </div>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

function ToolbarButton({ active = false, label, onClick, children }: { active?: boolean; label: string; onClick: () => void; children: React.ReactNode }) {
  return <button aria-label={label} aria-pressed={active} className={`min-h-9 rounded-lg border px-2.5 text-xs font-extrabold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ed5b4e]/25 ${active ? "border-[#efb5a5] bg-[var(--accent-soft)] text-[var(--accent-dark)] shadow-sm" : "border-transparent text-[var(--muted-strong)] hover:border-[#efc4b7] hover:bg-white hover:text-[var(--accent-dark)]"}`} onClick={onClick} title={label} type="button">{children}</button>;
}
