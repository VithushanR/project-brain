export const genericCopilotError = "Copilot could not complete that request right now. Please try again shortly.";

function usableString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function parseCopilotEnvelope(content: string): Record<string, unknown> | null {
  let candidate = content.trim();
  if (candidate.startsWith("```") && candidate.endsWith("```")) {
    const lines = candidate.split(/\r?\n/);
    if (lines.length >= 3) candidate = lines.slice(1, -1).join("\n").trim();
  }
  try {
    let parsed: unknown = JSON.parse(candidate);
    for (let index = 0; index < 2 && typeof parsed === "string"; index += 1) {
      parsed = JSON.parse(parsed.trim());
    }
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

export function extractCopilotReply(response: unknown): string {
  const direct = usableString(response);
  if (direct) return extractLegacyCopilotReply(direct);

  if (response && typeof response === "object") {
    const data = response as Record<string, unknown>;
    const reply = usableString(data.answer) ?? usableString(data.reply) ?? usableString(data.content);
    if (reply) return extractLegacyCopilotReply(reply);
    if (data.message && typeof data.message === "object") {
      const nested = usableString((data.message as Record<string, unknown>).content);
      if (nested) return extractLegacyCopilotReply(nested);
    }
  }

  throw new Error(genericCopilotError);
}

export function extractLegacyCopilotReply(content: string): string {
  const trimmed = content.trim();
  const data = parseCopilotEnvelope(trimmed);
  if (data) {
    const reply = usableString(data.reply) ?? usableString(data.answer) ?? usableString(data.content) ??
      (data.message && typeof data.message === "object" ? usableString((data.message as Record<string, unknown>).content) : null);
    return reply ? extractLegacyCopilotReply(reply) : genericCopilotError;
  }
  return trimmed;
}

export type LegacyCopilotSource = {
  title: string | null;
  source_type?: string;
  source_id?: string | null;
  provider?: string;
  url?: string | null;
};

export function extractLegacyCopilotSources(content: string): LegacyCopilotSource[] {
  const data = parseCopilotEnvelope(content);
  if (!data || !Array.isArray(data.sources)) return [];
  return data.sources.flatMap((source, index) => {
    if (typeof source === "string") {
      const match = source.match(/^(?:Source:\s*)?(.+?)(?:\s*\(([^)]+)\))?$/i);
      return match ? [{ title: match[1].trim(), source_type: match[2]?.trim() || "source", source_id: `legacy-${index}`, provider: "copilot" }] : [];
    }
    if (source && typeof source === "object") {
      const item = source as Record<string, unknown>;
      return [{
        title: usableString(item.title) ?? usableString(item.name) ?? "Untitled source",
        source_type: usableString(item.source_type) ?? usableString(item.type) ?? "source",
        source_id: usableString(item.source_id) ?? `legacy-${index}`,
        provider: usableString(item.provider) ?? "copilot",
        url: usableString(item.url),
      }];
    }
    return [];
  });
}

export function formatCopilotMarkdown(content: string): string {
  const lines = extractLegacyCopilotReply(content)
    .replace(/\\r\\n|\\n|\\r/g, "\n")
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
      return Boolean(previous && next);
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
