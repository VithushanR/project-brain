import type { Components } from "react-markdown";
import parse from "html-react-parser";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { isRichHtml, normalizeMarkdown, sanitizeRichHtml } from "@/lib/rich-text";

const components: Components = {
  a({ href, children, ...props }) {
    if (href === "underline") return <u>{children}</u>;
    return <a href={href} rel="noreferrer" target="_blank" {...props}>{children}</a>;
  },
};

export function MarkdownRenderer({ content, compact = false, className = "", markdownOnly = false }: { content: string; compact?: boolean; className?: string; markdownOnly?: boolean }) {
  const classes = `markdown ${compact ? "markdown-compact" : ""} ${className}`;
  if (!markdownOnly && isRichHtml(content)) {
    return <div className={classes}>{parse(sanitizeRichHtml(content))}</div>;
  }
  return (
    <div className={classes}>
      <ReactMarkdown components={components} remarkPlugins={[remarkGfm]}>{normalizeMarkdown(content)}</ReactMarkdown>
    </div>
  );
}
