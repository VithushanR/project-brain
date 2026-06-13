import type { Project } from "./api";

export function getProjectConfidence(project: Pick<Project, "description">) {
  const context = project.description?.trim() ?? "";
  const score = context.length === 0 ? 35 : context.length < 80 ? 75 : 100;
  const stage = score === 100 ? "Ready to explore" : score >= 75 ? "Taking shape" : "Fresh idea";
  const detail = score === 100
    ? "Core project context is clear"
    : score >= 75
      ? "A little more context could sharpen Copilot"
      : "Add a short description when you are ready";

  return { score, stage, detail };
}
