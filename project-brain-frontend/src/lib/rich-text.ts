import DOMPurify from "isomorphic-dompurify";
import { marked } from "marked";
import { formatCopilotMarkdown } from "./copilot";

const allowedTags = [
  "p",
  "h1",
  "h2",
  "h3",
  "strong",
  "em",
  "u",
  "ul",
  "ol",
  "li",
  "br",
  "code",
  "pre",
  "blockquote",
];

export function normalizeMarkdown(content: string) {
  return content
    .replace(/\\\*\\\*([^*\n]+)\\\*\\\*/g, "**$1**")
    .replace(/\[([^\]\n]+)\]\(underline\)/g, "<u>$1</u>")
    .split(/\r?\n/)
    .map((line) => {
      const heading = line.match(/^(\s{0,3})(#{1,6})\s*(.*?)\s*#+\s*$/);
      return heading?.[3] ? `${heading[1]}${heading[2]} ${heading[3].trim()}` : line;
    })
    .join("\n");
}

export function formatMarkdownForDisplay(content: string) {
  const lines = formatCopilotMarkdown(content)
    .replace(/\\([#*_`])/g, "$1")
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const heading = line.match(/^(\s{0,3})(#{1,6})\s*(.*?)\s*#+\s*$/);
      return heading?.[3] ? `${heading[1]}${heading[2]} ${heading[3].trim()}` : line;
    });

  return lines
    .filter((line, index) => {
      if (!/^\s*\*{3,}\s*$/.test(line)) return true;

      const previous = [...lines.slice(0, index)].reverse().find((candidate) => candidate.trim());
      const next = lines.slice(index + 1).find((candidate) => candidate.trim());
      const besideHeading = [previous, next].some((candidate) => Boolean(candidate?.match(/^\s{0,3}#{1,6}\s+/)));
      const besideSeparator = [previous, next].some((candidate) => Boolean(candidate?.match(/^\s*(?:\*{3,}|-{3,}|_{3,})\s*$/)));

      return Boolean(previous && next && !besideHeading && !besideSeparator);
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function isRichHtml(content: string) {
  return /^\s*<(?:p|h[1-3]|ul|ol|li|blockquote|pre|strong|em|u|br)\b/i.test(content);
}

export function sanitizeRichHtml(content: string) {
  return DOMPurify.sanitize(content, {
    ALLOWED_TAGS: allowedTags,
    ALLOWED_ATTR: [],
  });
}

export function contentToEditorHtml(content: string) {
  if (!content.trim()) return "";
  const html = isRichHtml(content)
    ? content
    : marked.parse(normalizeMarkdown(content), { async: false });
  return sanitizeRichHtml(String(html));
}
